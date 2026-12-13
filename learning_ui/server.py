"""Local teaching interface for the UIAP-DSS implementation in this checkout."""

import argparse
import json
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
if not __package__:
    sys.path.insert(0, str(ROOT))

from modules import (group01_controller as controller, group02_search as search,
                     group03_optimizer as optimizer, group04_scheduler as schedule,
                     group05_planner as planner, group06_knowledge as knowledge,
                     group07_inference as infer, group08_bayesian as bayes,
                     group09_temporal as temporal, group10_utility as utility)
from shared.contracts import build_request
from learning_ui import workshop


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def send(module, task, payload):
    question = build_request(task, payload, request_id=f"LEARN-{task}")
    return question, module.run(question)


def report(note, cards, columns, rows, input_data, output, status="success"):
    return {"status": status, "note": note, "cards": cards, "columns": columns,
            "rows": rows, "request": input_data, "response": output}


def schedule_example(case):
    request = read(ROOT / "data/group04_demo.json")
    payload = request["payload"]
    if case == "conflict":
        payload["fixed_assignments"].append({
            "course_id": "AI501", "room_id": "R101", "slot_id": "MON_09",
        })
    payload["algorithm"] = "basic" if case == "basic" else "mrv_forward_checking"
    return payload


def system_demo(case):
    scenario = {"allocation": "A", "closure": "B", "no-fallback": "B", "conflict": "C"}[case]
    request = read(ROOT / "data/integration_scenarios.json")[scenario]
    if case == "no-fallback":
        request["payload"]["unavailable_room_ids"] = ["R102"]
    response = controller.run(request)
    output = response["result"]
    trace = output.get("execution_trace", [])
    notes = {
        "allocation": "Group 1 received the request and called the project modules to select the final schedule.",
        "closure": "The planner simulated both booking outcomes. The room ranking used the availability forecast.",
        "no-fallback": "With the backup room closed, a rejected booking leaves no recovery path. The controller reports the planner’s result.",
        "conflict": "The two classes use LAB1 at different times. The result includes the instructor’s route and estimated travel time.",
    }
    cards = [["Scenario", scenario], ["Module Calls", len(trace)], ["Status", response["status"]]]
    columns = ["Course", "Session", "Room", "Time"]
    rows = [[x["course_id"], x["session_number"], x["room_id"], x["slot_id"]]
            for x in output.get("assignments", [])]
    if output.get("simulation"):
        columns = ["Booking Outcome", "Final Room", "Actions Applied"]
        labels = {"approved": "Approved", "denied": "Rejected", "certain": "Guaranteed"}
        rows = [[labels[name], value["final_state"]["room_id"], len(value["steps"])]
                for name, value in output["simulation"].items()]
    overview = report(notes[case], cards, columns, rows, request, response, response["status"])
    overview["trace"] = {
        "columns": ["Task", "Module", "Status"],
        "rows": [[step["task"], step["module"], step["status"]] for step in trace],
    }
    if output.get("routes"):
        overview["comparison"] = {
            "columns": ["Instructor", "Route", "Distance (m)"],
            "rows": [[route["lecturer_id"], " → ".join(route["path"]), route["distance_metres"]]
                     for route in output["routes"]],
        }
    return overview


def g1(case):
    if case in ("workflow", "planner"):
        request = (g5("uncertain")["request"] if case == "planner" else
                   build_request("schedule_class", {"course_id": "AI501"}, "LEARN-CHAIN"))
        response = controller.run(request)
        trace = response["result"].get("execution_trace", [])
        return report(
            ("The controller runs the integrated workflow with the actual modules. "
             "If a step fails, the trace shows where the workflow stopped."),
            [["Controller", "group01_controller"], ["Steps Run", len(trace)]],
            ["Task", "Module", "Status"],
            [[step["task"], step["module"], step["status"]] for step in trace],
            request, response, response["status"],
        )
    payload = schedule_example("enhanced")
    request = build_request("schedule_class", payload, "LEARN-CONTROLLER")
    if case == "invalid":
        request.pop("context")
    response = controller.run(request)
    valid = case != "invalid"
    return report(
        "The controller accepted the request and sent it to the Group 4 scheduler."
        if valid else "The controller rejected the request because it lacked context.",
        [["Requested Task", "schedule_class"], ["Responding Module", response["result"].get("selected_module", response["module"])],
         ["Status", response["status"]]],
        ["Course", "Room", "Time"],
        [[a["course_id"], a["room_id"], a["slot_id"]] for a in response["result"].get("module_result", {}).get("assignments", [])],
        request, response, response["status"],
    )


