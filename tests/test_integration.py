"""Acceptance tests for the assignment's three workflows, without mock modules."""

from copy import deepcopy

import pytest

from modules.group01_controller import run
from shared.contract_validation import validate_response
from shared.loader import load_environment, load_json


@pytest.fixture(scope="module")
def scenarios():
    return load_json("integration_scenarios.json")


def execute(request):
    response = run(request)
    assert validate_response(response, request["request_id"], "group01_controller") == []
    assert all(not row["mock"] for row in response["result"]["execution_trace"])
    return response


def modules(response):
    return list(dict.fromkeys(row["module"] for row in response["result"]["execution_trace"]))


def assert_timetable(assignment_rows):
    env = load_environment()
    rooms = {room["room_id"]: room for room in env["rooms"]}
    courses = {course["course_id"]: course for course in env["courses"]}
    lecturers = {lecturer["lecturer_id"]: lecturer for lecturer in env["lecturers"]}
    room_pairs = set()
    lecturer_pairs = set()
    for row in assignment_rows:
        room = rooms[row["room_id"]]
        course = courses[row["course_id"]]
        lecturer = lecturers[course["lecturer_id"]]
        assert course["enrollment"] <= room["capacity"]
        assert set(course["required_equipment"]) <= set(room["equipment"])
        assert room["status"] == "available"
        assert row["slot_id"] in lecturer["available_slots"]
        room_pair = (row["room_id"], row["slot_id"])
        lecturer_pair = (lecturer["lecturer_id"], row["slot_id"])
        assert room_pair not in room_pairs and lecturer_pair not in lecturer_pairs
        room_pairs.add(room_pair)
        lecturer_pairs.add(lecturer_pair)


def test_a_uses_knowledge_inference_scheduling_optimization_and_ranking(scenarios):
    response = execute(scenarios["A"])
    assert response["status"] == "success"
    assert modules(response) == [
        "group06_knowledge", "group07_inference", "group04_scheduler",
        "group03_optimizer", "group10_utility",
    ]
    result = response["result"]
    rows = result["assignments"]
    assert {(r["course_id"], r["session_number"]) for r in rows} == {("AI501", 1), ("AI501", 2)}
    assert_timetable(rows)
    assert result["decision"]["recommendation"] in {"optimized", "baseline"}


def test_a_rejects_available_but_unqualified_room(scenarios):
    request = deepcopy(scenarios["A"])
    request["payload"]["room_ids"] = ["R104"]
    response = execute(request)
    assert response["status"] == "no_solution"
    assert response["result"]["execution_trace"][-1]["module"] == "group04_scheduler"


def test_b_runs_both_outcomes_with_probabilities_from_real_modules(scenarios):
    response = execute(scenarios["B"])
    assert response["status"] == "success"
    assert modules(response) == [
        "group06_knowledge", "group07_inference", "group08_bayesian",
        "group09_temporal", "group04_scheduler", "group10_utility", "group05_planner",
    ]
    result = response["result"]
    assert result["planner"]["algorithm"] == "and_or"
    ranking = result["decision"]["ranked_options"]
    rooms = [row["option_id"] for row in ranking]
    assert set(rooms) == {"R101", "R102"}
    assert all(row["probability_source"] == "group09_temporal" for row in ranking)
    assert all(0 <= values["availability_probability"] <= 1 and
               0 <= values["next_availability_probability"] <= 1
               for values in result["availability"].values())
    for outcome, room in zip(("approved", "denied"), rooms):
        simulated = result["simulation"][outcome]
        assert simulated["goal_reached"]
        assert simulated["final_state"]["room_id"] == room
        assert simulated["final_state"]["slot_id"] == "MON_09"
        assert simulated["steps"][1]["outcome"] == outcome


def test_b_no_backup_reports_no_solution_instead_of_only_happy_path(scenarios):
    request = deepcopy(scenarios["B"])
    request["payload"]["unavailable_room_ids"] = ["R102"]
    response = execute(request)
    assert response["status"] == "no_solution"
    assert response["result"]["planner"]["goal_verified"] is False
    assert "simulation" not in response["result"]


def test_b_certain_reservation_and_one_room_produces_a_bfs_plan(scenarios):
    request = deepcopy(scenarios["B"])
    request["payload"].update(reservation_certain=True, candidate_room_ids=["R101"])
    response = execute(request)
    assert response["status"] == "success"
    assert response["result"]["planner"]["algorithm"] == "bfs"
    assert response["result"]["simulation"]["certain"]["final_state"]["room_id"] == "R101"


def test_b_retains_other_bookings_but_replaces_the_displaced_session(scenarios):
    request = deepcopy(scenarios["B"])
    request["payload"].update(reservation_certain=True, bookings=[
        {"course_id": "AI501", "session_number": 1, "room_id": "R103", "slot_id": "MON_09"},
        {"course_id": "AI502", "session_number": 1, "room_id": "R101", "slot_id": "MON_09"},
    ])
    response = execute(request)
    assert response["status"] == "success"
    assert response["result"]["simulation"]["certain"]["final_state"]["room_id"] == "R102"


def test_b_rejects_a_replacement_if_the_lecturer_is_already_booked(scenarios):
    request = deepcopy(scenarios["B"])
    request["payload"].update(reservation_certain=True, bookings=[
        {"course_id": "LAB503", "room_id": "LAB1", "slot_id": "MON_09"},
    ])
    response = execute(request)
    assert response["status"] == "no_solution"
    assert response["result"]["decision"]["ranked_options"] == []


def test_c_resolves_lab_contention_and_routes_the_lecturer(scenarios):
    response = execute(scenarios["C"])
    assert response["status"] == "success"
    assert modules(response) == [
        "group06_knowledge", "group07_inference", "group04_scheduler",
        "group02_search", "group03_optimizer", "group10_utility",
    ]
    result = response["result"]
    assert result["diagnosis"]["room_conflict_proved"]
    assignments = result["assignments"]
    assert_timetable(assignments)
    lab_sessions = [row for row in assignments if row["course_id"] in {"LAB501", "LAB503"}]
    assert {row["room_id"] for row in lab_sessions} == {"LAB1"}
    assert len({row["slot_id"] for row in lab_sessions}) == 2
    [route] = result["routes"]
    assert route["path"][0] == "B2" and route["path"][-1] == "B1"
    assert route["travel_minutes"] <= route["gap_minutes"]


def test_c_does_not_return_a_schedule_with_unreachable_travel(scenarios):
    request = deepcopy(scenarios["C"])
    graph = load_environment()["campus_graph"]
    request["payload"]["blocked_edges"] = [
        [e["source"], e["target"]] for e in graph["edges"]
        if "B2" in (e["source"], e["target"])
    ]
    response = execute(request)
    assert response["status"] == "no_solution"
    assert any(row["module"] == "group02_search" and row["status"] == "no_solution"
               for row in response["result"]["execution_trace"])
