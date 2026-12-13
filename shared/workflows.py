"""Compose the real UIAP-DSS modules for the three assignment workflows."""

from collections.abc import Callable
from dataclasses import dataclass, field
from time import perf_counter

from modules.group04_scheduler import validate_timetable
from modules.group07_inference import DEFAULT_RULES, load_facts, load_facts_from_data
from shared.contracts import no_solution_response, success_response
from shared.loader import load_environment, load_json


TASKS = {
    "query_knowledge": "group06_knowledge", "infer_rules": "group07_inference",
    "estimate_availability": "group08_bayesian", "predict_status": "group09_temporal",
    "schedule_class": "group04_scheduler", "optimize_allocation": "group03_optimizer",
    "find_route": "group02_search", "rank_options": "group10_utility",
    "plan_contingency": "group05_planner",
}


class WorkflowInputError(ValueError):
    pass


class StageFailure(Exception):
    def __init__(self, response):
        self.response = response


@dataclass
class Workflow:
    request: dict
    execute: Callable[[str, str, dict], dict]
    started: float
    trace: list = field(default_factory=list)

    def call(self, task, payload, *, permit_no_solution=False):
        response = self.execute(TASKS[task], task, {
            "request_id": self.request["request_id"], "task": task,
            "payload": payload, "context": dict(self.request["context"]),
        })
        self.trace.append({
            "task": task, "module": response["module"], "status": response["status"],
            "explanation": response["explanation"], "mock": response["result"].get("mock", False),
        })
        if response["status"] != "success" and not (
            permit_no_solution and response["status"] == "no_solution"
        ):
            raise StageFailure(response)
        return response

    def facts(self):
        response = self.call("query_knowledge", {
            "facts": [], "query": {"predicate": "teaches", "arguments": ["?lecturer", "?course"]},
        })
        return response["result"]

    def infer(self, facts, predicate, arguments):
        return self.call("infer_rules", {
            "facts": facts, "rules": DEFAULT_RULES,
            "query": {"predicate": predicate, "arguments": arguments}, "method": "both",
        }, permit_no_solution=True)

    def finish(self, payload, explanation, *, no_solution=False):
        result = {
            **payload, "received_task": self.request["task"], "contract_valid": True,
            "task_executed": bool(self.trace), "execution_trace": self.trace,
            "mock": any(entry["mock"] for entry in self.trace),
        }
        metrics = {
            "runtime_ms": round((perf_counter() - self.started) * 1000, 3),
            "execution_trace": self.trace,
        }
        builder = no_solution_response if no_solution else success_response
        return builder(request_id=self.request["request_id"], module="group01_controller",
                       result=result, explanation=explanation, metrics=metrics)


def by_id(rows, field):
    return {row[field]: row for row in rows}


def known(index, key, label):
    if not isinstance(key, str) or key not in index:
        raise WorkflowInputError(f"Unknown {label}: {key!r}.")
    return index[key]


def ids(value, label, *, empty=False):
    if (not isinstance(value, list) or (not value and not empty)
            or any(not isinstance(item, str) or not item for item in value)
            or len(value) != len(set(value))):
        raise WorkflowInputError(f"{label} must be a list of distinct IDs.")
    return value


def proved(response):
    result = response["result"]
    return (response["status"] == "success" and result.get("status_of_query") == "true"
            and result.get("agree") is True and not result.get("contradictions"))


def rule_facts(knowledge, rooms, courses, *, overrides=(), bookings=()):
    """Combine G6's explicit facts with G7's entity and equipment assertions."""
    overwritten = set(overrides)
    room_ids = {room["room_id"] for room in rooms}
    applicable = [
        (name, arguments) for name, arguments in load_facts(knowledge["relationships"])
        if name not in {"room_status", "available_at"} or arguments[0] not in overwritten
    ]
    facts = set(applicable)
    facts.update(load_facts_from_data(rooms, courses, knowledge["entities"]["lecturers"]))
    for item in bookings:
        course, room, slot = (item[k] for k in ("course_id", "room_id", "slot_id"))
        if room in room_ids:
            facts.add(("scheduled_in", (course, room, slot)))
        facts.add(("scheduled", (course, slot)))
    return [{"predicate": predicate, "arguments": list(arguments)}
            for predicate, arguments in sorted(facts, key=repr)]