def g2(case):
    graph, xy, _ = search.load_graph(ROOT / "data/campus_graph.json")
    start, goal = ("Gate", "B3")
    blocked_edges = [frozenset((start, neighbor)) for neighbor, _ in graph[start]] if case == "blocked" else []
    output = {
        "BFS": search.bfs(graph, start, goal, blocked_edges),
        "UCS": search.ucs(graph, start, goal, blocked_edges),
        "A*": search.astar(graph, xy, start, goal, blocked_edges),
    }
    return report(
        "All three algorithms used the same map. Compare route costs and the number of locations examined."
        if not blocked_edges else "All paths out of Gate are blocked, so there is no allowed route.",
        [["Start", start], ["Destination", goal], ["Blocked Paths", len(blocked_edges)]],
        ["Method", "Route", "Cost", "States Examined"],
        [[method, " → ".join(row["path"]) or "—", row["total_cost"], row["expanded_nodes"]]
         for method, row in output.items()],
        {"start": start, "goal": goal, "blocked_edges": [sorted(edge) for edge in blocked_edges]},
        output, "no_solution" if blocked_edges else "success",
    )


def g3(case):
    assignments = [
        {"course_id": "AI501", "room_id": "R101", "slot_id": "MON_09"},
        {"course_id": "AI501", "room_id": "R201" if case == "improve" else "R102", "slot_id": "MON_11"},
    ]
    request, response = send(optimizer, "optimize_allocation", {
        "assignments": assignments, "preferences": {"preferred_buildings": {"AI501": ["B1"]}}, "seed": 42,
    })
    result = response["result"]
    rows = [[a["course_id"], before["room_id"], a["room_id"], a["slot_id"]]
            for before, a in zip(assignments, result.get("assignments", []))]
    overview = report(
        "Group 3 improves room assignments based on preferences while keeping session times fixed.",
        [["Initial Cost", result.get("objective_before")],
         ["Final Cost", result.get("objective_after")],
         ["Selected Algorithm", result.get("algorithm")]],
        ["Course", "Original Room", "Proposed Room", "Time"],
        rows, request, response, response["status"],
    )
    metrics = response["metrics"]
    if all(method in metrics for method in ("hill_climbing", "simulated_annealing")):
        overview["comparison"] = {
            "columns": ["Method", "Final Cost", "Attempts"],
            "rows": [
                [label, metrics[method]["final_cost"], metrics[method]["iterations"]]
                for method, label in (("hill_climbing", "Hill Climbing"),
                                      ("simulated_annealing", "Simulated Annealing"))
            ],
        }
    return overview


def g4(case):
    request, response = send(schedule, "schedule_class", schedule_example(case))
    result = response["result"]
    metrics = response["metrics"]
    return report(
        "Both AI502 sessions fit in the lab without double-booking the instructor or room."
        if response["status"] == "success" else "Two classes are fixed to the same room and time. The scheduler finds no valid solution.",
        [["Scheduled Sessions", len(result.get("assignments", []))],
         ["Method", metrics.get("algorithm")], ["Assignments Tried", metrics.get("attempted_values")]],
        ["Course", "Session", "Room", "Time"],
        [[a["course_id"], a["session_number"], a["room_id"], a["slot_id"]]
         for a in result.get("assignments", [])], request, response, response["status"],
    )


def rows_for_closure(allow_backup):
    by_id = {r["room_id"]: r for r in read(ROOT / "data/rooms.json")}
    selected = [by_id[rid].copy() for rid in ("R103", "R101", "R102")]
    selected[0]["status"] = "unavailable"
    if not allow_backup:
        selected[2]["status"] = "unavailable"
    course = next(row for row in read(ROOT / "data/courses.json") if row["course_id"] == "AI501")
    return selected, course


