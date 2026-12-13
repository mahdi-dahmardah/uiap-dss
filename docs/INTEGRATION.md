# Running and verifying the integrated fork

The exercise uses the synthetic shared dataset and real module execution. Development
mocks are disabled in `config.json`. All module calls preserve the request ID and
context. The controller keeps a trace with the outcome of every call.

## Start from one entry point

```sh
python main.py
python main.py --scenario B --json
python main.py --request /path/to/request.json --json
python -m pytest -q
```

Use `requirements.txt` from the repository root. The root test run includes the
Group 9 forecast tests alongside the other groups' tests. The pgmpy comparison
is optional. NumPy is required for Group 9.

## Handoffs

- **A: classroom allocation.** G1 retrieves knowledge from G6, checks room
  eligibility through G7, schedules required sessions with G4, compares
  allocations with G3, and passes complete feasible schedules to G10. G4's
  independent validator checks both candidates before ranking.
- **B: classroom closure.** G6 supplies the starting facts and G7 verifies the
  closure and alternatives. G8 supplies a static estimate and G9 a forecast
  for the following slot. G4 verifies each replacement, then G10 ranks it using
  the Group 9 forecast as its explicitly chosen probability source. The two
  probabilities remain labeled and are never multiplied. G5 builds a recovery
  policy, then G1 replays the modeled effects and checks the goal in each branch.
- **C: lab conflict and travel.** G7 identifies the contested lab from the two
  requested bookings. G4 schedules the lab at distinct times and G2 searches
  permitted routes between the lecturer's consecutive sessions. G3 and G10
  compare the feasible timetables with those travel checks preserved.

The shared dataset validation and the mandatory individual tests are separate
from the system checks in [tests/test_integration.py](../tests/test_integration.py).

## Experiment with a closure

Copy the B request from [integration_scenarios.json](../data/integration_scenarios.json)
into its own JSON file. Try one of these payload changes:

- Add `"unavailable_room_ids": ["R102"]`. A rejection at R101 leaves no guaranteed
  fallback, so the controller returns `no_solution`.
- Set `"reservation_certain": true` and keep only R101 in `candidate_room_ids`.
  G5 returns a deterministic BFS plan.
- Set `"reservation_outcome": "denied"` to replay only the contingency branch of
  the computed policy.
- Supply `bookings` if other classes already hold rooms or if their lecturers
  are occupied. Each booking carries `course_id`, `room_id`, `slot_id`, and an
  optional `session_number`. The displaced booking itself can be included.

The lesson models one uncertain reservation followed by a guaranteed backup
reservation when an eligible backup is available. C uses a fixed walking speed of
60 metres per minute to compare route distance against the time gap. Both are
explicit assumptions of the synthetic demonstration.