def schedule_problem(knowledge, payload, course_ids):
    """Build a scheduler problem from shared IDs and constrained inputs."""
    entities = knowledge["entities"]
    courses_by_id = by_id(entities["courses"], "course_id")
    courses = [known(courses_by_id, key, "course ID") for key in course_ids]
    rooms_by_id = by_id(entities["rooms"], "room_id")
    room_ids = ids(payload.get("room_ids", list(rooms_by_id)), "room_ids")
    rooms = [known(rooms_by_id, key, "room ID") for key in room_ids]
    slots = list(entities["timeslots"])
    original_slots = by_id(slots, "slot_id")
    if "preferred_slot" in payload:
        slot = known(original_slots, payload["preferred_slot"], "preferred slot")
        slots = [slot] + [item for item in slots if item != slot]
    lecturer_ids = {item["lecturer_id"] for item in courses}
    lecturers = [l for l in entities["lecturers"] if l["lecturer_id"] in lecturer_ids]
    fixed = payload.get("fixed_assignments", [])
    if not isinstance(fixed, list):
        raise WorkflowInputError("fixed_assignments must be a list.")
    return {
        "courses": courses, "rooms": rooms, "slots": slots, "lecturers": lecturers,
        "fixed_assignments": list(fixed),
        "algorithm": payload.get("algorithm", "mrv_forward_checking"),
        "ineligible_room_pairs": [],
    }


def approved_assignments(workflow, problem, facts):
    exclusions = []
    for course in problem["courses"]:
        course_id = course["course_id"]
        predicate = "accessible_room" if course.get("requires_accessibility") else "eligible_room"
        answer = workflow.infer(facts, predicate, ["?room", course_id])
        allowed = {row["?room"] for row in answer["result"].get("bindings", [])}
        exclusions.extend({"course_id": course_id, "room_id": room["room_id"]}
                          for room in problem["rooms"] if room["room_id"] not in allowed)
    return exclusions


def travel_routes(workflow, assignments, entities, payload, cache):
    """Route each lecturer between consecutive sessions on the same day."""
    courses = by_id(entities["courses"], "course_id")
    rooms = by_id(entities["rooms"], "room_id")
    slots = by_id(entities["timeslots"], "slot_id")
    days = {}
    for row in assignments:
        course = courses[row["course_id"]]
        slot = slots[row["slot_id"]]
        days.setdefault((course["lecturer_id"], slot["day"]), []).append(row)

    def minutes(value):
        hours, mins = map(int, value.split(":"))
        return hours * 60 + mins

    routes = []
    for (lecturer, _), sessions in sorted(days.items()):
        ordered = sorted(sessions, key=lambda row: slots[row["slot_id"]]["start"])
        for first, second in zip(ordered, ordered[1:]):
            a, b = (rooms[x["room_id"]]["building_id"] for x in (first, second))
            if a == b:
                continue
            key = (a, b)
            if key not in cache:
                cache[key] = workflow.call("find_route", {
                    "start": a, "goal": b, "algorithm": "astar",
                    "blocked_edges": payload.get("blocked_edges", []),
                }, permit_no_solution=True)
            response = cache[key]
            route = response["result"]
            gap = minutes(slots[second["slot_id"]]["start"]) - minutes(slots[first["slot_id"]]["end"])
            distance = route["total_cost"]
            travel_minutes = distance / 60 if distance is not None else None
            routes.append({
                "lecturer_id": lecturer, "from_course": first["course_id"],
                "to_course": second["course_id"], "from_room": first["room_id"],
                "to_room": second["room_id"], "path": route["path"],
                "distance_metres": distance, "gap_minutes": gap,
                "travel_minutes": round(travel_minutes, 3) if travel_minutes is not None else None,
                "feasible": travel_minutes is not None and travel_minutes <= gap,
            })
    return routes