def inference_queries(rooms, course, available, queries):
    facts = [infer.format_atom(f) for f in infer.load_facts_from_data(rooms, [course], [])]
    facts.append("scheduled_in(AI501, R103, MON_09)")
    facts.extend(f"available_at({room}, MON_09)" for room in available)
    checks = {}
    for query in queries:
        _, checks[query] = send(infer, "infer_rules", {"query": query, "facts": facts, "method": "both"})
    return facts, checks


def g5(case):
    deterministic = case == "certain"
    backup = case != "no-backup"
    rooms, course = rows_for_closure(backup)
    options, feasibility = {}, {}
    for option, room in zip(("preferred", "backup"), rooms[1:]):
        fixed = {"course_id": "AI501", "session_number": 1,
                 "room_id": room["room_id"], "slot_id": "MON_09"}
        _, response = send(schedule, "schedule_class", {
            "courses": [course], "rooms": [room], "slots": ["MON_09", "MON_11"],
            "fixed_assignments": [fixed],
        })
        feasibility[option] = response
        if response["status"] == "success":
            options[option] = next(row for row in response["result"]["assignments"] if row["session_number"] == 1)

    payload = read(ROOT / "data/group05_room_closure.json")
    payload.pop("description")
    queries = dict.fromkeys(q for a in payload["actions"] for q in a["rule_queries"])
    facts, checks = inference_queries(rooms, course, [row["room_id"] for row in options.values()], queries)

    candidates = []
    for option, room in zip(("preferred", "backup"), rooms[1:]):
        if option not in options:
            continue
        query = f"eligible_in_slot({room['room_id']}, AI501, MON_09)"
        check = checks[query]["result"]
        candidates.append({
            "option_id": option, "assignment": options[option],
            "attributes": {"spare_capacity": (room["capacity"] - course["enrollment"]) / room["capacity"]},
            "facts": {"capacity": room["capacity"], "equipment": room["equipment"]},
            "rule_evaluations": {"eligible_in_slot": check.get("status_of_query") == "true"
                                 and check.get("agree") is True and not check.get("contradictions")},
        })
    ranking_request, ranking_response = send(utility, "rank_options", {
        "options": candidates,
        "weights": {"spare_capacity": 1.0},
        "hard_constraints": {"capacity": {"min": course["enrollment"]},
                             "equipment": {"contains_all": course["required_equipment"]}},
    })

    payload.update(
        feasible_options=options,
        ranked_option_ids=[row["option_id"] for row in ranking_response["result"].get("ranked_options", [])],
        rule_checks={a["id"]: [checks[q] for q in a["rule_queries"]] for a in payload["actions"]},
    )
    if deterministic:
        payload["possible_outcomes"] = {}
        next(a for a in payload["actions"] if a["id"] == "reserve_alternative")["effects"] = {"reservation": "R101"}

    request, response = send(planner, "plan_contingency", payload)
    ranked = ranking_response["result"].get("ranked_options", [])
    return {
        "status": response["status"], "initial": payload["initial_state"], "rooms": rooms,
        "result": response["result"], "metrics": response["metrics"],
        "feasibility": {key: result["status"] for key, result in feasibility.items()},
        "rule_status": {query: result["result"].get("status_of_query") for query, result in checks.items()},
        "ranking": [{"room": options[x["option_id"]]["room_id"], "utility": x["expected_utility"]} for x in ranked],
        "request": request, "response": response,
        "handoff": {"group04": feasibility, "group07": {"facts": facts, "answers": checks},
                    "group10": {"request": ranking_request, "response": ranking_response}},
    }


def g6(case):
    query = {"predicate": "teaches", "arguments": ["?lecturer", "AI501"]} if case == "lecturer" else {
        "predicate": "has_equipment", "arguments": ["R101", "?equipment"],
    }
    facts = [{"predicate": "has_capacity", "arguments": ["R101", 10]}] if case == "contradiction" else []
    request, response = send(knowledge, "query_knowledge", {"facts": facts, "query": query})
    matches = response["result"].get("matches", [])
    return report(
                  "Group 6 rejects the new capacity because it conflicts with the room record."
                  if facts else "A question mark marks a variable. Group 6 matches it against the recorded facts.",
                  [["Predicate", query["predicate"]], ["Matches", len(matches)]],
                  ["Recorded Fact", "Variable Value"],
                  [[m["fact"]["predicate"] + "(" + ", ".join(map(str, m["fact"]["arguments"])) + ")",
                    ", ".join(f"{k} = {v}" for k, v in m["bindings"].items())] for m in matches],
                  request, response, response["status"])


