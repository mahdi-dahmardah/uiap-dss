# University Intelligent Academic Planning and Decision Support System

## UIAP-DSS

**University:** Afghan International Islamic University  
**Faculty:** Computer Science  
**Department:** Artificial Intelligence  
**Course:** AI Techniques  
**Lecturer:** Assistant Professor Dr. Rohani Rohan  
**Group:** Group 1

## Project Overview

The University Intelligent Academic Planning and Decision Support System is an integrated AI application consisting of two cooperating intelligent agents and ten interconnected AI modules.

## Group 1 Responsibilities

- Goal-based intelligent agent controller
- Request validation and task identification
- Agent state management
- Dynamic module dispatch
- Multi-step workflow coordination
- Execution tracing and error handling
- System integration

## Technologies

- Python 3.11+
- JSON
- Pytest
- Git

## Team demo and walkthrough

This branch contains the integrated project, the browser-based learning interface,
and the [Persian walkthrough and diagrams](docs/PROJECT_WALKTHROUGH_FA.md).
After installing the repository requirements, run
`python -m learning_ui.server` and open [the local interface](http://127.0.0.1:8765/#group-0).
The [interface guide](learning_ui/README.md) includes setup commands for Windows,
macOS, and Linux.

## Run the integrated system

Use Python 3.11 or later. From the repository root:

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python main.py
python -m pytest -q
```

On Windows, activate the environment with `.venv\Scripts\Activate.ps1`.
`python main.py` runs the three assignment scenarios and prints the real
module trace. Use `--scenario A`, `--scenario B`, or `--scenario C` to run
one example. Add `--json` for complete responses, or `--request PATH` for a
separate request matching the shared contract.

| Scenario | Input | Verified outcome |
| --- | --- | --- |
| A | Schedule AI501 for 30 students with a projector | A ranked, conflict-free timetable |
| B | R103 closes during AI501's MON_09 session | A conditional plan with simulated approval and denial |
| C | Two courses request LAB1 and lecturer L02 must cross buildings | Separate lab slots and a route within the time gap |

The [example requests](data/integration_scenarios.json) use the shared synthetic
dataset. See the [integration guide](docs/INTEGRATION.md) for data handoffs,
request variations, and checks.

---

# Group 4 – Intelligent Academic Scheduler

## Overview

Group 4 implements the `schedule_class` task for Agent A. The shared controller dispatches scheduling requests to `modules.group04_scheduler.run`.

The request and response examples are reproducible using the offline fixture in `data/group04_demo.json`.

## CSP Formulation

- Each variable is a required session identified by `(course_id, session_number)`. Session numbering starts at 1, and each course defaults to one weekly session.
- The domain is a set of eligible `(room_id, slot_id)` pairs. Domain construction checks capacity, equipment, availability, fixed values, and room exclusions supplied by academic rules.
- Two sessions in the same slot may share neither a room nor a lecturer. Basic backtracking uses input order and tests for these conflicts as it tries values. MRV chooses the unassigned session with the smallest remaining domain.
- Forward checking removes conflicting choices from other sessions and abandons a branch as soon as a domain is empty. Each branch holds its own domains, so backtracking restores the parent's choices.
- The independent timetable validator checks session coverage, duplicates, eligibility, and room and lecturer conflicts directly from the submitted assignments.

## Request and Integration

Set `task` to `schedule_class` and include `courses`, `rooms`, `slots`, and `fixed_assignments` in `payload`. Use an empty fixed-assignment list when there are no fixed values.

Slots can be IDs or objects with a `slot_id`. A fixed record can specify a room, a slot, or both. Specify `session_number` for any fixed session of a multi-session course.

The payload accepts Group 6 course and room records and optional lecturer records. Rooms and lecturers can specify `available_slots`.

Group 7 can pass proven room exclusions as `ineligible_room_pairs` records with `course_id` and `room_id`. The integrated controller uses Group 6 facts and Group 7 eligibility checks to build the Group 4 problem.

Groups 3 and 10 can consume `result.assignments`, whose rows carry `course_id`, `session_number`, `room_id`, and `slot_id`.

The response uses `no_solution` for valid requests with no feasible timetable and `invalid_input` for malformed scheduling data.

## Demonstration and Results

Run from the repository root:

```bash
python group04_demo.py
python -m unittest discover -s tests -p test_group04.py -v
```

The demonstration loads the same sample request into both algorithms, validates the results, and prints their assignments and metrics.

In the sample, AI503 is fixed to R101 at MON_09 and AI502 needs the computer lab for two sessions. AI501 shares AI502's lecturer and is assigned R101 at MON_11.

| Solver | Valid sessions | Values attempted | Backtracks | Values pruned | Example runtime |
|---|---:|---:|---:|---:|---:|
| Basic backtracking | 4 | 15 | 4 | 0 | 0.116 ms |
| MRV and forward checking | 4 | 6 | 2 | 5 | 0.065 ms |

A value attempt is one candidate considered by search. Backtracks count candidate branches abandoned after propagation or deeper search.

The enhanced solver tried 60% fewer values on this fixture. Runtime is a single illustrative measurement and varies by machine and run.

The eight Group 4 tests cover all five assignment cases plus domain restoration, eligibility and availability, and malformed fixed-session input.

## Sample Academic Week

The fictional computing department in `data/group04_academic_week.json` has 13 course and lab entries, 20 sessions, eight lecturers, six rooms, and ten slots from Saturday through Wednesday.

Slot IDs include the day and start time, so `MON_1030` means Monday at 10:30 a.m.

Run:

```bash
python group04_demo.py data/group04_academic_week.json
```

| Example | What the scheduler checks |
|---|---|
| Introduction to Computer Science | Its 61 students fit only in the 72-seat Main Lecture Hall. Its first session is fixed to Saturday at 9 a.m. |
| AI Techniques and its lab | They share a lecturer and must run at different times. The lab needs computers with Python, and a department rule excludes the Main Lecture Hall from the lecture's room choices. |
| Machine Learning (AI510) | Two lectures for 40 students and one hands-on lab for 28 students using Python and scikit-learn. |
| Deep Learning (AI520) | Two lectures for 32 students and one hands-on lab for 22 students using Python, PyTorch, and GPUs. Machine Learning and Deep Learning share an AI curriculum, so their lectures and labs cannot overlap. |
| Database Systems Lab and Computer Networks Lab | The database lab needs PostgreSQL. The networking lab needs networking kits. Each must use a room with the appropriate equipment at an available time. |
| Capstone Proposal Seminar | It is fixed to Wednesday at 10:30 a.m. and needs a room with video conferencing. |

Both solvers produced valid schedules for all 20 sessions. Basic backtracking considered 50 candidate values, while MRV with forward checking considered 20.

The two valid timetables can assign a session to different rooms or times when multiple choices satisfy the constraints.

## Real University Benchmark

`data/group04_udine_comp01.json` uses historical University of Udine records from ITC-2007 instance `comp01` (`Fis0506-1`).

It contains:

- 24 courses
- 118 lecture sessions
- 20 lecturers
- 6 rooms
- 30 periods

The published IDs are anonymized. For example, `c0001` has 130 students and six sessions, so it needs the 200-seat room `rB`.

`D1_P1` means day 1, period 1.

Run:

```bash
python group04_demo.py data/group04_udine_comp01.json --algorithm mrv_forward_checking
```

The solver produced a validated schedule for all 118 sessions.

The JSON maps published unavailability to course `available_slots`, curriculum membership to `curriculum_ids`, and the extended instance's room exclusions to `ineligible_room_pairs`.

Courses that share a curriculum cannot run simultaneously.

Six courses were omitted to produce a runnable example under Group 4's strict room-capacity rule. The benchmark treats capacity as a soft objective. This adaptation uses Group 4 feasibility checks and omits benchmark scoring fields.

Adapted from the [University of Udine IOLab benchmark repository](https://github.com/iolab-uniud/cb-ctt), © 2026 Sara Ceschia, Francesca Da Ros, Luca Di Gaspero, and Andrea Schaerf, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

See the [original competition description](https://www.eeeecs.qub.ac.uk/itc2007/curriculmcourse/course_curriculm_index.htm).

---

# Group 6 – Knowledge Representation

## Overview

Group 6's symbolic knowledge module is implemented independently in `modules/group06_knowledge.py`.

It uses `data/knowledge_facts.json` and exposes the shared `run(input_data: dict) -> dict` interface.

## Demonstration

For a working demonstration, run:

```bash
python -m reports.group06_demo
```

Run its tests with:

```bash
python -m pytest -q tests/test_group06.py
```

The schema, query syntax, integration contract, limitations, and contribution record are documented in:

`reports/group06_technical_report.md`

## Dataset and Knowledge Base

The knowledge base derives facts from the canonical shared JSON files at runtime.
The optional command `python data/generate_synthetic.py` exports a standalone
`data/knowledge_facts.json` snapshot. Running the generator preserves the shared
room, course, lecturer, slot, observation, rule and graph files.

## Example Payload

```json
{
  "request_id": "G6-1",
  "task": "query_knowledge",
  "payload": {
    "facts": [],
    "query": {
      "predicate": "teaches",
      "arguments": ["?lecturer", "AI501"]
    }
  },
  "context": {
    "dataset_version": "1.0",
    "simulation": true
  }
}
```

---

## Group 5: Automated Academic Contingency Planner

The planner responds to a disrupted class by simulating approved recovery actions.
It uses breadth-first search (BFS) for deterministic actions and AND–OR search when
an approved action has several possible outcomes. Both algorithms are implemented
in `modules/group05_planner.py` and use only the Python standard library.

### Run the demo and tests

```sh
python -m pip install -r requirements.txt
python -m reports.group05_demo
python -m reports.group05_demo --json
python -m pytest -v tests/test_group05.py
```

The example uses the current Group 7 inference engine and synthetic room and course
records. Group 4 candidate rows and the Group 10 preference order are stored in the
offline fixture `data/group05_room_closure.json`. The demo replays both possible
reservation outcomes and checks each transition and final state. A separate
cross-branch check passed real Group 4 scheduler rows to Group 5 in the same
scenario. The integrated `room_closed` workflow calls the real G4, G7, G8, G9, G10
and G5 modules and replays both reservation outcomes.

### Request format

Call `modules.group05_planner.run(request)` using the shared request wrapper with
`task: "plan_contingency"`. The demo's `build_demo_request()` provides a complete
example with populated rule replies.

| Payload key | Format |
| --- | --- |
| `initial_state`, `goal` | Objects of flat facts with string, integer or Boolean values. The goal is a nonempty conjunction of required facts. |
| `actions` | List of objects with unique `id`, `preconditions`, `effects` and a nonempty list of canonical Group 7 `rule_queries`. For an action that reserves or moves to a scheduled option, provide its `option_id`. |
| `possible_outcomes` | Object keyed by action ID. Each entry has two or more named outcome objects whose effects override the common effects. Use `{}` for a deterministic problem. |
| `feasible_options` | Optional object keyed by local option ID. Each value is a Group 4 assignment row with course, room and slot IDs. Session number defaults to 1 when omitted. |
| `ranked_option_ids` | Optional list of known option IDs in decreasing preference order. The integration caller maps the Group 10 ranking into these IDs. |
| `rule_checks` | Object keyed by action ID. Each value is a list of shared Group 7 replies for the declared ground queries. Missing, disputed, negative or unrelated judgments disqualify the action. |

A precondition requires an exact, type-sensitive match. An effect replaces a fact
value or adds a new fact. State-dependent eligibility within the simulation belongs
in the action preconditions. The caller supplies the appropriate Group 7 checks
for each action and refreshes those checks when real-world facts change. The planner
does not contact other modules during search.

### Response and execution

- BFS returns `result.plan` in execution order. Each step includes its
  preconditions, checked rule queries, outcome, effects and resulting state.
- AND–OR returns `result.conditional_policy` with an `initial_node` ID and a
  `nodes` object. After checking a step's preconditions, observe its outcome
  and follow that outcome's `next_node` until `goal_reached` is true.
- `goal_verified` records whether the model reaches the goal. The planner
  returns `no_solution` if no approved action sequence or bounded policy can
  guarantee it. The response also reports rejected actions and search metrics.
- BFS minimizes the number of actions. AND–OR minimizes the maximum number
  of actions across modeled branches. Ranked options break ties between actions
  at the same search priority. A ranking never authorizes an ineligible action.

The planner targets small finite problems. The conditional search stores the
reachable graph and requires every outcome to make progress under the returned
policy. A retry that could fail indefinitely is therefore insufficient.
Unexpected observations require updated facts and a new planning request.

The Group 5 suite includes all five assignment cases. The historical module log is in `reports/group05_run_log.txt`. The integrated
suite also verifies the current shared dataset and the complete closure workflow.