def schedule_and_rank(workflow, *, conflict=False):
    payload = workflow.request["payload"]
    knowledge = workflow.facts()
    course_ids = ids(payload.get("course_ids"), "course_ids") if conflict else [payload.get("course_id")]
    if conflict and len(course_ids) < 2:
        raise WorkflowInputError("At least two courses are required for resource conflict resolution.")
    problem = schedule_problem(knowledge, payload, course_ids)
    facts = rule_facts(knowledge, problem["rooms"], problem["courses"])
    problem["ineligible_room_pairs"] = approved_assignments(workflow, problem, facts)

    diagnosis = {}
    if conflict:
        resource = payload.get("resource_room_id")
        known(by_id(problem["rooms"], "room_id"), resource, "shared resource room")
        competing = ids(payload.get("competing_course_ids", course_ids[:2]), "competing_course_ids")
        if len(competing) < 2 or any(key not in course_ids for key in competing):
            raise WorkflowInputError("List at least two conflicting courses from course_ids.")
        if "requested_slot_id" in payload:
            conflict_slot = known(by_id(problem["slots"], "slot_id"), payload["requested_slot_id"],
                                  "requested slot")["slot_id"]
            competing_bookings = [
                {"course_id": cid, "room_id": resource, "slot_id": conflict_slot}
                for cid in competing
            ]
            contested = rule_facts(knowledge, problem["rooms"], problem["courses"], bookings=competing_bookings)
            issue = workflow.infer(contested, "room_conflict", [resource, conflict_slot])
            diagnosis = {
                "room_id": resource, "requested_slot_id": conflict_slot,
                "competing_courses": competing, "room_conflict_proved": proved(issue),
            }
        for course_id in competing:
            current = next((item for item in problem["fixed_assignments"]
                            if isinstance(item, dict) and item.get("course_id") == course_id
                            and item.get("session_number", 1) == 1), None)
            if current is None:
                problem["fixed_assignments"].append({
                    "course_id": course_id, "session_number": 1, "room_id": resource,
                })
            elif current.get("room_id", resource) != resource:
                raise WorkflowInputError(f"{course_id} is fixed to a different resource.")
            else:
                problem["fixed_assignments"] = [
                    {**item, "room_id": resource} if item is current else item
                    for item in problem["fixed_assignments"]
                ]

    scheduling = workflow.call("schedule_class", problem)
    baseline = scheduling["result"]["assignments"]
    route_cache = {}
    initial_routes = travel_routes(workflow, baseline, knowledge["entities"], payload, route_cache) if conflict else []
    fixed_rooms = {(row["course_id"], row.get("session_number", 1))
                   for row in problem["fixed_assignments"] if row.get("room_id")}
    optimizer_input = [
        {**row, "fixed": True} if (row["course_id"], row["session_number"]) in fixed_rooms else row
        for row in baseline
    ]
    optimization = workflow.call("optimize_allocation", {
        "assignments": optimizer_input,
        "preferences": payload.get("preferences", {}), "seed": payload.get("seed", 42),
    })
    optimized = [{key: value for key, value in row.items() if key != "fixed"}
                 for row in optimization["result"]["assignments"]]
    optimized_routes = travel_routes(workflow, optimized, knowledge["entities"], payload, route_cache) if conflict else []
    before, after = (optimization["result"][key] for key in ("objective_before", "objective_after"))
    options = []
    for option, rows, cost, routes in [
        ("baseline", baseline, before, initial_routes), ("optimized", optimized, after, optimized_routes),
    ]:
        violations = validate_timetable(problem, rows)
        route_valid = all(route["feasible"] for route in routes)
        options.append({
            "option_id": option, "assignments": rows, "routes": routes,
            "attributes": {"efficiency": 1 / (1 + cost)},
            "facts": {"valid_timetable": not violations, "feasible_travel": route_valid},
        })
    ranking = workflow.call("rank_options", {
        "options": options, "weights": {"efficiency": 1.0},
        "hard_constraints": {"valid_timetable": {"equals": True}, "feasible_travel": {"equals": True}},
    })
    chosen = ranking["result"]["ranked_options"][0]["option"]
    return workflow.finish({
        "selected_module": "group04_scheduler", "schedule": scheduling["result"],
        "optimization": optimization["result"], "decision": ranking["result"],
        "assignments": chosen["assignments"], "routes": chosen["routes"], **({"diagnosis": diagnosis} if diagnosis else {}),
    }, "A conflict-free timetable was verified and ranked.")