def g7(case):
    rooms, course = rows_for_closure(True)
    if case == "unsuitable":
        rooms[1]["capacity"] = 25
    query = {"eligible": "eligible_room(R101, AI501)", "unsuitable": "eligible_room(R101, AI501)",
             "unknown": "eligible_room(R999, AI501)", "closure": "needs_alternative(AI501)"}[case]
    facts, decisions = inference_queries(rooms, course, ("R101", "R102"), (query,))
    response = decisions[query]
    result = response["result"]
    proof = result.get("proof_trace", [])
    if not proof and result.get("conclusion"):
        _, opposite = inference_queries(rooms, course, ("R101", "R102"), (result["conclusion"],))
        proof = opposite[result["conclusion"]]["result"].get("proof_trace", [])
    return report(
        {"true":"The facts support this claim.",
         "false":"The rules prove the opposite claim. In this example, the room is too small.",
         "unknown":"The available facts do not prove or disprove the claim."}.get(result.get("status_of_query"), ""),
        [["Result", result.get("status_of_query")],
         ["Forward Proof", result.get("forward", {}).get("proved")],
         ["Backward Proof", result.get("backward", {}).get("proved")]],
        ["Rule", "Step Result", "Premises"],
        [[step["rule_id"], step["conclusion"], " · ".join(step["premises"])] for step in proof],
        {"query": query, "facts": facts}, response, response["status"],
    )


def g8(case):
    request = read(ROOT / "data/group08_request.json")
    request["payload"]["evidence"] = {
        "fault": {"maintenance_reported": True},
        "clear": {"maintenance_reported": False},
        "no-evidence": {},
    }[case]
    response = bayes.run(request)
    result = response["result"]
    values = [
        ("Before Evidence", result.get("prior_probability_available")),
        ("Exact Inference", result.get("availability_probability")),
        ("Sampling Estimate", result.get("approximate_inference", {}).get("probability_available")),
    ]
    return report(
        "Changing the maintenance report changes the estimated room availability. The example runs exact inference and sampling.",
        [["Room", request["payload"]["room_id"]],
         ["Availability Probability", f"{result['availability_probability']:.1%}" if "availability_probability" in result else "—"],
         ["Sample Count", request["payload"]["num_samples"]]],
        ["Method", "Availability Probability"],
        [[name, f"{value:.1%}"] for name, value in values if value is not None],
        request, response, response["status"],
    )


def g9(case):
    if case == "evaluation":
        output = json.loads(subprocess.check_output(
            [sys.executable, "-m", "group09.main", "--evaluate"],
            cwd=ROOT, text=True,
        ))
        return report(
            "Compare the model’s predictions for the second half of the sample with a baseline that always predicts the most common state.",
            [["Evaluation Slots", output["held_out_slots"]], ["Fixed Baseline", output["baseline_most_frequent_state"]]],
            ["Method", "Accuracy", "Brier Score (lower is better)"],
            [[label, f"{output[key]['accuracy']:.1%}", output[key]["mean_brier_score"]]
             for key, label in (("hmm", "HMM"), ("baseline", "Fixed Baseline"))],
            {"dataset": "group09/data/observations.json", "mode": "evaluate"}, output,
        )
    request = read(ROOT / "group09/examples/predict_status.json")
    request["payload"]["observations"] = {
        "mixed": ["ReportedFree", "ReportedBusy", "FaultReported"],
        "faults": ["FaultReported"] * 3,
        "prior": [],
    }[case]
    response = temporal.run(request)
    result = response["result"]
    states = {"Available": "Available", "Occupied": "Occupied", "Unavailable": "Unavailable"}
    return report("The hidden Markov model reads observations in order and produces a separate forecast for the next time slot.",
                  [["Room", request["payload"]["room_id"]], ["Observation Count", len(request["payload"]["observations"])]],
                  ["Room State", "Current Probability", "Next-Slot Probability"],
                  [[label, f"{result['filtered_probabilities'][key]:.1%}",
                    f"{result['next_state_probabilities'][key]:.1%}"] for key, label in states.items()]
                  if response["status"] == "success" else [],
                  request, response, response["status"])


