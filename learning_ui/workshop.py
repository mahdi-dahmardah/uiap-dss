"""Interactive classroom exercises backed by the project modules."""

import json
from pathlib import Path

from modules import group01_controller, group05_planner, group07_inference
from shared.contracts import build_request

DATA = Path(__file__).resolve().parent.parent / "data"

# One synthetic meeting per class. Keep the room alternatives small so the
# two reservation branches are easy to follow in a classroom demonstration.
MEETINGS = {
    "AI501": ("R103", "MON_09", ("R101", "R102")),
    "AI502": ("R101", "THU_11", ("R201", "R301")),
    "AI503": ("R202", "WED_09", ("R101", "R302")),
}


def _index(filename, key):
    rows = json.loads((DATA / filename).read_text(encoding="utf-8"))
    return {row[key]: row for row in rows}


def catalog():
    courses = _index("courses.json", "course_id")
    rooms = _index("rooms.json", "room_id")
    slots = _index("timeslots.json", "slot_id")
    classes = []
    shown_rooms = {}
    for course_id, (room_id, slot_id, alternatives) in MEETINGS.items():
        course, slot = courses[course_id], slots[slot_id]
        classes.append({
            "id": course_id, "name": course["name"], "room": room_id,
            "day": slot["day"], "time": slot["start"], "enrollment": course["enrollment"],
        })
        for key in (room_id, *alternatives):
            room = rooms[key]
            shown_rooms[key] = {"capacity": room["capacity"], "equipment": room["equipment"]}
    return {"classes": classes, "rooms": shown_rooms}


def _projector_plan(course_id, room_id, certain, backup):
    initial = {
        "room_id": room_id, "projector_ready": False, "portable_requested": "pending",
        "handouts_ready": backup, "handouts_distributed": False, "class_can_proceed": False,
    }
    actions = [
        ("request_portable", {"portable_requested": "pending"},
         {"portable_requested": "approved", "projector_ready": True} if certain else {}, "portable_allowed"),
        ("continue_projector", {"projector_ready": True}, {"class_can_proceed": True}, "portable_allowed"),
        ("distribute_handouts", {"portable_requested": "denied", "handouts_ready": True},
         {"handouts_distributed": True}, "handouts_allowed"),
        ("continue_handouts", {"handouts_distributed": True}, {"class_can_proceed": True}, "handouts_allowed"),
    ]
    facts = [f"portable_allowed({course_id})"]
    if backup:
        facts.append(f"handouts_allowed({course_id})")
    checks = {}
    for predicate in ("portable_allowed", "handouts_allowed"):
        query = f"{predicate}({course_id})"
        checks[predicate] = group07_inference.run(build_request("infer_rules", {
            "query": query, "rules": [], "facts": facts, "method": "both",
        }))

    request = build_request("plan_contingency", {
        "initial_state": initial, "goal": {"class_can_proceed": True},
        "actions": [{"id": name, "preconditions": conditions, "effects": effects,
                     "rule_queries": [f"{predicate}({course_id})"]}
                    for name, conditions, effects, predicate in actions],
        "rule_checks": {name: [checks[predicate]] for name, _, _, predicate in actions},
        "possible_outcomes": {} if certain else {"request_portable": {
            "approved": {"portable_requested": "approved", "projector_ready": True},
            "denied": {"portable_requested": "denied"},
        }},
    })
    response = group05_planner.run(request)
    return response["status"], response["result"], initial


def _closure_plan(course_id, room_id, slot_id, alternatives, certain, backup):
    initial = {"room_id": room_id, "class_can_proceed": False}
    response = group01_controller.run(build_request("room_closed", {
        "course_id": course_id, "closed_room_id": room_id, "slot_id": slot_id,
        "candidate_room_ids": list(alternatives if backup else alternatives[:1]),
        "reservation_certain": certain,
    }))
    return response["status"], response["result"].get("planner", {}), initial


def _policy(result, initial):
    """Give the browser one step format for both real planner outputs."""
    if "conditional_policy" in result:
        policy = result["conditional_policy"]
        return {"start": policy["initial_node"], "nodes": {
            key: {
                "state": node["state"], "goal": node["goal_reached"],
                "action": node.get("action_id"),
                "outcomes": {name: branch["next_node"] for name, branch in node.get("outcomes", {}).items()},
            }
            for key, node in policy["nodes"].items()
        }}

    nodes = {}
    state = initial
    for index, step in enumerate(result["plan"]):
        nodes[str(index)] = {"state": state, "goal": False, "action": step["action_id"],
                             "outcomes": {step["outcome"]: str(index + 1)}}
        state = step["state_after"]
    nodes[str(len(nodes))] = {"state": state, "goal": True, "action": None, "outcomes": {}}
    return {"start": "0", "nodes": nodes}


def simulate(course_id, disruption, certain, backup):
    room_id, slot_id, options = MEETINGS[course_id]
    if disruption == "projector":
        status, result, initial = _projector_plan(course_id, room_id, certain, backup)
    else:
        status, result, initial = _closure_plan(course_id, room_id, slot_id, options, certain, backup)

    if status not in ("success", "no_solution"):
        raise RuntimeError(f"Unexpected planning status: {status}")
    policy = _policy(result, initial) if status == "success" else None
    return {"status": status, "algorithm": result.get("algorithm"), "initial": initial,
            "policy": policy, "max_steps": result.get("worst_case_actions")}