def closure_bookings(payload, entities, course, closed, slot, number):
    bookings = payload.get("bookings", [])
    if not isinstance(bookings, list):
        raise WorkflowInputError("bookings must be a list of existing timetable rows.")
    courses = by_id(entities["courses"], "course_id")
    rooms = by_id(entities["rooms"], "room_id")
    slots = by_id(entities["timeslots"], "slot_id")
    for entry in bookings:
        if not isinstance(entry, dict):
            raise WorkflowInputError("Every booking must be a timetable object.")
        known(courses, entry.get("course_id"), "booking course")
        known(rooms, entry.get("room_id"), "booking room")
        known(slots, entry.get("slot_id"), "booking slot")
        session = entry.get("session_number", 1)
        if type(session) is not int or session < 1 or session > courses[entry["course_id"]]["sessions_per_week"]:
            raise WorkflowInputError("A booking has an unknown session number.")
    displaced = (course["course_id"], number, closed, slot)
    bookings = [
        row for row in bookings
        if (row["course_id"], row.get("session_number", 1), row["room_id"], row["slot_id"]) != displaced
    ]
    same_slot = [row for row in bookings if row["slot_id"] == slot]
    affected_curricula = set(course.get("curriculum_ids", []))
    class_held = any(
        courses[row["course_id"]]["lecturer_id"] == course["lecturer_id"]
        or affected_curricula.intersection(courses[row["course_id"]].get("curriculum_ids", []))
        for row in same_slot
    )
    held_rooms = {row["room_id"] for row in same_slot}
    return bookings, class_held, held_rooms


def room_forecasts(workflow, rooms):
    environment = load_environment()
    transition = load_json("group09_hmm.json")["transition"]
    data = {}
    for room in rooms:
        room_id = room["room_id"]
        history = sorted((row for row in environment["observations"] if row["room_id"] == room_id),
                         key=lambda row: row["time_index"])
        symbols = [row["observation"] for row in history]
        latest = symbols[-1] if symbols else None
        evidence = {"maintenance_reported": True} if latest == "FaultReported" else {}
        if latest in {"ReportedBusy", "ReportedFree"}:
            evidence["sensor_occupied"] = latest == "ReportedBusy"
        static = workflow.call("estimate_availability", {"room_id": room_id, "evidence": evidence})
        temporal = workflow.call("predict_status", {
            "room_id": room_id, "observations": symbols, "transition_model": transition,
        })
        data[room_id] = {
            "availability_probability": static["result"]["availability_probability"],
            "next_availability_probability": temporal["result"]["next_state_probabilities"]["Available"],
            "probability_source": "group09_temporal",
        }
    return data