def g10(case):
    request = read(ROOT / "data/group10_request.json")
    if case == "certain":
        for option in request["payload"]["options"]:
            for field in ("availability_probability", "next_availability_probability", "unavailable_utility"):
                option.pop(field, None)
    response = utility.run(request)
    result = response["result"]
    ranked = [[row["option_id"], f"{row['utility']:.2f}", f"{row['expected_utility']:.2f}"]
              for row in result.get("ranked_options", [])]
    if result.get("rejected_options"):
        for row in result["rejected_options"]:
            ranked.append([row["option_id"], "Rejected", "—"])
    return report("The ranker filters out options that fail hard constraints, then scores eligible options using the criteria weights and availability probabilities.",
                  [["Top Recommendation", result.get("recommendation")], ["Eligible Options", len(result.get("ranked_options", []))]],
                  ["Option", "Base Score", "Expected Score"],
                  ranked, request, response, response["status"])


DEMO = {
    0: (system_demo, {"allocation", "closure", "no-fallback", "conflict"}),
    1: (g1, {"valid", "invalid", "workflow", "planner"}), 2: (g2, {"compare", "blocked"}),
    3: (g3, {"improve", "ready"}), 4: (g4, {"enhanced", "basic", "conflict"}),
    5: (g5, {"uncertain", "certain", "no-backup"}), 6: (g6, {"lecturer", "equipment", "contradiction"}),
    7: (g7, {"eligible", "unsuitable", "unknown", "closure"}), 8: (g8, {"fault", "clear", "no-evidence"}),
    9: (g9, {"mixed", "faults", "prior", "evaluation"}), 10: (g10, {"probability", "certain"}),
}

STATIC = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/styles.css": ("styles.css", "text/css; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
    "/module-contracts.js": ("module-contracts.js", "text/javascript; charset=utf-8"),
    "/workshop": ("workshop.html", "text/html; charset=utf-8"),
    "/workshop.css": ("workshop.css", "text/css; charset=utf-8"),
    "/workshop.js": ("workshop.js", "text/javascript; charset=utf-8"),
}


class LessonHandler(BaseHTTPRequestHandler):
    def _send(self, data, kind, status=200):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'self'")
        self.end_headers()
        self.wfile.write(data)

    def _json(self, data, status=200):
        self._send(json.dumps(data, ensure_ascii=False, allow_nan=False).encode("utf-8"),
                   "application/json; charset=utf-8", status)

    def do_GET(self):
        url = urlparse(self.path)
        path = url.path
        if path in STATIC:
            name, kind = STATIC[path]
            self._send((HERE / name).read_bytes(), kind)
            return
        parts = path.split("/")
        if parts[1:3] == ["api", "workshop"]:
            self._workshop(parts[3:], parse_qs(url.query, keep_blank_values=True))
            return
        if len(parts) != 5 or parts[1:3] != ["api", "demo"] or not parts[3].isdigit():
            self._json({"error": "Page not found."}, 404)
            return
        demo = DEMO.get(int(parts[3]))
        if demo is None or parts[4] not in demo[1]:
            self._json({"error": "Scenario not found."}, 404)
            return
        try:
            self._json(demo[0](parts[4]))
        except Exception as exc:
            self.log_error("%s", exc)
            self._json({"error": "The example could not run.", "detail": str(exc)}, 500)

    def _workshop(self, parts, options):
        try:
            if parts == ["classes"]:
                self._json(workshop.catalog())
                return
            if (len(parts) != 2 or parts[0] not in workshop.MEETINGS
                    or parts[1] not in ("room", "projector")):
                self._json({"error": "Class or disruption not found."}, 404)
                return
            flags = {"certain": ["0"], "backup": ["1"], **options}
            if flags.keys() != {"certain", "backup"} or any(
                    value not in (["0"], ["1"]) for value in flags.values()):
                self._json({"error": "Invalid workshop options."}, 400)
                return
            self._json(workshop.simulate(*parts, certain=flags["certain"] == ["1"],
                                         backup=flags["backup"] == ["1"]))
        except Exception as exc:
            self.log_error("Workshop: %s", exc)
            self._json({"error": "The workshop scenario could not run."}, 500)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", default=8765, type=int)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), LessonHandler) as server:
        print(f"UIAP-DSS classroom lab: http://127.0.0.1:{server.server_port}/", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
