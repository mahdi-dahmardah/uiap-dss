"""Execute a UIAP-DSS scenario or dispatch a shared JSON request."""

import argparse
import json
from pathlib import Path

from modules.group01_controller import run
from shared.loader import load_json


def show(response):
    print(f"{response['request_id']}: {response['status']}")
    print(f"  {response['explanation']}")
    if response["error"]:
        print(f"  {response['error']}")
    result = response["result"]
    trace = result.get("execution_trace", [])
    if trace:
        steps = list(dict.fromkeys(row["module"] for row in trace))
        print("  Modules: " + " -> ".join(steps))
    for assignment in result.get("assignments", []):
        print(f"  {assignment['course_id']} #{assignment['session_number']}"
              f" -> {assignment['room_id']} at {assignment['slot_id']}")
    for outcome, simulation in result.get("simulation", {}).items():
        final = simulation["final_state"]
        actions = " -> ".join(row["action_id"] for row in simulation["steps"])
        print(f"  Reservation {outcome}: {actions}; final room {final['room_id']}")
    for route in result.get("routes", []):
        print(f"  {route['lecturer_id']}: {' -> '.join(route['path'])}"
              f" ({route['distance_metres']} m; {route['gap_minutes']} min available)")
    print()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--scenario", type=str.upper, choices=("A", "B", "C", "ALL"),
                        help="Run an assignment scenario. Defaults to ALL.")
    source.add_argument("--request", type=Path, help="Path to one shared request JSON.")
    parser.add_argument("--json", action="store_true", help="Print the complete response.")
    args = parser.parse_args()
    try:
        if args.request:
            cases = [json.loads(args.request.read_text(encoding="utf-8-sig"))]
        else:
            scenarios = load_json("integration_scenarios.json")
            names = scenarios if args.scenario in (None, "ALL") else [args.scenario]
            cases = [scenarios[name] for name in names]
    except (OSError, ValueError) as exc:
        parser.error(str(exc))

    responses = [run(request) for request in cases]
    if args.json:
        print(json.dumps(responses[0] if len(responses) == 1 else responses,
                         indent=2, ensure_ascii=False, allow_nan=False))
    else:
        for response in responses:
            show(response)
    return int(any(response["status"] in {"invalid_input", "error"} for response in responses))


if __name__ == "__main__":
    raise SystemExit(main())