def make_recovery(course, closed, slot, number, assignments, order, checks, certain):
    initial = {"course_id": course, "room_id": closed, "slot_id": slot, "session_number": number,
               "checked": False, "reservation": "pending", "class_can_proceed": False}
    actions, possible, rule_checks = [], {}, {}

    def action(name, requirements, effects, check, option_id=None):
        model = {"id": name, "preconditions": requirements, "effects": effects,
                 "rule_queries": [check["result"]["query"]]}
        if option_id:
            model["option_id"] = option_id
        actions.append(model)
        rule_checks[name] = [check]

    action("confirm_closure", {"room_id": closed, "checked": False}, {"checked": True}, checks[closed])
    for index, option_id in enumerate(order):
        room = assignments[option_id]["room_id"]
        reserve = f"reserve_{room}"
        trigger = "pending" if index == 0 else "denied"
        uncertain = index == 0 and not certain
        action(reserve, {"checked": True, "reservation": trigger},
               {} if uncertain else {"reservation": room}, checks[room], option_id)
        if uncertain:
            possible[reserve] = {"approved": {"reservation": room}, "denied": {"reservation": "denied"}}
        action(f"move_to_{room}", {"reservation": room, "class_can_proceed": False},
               {"room_id": room, "class_can_proceed": True}, checks[room], option_id)

    return {
        "initial_state": initial, "goal": {"class_can_proceed": True}, "actions": actions,
        "possible_outcomes": possible, "feasible_options": assignments,
        "ranked_option_ids": order, "rule_checks": rule_checks,
    }


def replay(plan, model, observation):
    """Replay the modeled action effects and verify the actual goal facts."""
    state = model["initial_state"].copy()
    steps = []
    actions = by_id(model["actions"], "id")

    def check(action_id, outcome):
        action = actions[action_id]
        if any(state.get(k) != v for k, v in action["preconditions"].items()):
            raise RuntimeError(f"Plan preconditions failed at {action_id}.")
        effect = action["effects"] | model["possible_outcomes"].get(action_id, {}).get(outcome, {})
        state.update(effect)
        steps.append({"action_id": action_id, "outcome": outcome, "state_after": dict(state)})

    if "plan" in plan:
        for step in plan["plan"]:
            check(step["action_id"], step["outcome"])
            if state != step["state_after"]:
                raise RuntimeError("Deterministic plan state does not match replay.")
    else:
        policy = plan["conditional_policy"]
        current = policy["initial_node"]
        visited = set()
        while True:
            node = policy["nodes"][current]
            if current in visited or node["state"] != state:
                raise RuntimeError("Policy cycle or unexpected policy state.")
            visited.add(current)
            if node["goal_reached"]:
                break
            outcome = observation if len(node["outcomes"]) > 1 else next(iter(node["outcomes"]))
            check(node["action_id"], outcome)
            current = node["outcomes"][outcome]["next_node"]
    if any(state.get(k) != v for k, v in model["goal"].items()):
        raise RuntimeError("Simulated execution did not reach the goal.")
    return {"steps": steps, "final_state": state, "goal_reached": True}


def handle_room_closure(workflow):
    payload = workflow.request["payload"]
    knowledge = workflow.facts()
    entities = knowledge["entities"]
    courses = by_id(entities["courses"], "course_id")
    room_index = by_id(entities["rooms"], "room_id")
    course = known(courses, payload.get("course_id"), "course ID")
    cid = course["course_id"]
    closed = known(room_index, payload.get("closed_room_id"), "closed room")["room_id"]
    slot = known(by_id(entities["timeslots"], "slot_id"), payload.get("slot_id"), "slot")["slot_id"]
    number = payload.get("session_number", 1)
    if type(number) is not int or not 1 <= number <= course["sessions_per_week"]:
        raise WorkflowInputError("session_number must identify an existing course session.")
    certain = payload.get("reservation_certain", False)
    observed = payload.get("reservation_outcome", "both")
    if type(certain) is not bool or observed not in ("both", "approved", "denied"):
        raise WorkflowInputError("Use a boolean reservation_certain and an approved/denied/both outcome.")
    if certain and observed == "denied":
        raise WorkflowInputError("A certain reservation does not have a denied outcome.")

    candidate_ids = ids(
        payload.get("candidate_room_ids", [rid for rid in room_index if rid != closed]),
        "candidate_room_ids", empty=True,
    )
    unavailable = {closed, *ids(payload.get("unavailable_room_ids", []), "unavailable_room_ids", empty=True)}
    for key in [*candidate_ids, *unavailable]:
        known(room_index, key, "room ID")
    bookings, lecturer_held, held_rooms = closure_bookings(payload, entities, course, closed, slot, number)
    rooms = [{**room, "status": "unavailable"} if key in unavailable else room
             for key, room in room_index.items()]
    current = {"course_id": cid, "room_id": closed, "slot_id": slot}
    facts = rule_facts(knowledge, rooms, [course], overrides=unavailable, bookings=[*bookings, current])
    closure = workflow.infer(facts, "needs_alternative", [cid])
    if not proved(closure):
        return workflow.finish(
            {"selected_module": "group05_planner", "trigger_rule": closure["result"]},
            "The room-closure premise could not be verified.", no_solution=True,
        )
    predicate = "eligible_in_slot"
    eligible = []
    checks = {closed: closure}
    for room in rooms:
        rid = room["room_id"]
        if rid not in candidate_ids or rid in unavailable or lecturer_held or rid in held_rooms:
            continue
        check = workflow.infer(facts, predicate, [rid, cid, slot])
        if proved(check) and (not course.get("requires_accessibility") or room["accessible"]):
            eligible.append(room)
            checks[rid] = check

    forecasts = room_forecasts(workflow, eligible)
    assignments, options = {}, []
    if any(slot in row.get("available_slots", []) for row in entities["lecturers"]
           if row["lecturer_id"] == course["lecturer_id"]) and slot in course.get("available_slots", [slot]):
        for room in eligible:
            rid = room["room_id"]
            # The disruption replaces one existing session. Other sessions
            # are held fixed outside this search rather than rescheduled.
            replacement_course = {**course, "sessions_per_week": 1}
            lecturer = next(row for row in entities["lecturers"] if row["lecturer_id"] == course["lecturer_id"])
            availability = {**lecturer, "available_slots": [slot]}
            response = workflow.call("schedule_class", {
                "courses": [replacement_course], "rooms": [{**room, "available_slots": [slot]}],
                "slots": [slot], "lecturers": [availability],
                "fixed_assignments": [{"course_id": cid, "session_number": 1, "room_id": rid, "slot_id": slot}],
            }, permit_no_solution=True)
            if response["status"] != "success":
                continue
            assignments[rid] = {**response["result"]["assignments"][0], "session_number": number}
            options.append({
                "option_id": rid, "assignment": assignments[rid],
                "attributes": {"fit": course["enrollment"] / room["capacity"] if room["capacity"] else 1.0},
                "facts": {"capacity": room["capacity"], "equipment": room["equipment"]},
                "rule_evaluations": {"eligible_in_slot": True}, **forecasts[rid],
                "unavailable_utility": 0.0,
            })
    ranking = workflow.call("rank_options", {
        "options": options, "weights": {"fit": 1.0},
        "hard_constraints": {"capacity": {"min": course["enrollment"]},
                             "equipment": {"contains_all": course["required_equipment"]}},
    }, permit_no_solution=True)
    order = [row["option_id"] for row in ranking["result"].get("ranked_options", [])]
    model = make_recovery(cid, closed, slot, number, assignments, order, checks, certain)
    plan = workflow.call("plan_contingency", model, permit_no_solution=True)
    results = {
        "selected_module": "group05_planner", "availability": forecasts,
        "decision": ranking["result"], "planner": plan["result"],
    }
    if plan["status"] == "no_solution":
        return workflow.finish(results, "No valid replacement plan covers the modeled outcomes.", no_solution=True)
    observations = ("certain",) if certain else ("approved", "denied") if observed == "both" else (observed,)
    results["simulation"] = {name: replay(plan["result"], model, name) for name in observations}
    return workflow.finish(results, "A replacement plan was verified with simulated execution.")
