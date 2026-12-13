"use strict";

const lessons = {
  0: {
    nav: "Full System", title: "Three integrated scenarios", code: "UIAP-DSS",
    intro: "Follow a request from the controller through the modules to the final result.",
    flow: [["A · Room scheduling", "Groups 6 and 7 check the inputs. Group 4 builds the schedule. Groups 3 and 10 help choose the best valid assignment."],
           ["B · Room closure", "Groups 8 and 9 estimate availability. The scheduler and ranking module supply options for Group 5 to build a recovery plan."],
           ["C · Lab conflict and travel", "The two classes use the lab at different times. Group 2 finds a walking route for the instructor."]],
    note: "The integrated scenarios run the actual project modules. You can also try each module on its own.",
    cases: [["allocation", "A · Assign a room for AI501"], ["closure", "B · Room closure with two booking outcomes"],
            ["no-fallback", "B · Room closure without a backup"], ["conflict", "C · Lab conflict and instructor travel"]],
  },
  1: {
    nav: "Controller", title: "Agent controller", code: "schedule_class",
    intro: "See how the controller receives a request and forwards it to the right module.",
    flow: [["Input", "Task type, required details, and context including the data version."],
           ["Process", "The controller validates the request and forwards a valid scheduling request to Group 4."],
           ["Output", "The scheduler returns a result. The controller rejects incomplete requests before calling it."]],
    note: "A complete scheduling request goes to Group 4. The multi-step example shows how the controller coordinates several groups using shared data.",
    cases: [["valid", "Complete scheduling request"], ["invalid", "Request missing its context"], ["workflow", "Multi-step scheduling through Group 1"], ["planner", "Call Group 5 through Group 1"]],
  },
  2: {
    nav: "Route Search", title: "Campus route search", code: "BFS · UCS · A*",
    intro: "Try three algorithms on the same campus map and compare their routes and costs.",
    flow: [["Input", "Locations, path costs, start and destination, and blocked paths."],
           ["Process", "BFS minimizes the number of connections. UCS compares the cost so far. A* also estimates the remaining cost."],
           ["Output", "The route, cost, and number of states examined. A blocked route returns no_solution."]],
    note: "The lab runs all three Group 2 search functions on the project’s campus map.",
    cases: [["compare", "Compare three routes from Gate to B3"], ["blocked", "All paths out of Gate are blocked"]],
  },
  3: {
    nav: "Assignment Optimization", title: "Optimize room assignments", code: "Hill Climbing · SA",
    intro: "Compare the original room assignment with the one selected after optimization.",
    flow: [["Input", "An existing schedule, preferred buildings, and a random seed for repeatable runs."],
           ["Process", "Hill climbing accepts improvements. Simulated annealing can accept a worse move while exploring for a better overall result."],
           ["Output", "The proposed assignment, costs before and after, and metrics for both methods in the JSON response."]],
    note: "Group 3 can change the rooms while keeping session times fixed. New assignments still have to meet all hard constraints.",
    cases: [["improve", "Two sessions in different buildings"], ["ready", "Two sessions in the same building"]],
  },
  4: {
    nav: "Class Scheduling", title: "Build a class schedule", code: "CSP · MRV",
    intro: "Build a schedule from courses, instructors, and rooms, or see how the scheduler detects a booking conflict.",
    flow: [["Input", "Courses, session counts, instructors, time slots, room capacity and equipment, and fixed bookings."],
           ["Process", "The basic search tries options in order. MRV starts with the session that has the fewest options and rules out conflicting choices early."],
           ["Output", "A room and time for each session, or no_solution when the constraints cannot all be met."]],
    note: "Compare the number of attempted assignments to see how much work each search method does.",
    cases: [["enhanced", "Schedule with MRV"], ["basic", "Schedule with basic search"], ["conflict", "Two classes fixed to the same room and time"]],
  },
  5: {
    nav: "Recovery Planning", title: "Class recovery plan", code: "BFS · AND–OR",
    intro: "The room for AI501 is closed. Run the scenario to see how the class can continue, step by step.",
    flow: [["Input", "Initial class state, goal, actions, preconditions, and possible outcomes."],
           ["Process", "Group 4 checks room options, Group 7 checks the rules, and Group 10 ranks eligible choices. The planner searches for a way to reach the goal."],
           ["Output", "An action sequence or a plan that branches on the booking outcome. A guaranteed plan must cover every possible outcome."]],
    note: "BFS finds a short plan when the booking is guaranteed. AND–OR considers both outcomes when the booking is uncertain. This lesson ranks rooms by spare seat ratio. The full system also considers an availability forecast.",
    cases: [["uncertain", "Booking might be rejected"], ["certain", "Booking is guaranteed"], ["no-backup", "Uncertain booking with no backup room"]],
  },
  6: {
    nav: "Knowledge Base", title: "Query the knowledge base", code: "query_knowledge",
    intro: "Use the records to find who teaches a course or what equipment a room has.",
    flow: [["Input", "A named predicate with known arguments or variables, such as teaches(?lecturer, AI501)."],
           ["Process", "Match the predicate and its arguments against existing facts. Reject entries that contradict registered data."],
           ["Output", "Matching facts and the value of each variable, such as an instructor ID or equipment name."]],
    note: "This exercise queries existing facts. Open Group 7 to derive conclusions from rules.",
    cases: [["lecturer", "Who teaches AI501?"], ["equipment", "What equipment is in R101?"], ["contradiction", "Capacity conflicts with the record for R101"]],
  },
  7: {
    nav: "Rule Inference", title: "Reason from university rules", code: "Forward · Backward",
    intro: "Is this room suitable for the class? See which facts and rules support the answer.",
    flow: [["Input", "Facts such as room capacity and class size, a rule set, and a specific query."],
           ["Process", "Forward chaining derives conclusions from the facts. Backward chaining starts with the query and looks for supporting evidence."],
           ["Output", "True, false, or unknown, along with the recorded proof steps."]],
    note: "Unknown means there is insufficient evidence to decide. False means the evidence supports the opposite conclusion.",
    cases: [["eligible", "Suitable classroom"], ["unsuitable", "Room capacity is too small"], ["unknown", "Unknown room"], ["closure", "The class needs a replacement room"]],
  },
  8: {
    nav: "Availability Estimates", title: "Estimate room availability", code: "Bayesian Network",
    intro: "Change the maintenance report and see how it affects the probability that R101 is available.",
    flow: [["Input", "A room and current evidence, such as a maintenance report or occupancy reading."],
           ["Process", "A Bayesian network calculates how the evidence changes the estimate. Weighted sampling provides a second estimate for comparison."],
           ["Output", "Availability before and after observing the evidence, with details for the exact and approximate methods."]],
    note: "This estimate uses current evidence. Open Group 9 for a forecast of the next time slot.",
    cases: [["fault", "Maintenance issue reported"], ["clear", "No maintenance issue reported"], ["no-evidence", "No maintenance evidence"]],
  },
  9: {
    nav: "Time Forecasting", title: "Forecast room availability", code: "Hidden Markov Model",
    intro: "Compare sequences of reports and see how the estimated current state differs from the next-slot forecast.",
    flow: [["Input", "A chronological report history, an initial state, and probabilities for changes between states."],
           ["Process", "The hidden Markov model updates room-state probabilities with each report, then predicts one time slot ahead."],
           ["Output", "Two probability distributions, now and next slot, over available, occupied, and unavailable."]],
    note: "Reports can be incomplete. The model estimates the room’s actual state using probabilities.",
    cases: [["mixed", "Mixed availability, occupancy, and fault reports"], ["faults", "Three fault reports in a row"], ["prior", "Forecast without observation history"], ["evaluation", "Compare with a fixed baseline"]],
  },
  10: {
    nav: "Option Ranking", title: "Score and rank options", code: "rank_options",
    intro: "See how uncertain availability can lower the ranking of a room that starts with a higher score.",
    flow: [["Input", "Options, criteria weights, hard constraints, and availability probabilities when needed."],
           ["Process", "Remove any option that fails a hard constraint. Score the remaining options using their weights and availability probabilities, when provided."],
           ["Output", "A ranked list, the top recommendation, and reasons for rejecting options."]],
    note: "A room must meet requirements such as minimum capacity before its score can affect the ranking.",
    cases: [["probability", "Rank using availability probabilities"], ["certain", "Rank using base scores"]],
  },
};

const numberFormat = new Intl.NumberFormat("en-US", {maximumFractionDigits: 3});
const percent = new Intl.NumberFormat("en-US", {style: "percent", maximumFractionDigits: 1});
const translate = {
  success: "Success", no_solution: "No solution", invalid_input: "Invalid input", error: "Error",
  "true": "True", "false": "False", unknown: "Unknown", both: "Both methods",
};
const titles = {
  check_room: "Confirm room R103 is closed",
  reserve_alternative: "Request a booking for R101",
  reserve_backup: "Book backup room R102",
  move_class_r101: "Move the class to R101",
  move_class_r102: "Move the class to R102",
};
const outcomes = {
  approved: "Booking approved",
  denied: "Booking rejected",
  completed: "Apply this action",
};
const byId = (id) => document.getElementById(id);
const asText = (value) => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") return numberFormat.format(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return translate[value] ?? value;
};

function make(tag, text = "", className = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== "") el.textContent = text;
  return el;
}

function button(text, className, onClick) {
  const el = make("button", text, className);
  el.type = "button";
  el.addEventListener("click", onClick);
  return el;
}

function option(id, label) {
  const el = make("option", label);
  el.value = id;
  return el;
}

const state = {module: 5, request: null, plan: null, history: [], raw: {}, dialogStage: null, demo: null};
const contractStages = [
  {key: "inputs", label: "Inputs and Sources"},
  {key: "process", label: "Process"},
  {key: "outputs", label: "Outputs and Destinations"},
];

function showLesson(number) {
  if (!lessons[number]) return;
  const dialog = byId("module-dialog");
  if (dialog.open) dialog.close();
  state.module = number;
  const lesson = lessons[number];
  byId("module-number").textContent = number === 0 ? "Integrated Workflow" : "Group " + numberFormat.format(number);
  byId("module-title").textContent = lesson.title;
  byId("module-intro").textContent = lesson.intro;
  byId("module-code").textContent = lesson.code;
  byId("module-select").value = number;
  for (const nav of byId("module-nav").children) {
    nav.setAttribute("aria-current", String(Number(nav.dataset.module) === number));
  }
  byId("module-flow").replaceChildren(...lesson.flow.map(([label, explanation], index) => {
    const item = make("li");
    const dot = make("span", numberFormat.format(index + 1), "flow-index");
    dot.setAttribute("aria-hidden", "true");
    item.append(dot, make("h3", label), make("p", explanation));
    return item;
  }));
  byId("module-details").textContent = lesson.note;
  renderContract(number);
  byId("case-select").replaceChildren(...lesson.cases.map(([id, label]) => option(id, label)));
  history.replaceState(null, "", "#group-" + number);
  loadDemo();
}

function groupLabel(number) {
  return "Group " + numberFormat.format(number) + " · " + lessons[number].nav;
}

function renderContract(number) {
  const contract = moduleContracts[number];
  byId("module-contract").hidden = !contract;
  byId("explain").hidden = Boolean(contract);
  byId("workspace-grid").classList.toggle("module-only", Boolean(contract));
  const row = byId("module-contract-cards");
  row.replaceChildren();
  if (!contract) return;
  for (const [index, {key, label}] of contractStages.entries()) {
    const card = button("", "contract-card", () => showContractDialog(key));
    const title = make("span", numberFormat.format(index + 1) + ". " + label, "contract-card-title");
    title.id = "contract-" + key + "-title";
    card.setAttribute("aria-labelledby", title.id);
    card.setAttribute("aria-haspopup", "dialog");
    card.append(title);
    const preview = make("span", "", "contract-preview");
    if (key === "inputs") {
      for (const [description, source] of contract.inputs) {
        const text = typeof source === "number" ? "Group " + numberFormat.format(source) + ": " + description : description;
        preview.append(make("span", text));
      }
    } else {
      for (const item of contract[key]) {
        preview.append(make("span", key === "process" ? item : item[0]));
      }
    }
    card.append(preview, make("span", "View details ↗", "contract-more"));
    row.append(card);
    if (index < contractStages.length - 1) {
      const arrow = make("span", "", "contract-arrow");
      arrow.setAttribute("aria-hidden", "true");
      row.append(arrow);
    }
  }
}

function contractHandoffs(items, isInput) {
  const list = make("dl", "", "contract-handoffs");
  for (const [description, source, context] of items) {
    const term = make("dt", description);
    const details = make("dd", isInput ? "Source: " : "Destination or condition: ");
    if (typeof source === "number") {
      const link = make("a", groupLabel(source));
      link.href = "#group-" + source;
      details.append(link);
    } else {
      details.append(source);
    }
    if (context) details.append(make("span", context, "contract-context"));
    const pair = make("div", "", "contract-handoff");
    pair.append(term, details);
    list.append(pair);
  }
  return list;
}

function renderContractDialog() {
  const section = state.dialogStage;
  const lesson = lessons[state.module];
  const contract = moduleContracts[state.module];
  if (!section || !contract) return;
  byId("module-dialog-group").textContent = groupLabel(state.module);
  byId("module-dialog-title").textContent = contractStages.find((stage) => stage.key === section).label;
  const body = byId("module-dialog-content");
  body.replaceChildren();
  if (section === "process") {
    const steps = make("ol", "", "contract-steps");
    steps.append(...contract.process.map((step) => make("li", step)));
    body.append(steps, make("p", lesson.note, "method-note"));
    if (state.demo?.note) {
      body.append(make("h3", "What happened in the current example?"),
        make("p", state.demo.note, "result-note"));
    }
    return;
  }

  const isInput = section === "inputs";
  body.append(contractHandoffs(contract[section], isInput));
  const data = state.demo?.[isInput ? "request" : "response"];
  if (data === undefined) {
    body.append(make("p", "Run the example to see its actual data here.", "method-note"));
    return;
  }
  const raw = make("details", "", "contract-example");
  const label = isInput ? "View actual example input" : "View actual example output";
  const preview = make("pre", JSON.stringify(data, null, 2));
  preview.dir = "ltr";
  preview.tabIndex = 0;
  raw.append(make("summary", label), preview);
  body.append(raw);
}

function showContractDialog(section) {
  state.dialogStage = section;
  renderContractDialog();
  byId("module-dialog").showModal();
}

function status(text, className = "") {
  const el = byId("run-status");
  el.textContent = text;
  el.className = "status " + className;
}

async function loadDemo() {
  state.request?.abort();
  const request = new AbortController();
  state.request = request;
  const group = state.module;
  const scenario = byId("case-select").value;
  const output = byId("result");
  state.demo = null;
  status("Running");
  output.replaceChildren(make("p", "Running the example…", "result-note"));
  byId("raw-panel").hidden = true;
  byId("run-button").disabled = true;
  try {
    const response = await fetch("/api/demo/" + group + "/" + scenario, {signal: request.signal});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The example could not run.");
    if (request !== state.request) return;
    state.demo = data;
    status(asText(data.status), data.status);
    if (group === 5) {
      state.plan = data;
      state.history = [];
      renderPlanner();
    } else {
      renderGeneric(data);
    }
    showRaw(data);
    if (byId("module-dialog").open) renderContractDialog();
  } catch (error) {
    if (error.name === "AbortError" || request !== state.request) return;
    status("Error", "error");
    output.replaceChildren(make("p", error.message, "result-note error"));
  } finally {
    if (request === state.request) byId("run-button").disabled = false;
  }
}

function renderGeneric(data) {
  const output = byId("result");
  output.replaceChildren(make("p", data.note, "result-note"));
  const strip = make("div", "", "metric-strip");
  for (const [label, value] of data.cards) {
    const metric = make("div", "", "metric");
    metric.append(make("span", label), make("bdi", asText(value)));
    strip.append(metric);
  }
  output.append(strip);
  if (data.rows.length) {
    output.append(makeTable(data.columns, data.rows, [8, 9, 10].includes(state.module)));
  }
  if (data.comparison?.rows.length) {
    output.append(makeTable(data.comparison.columns, data.comparison.rows));
  }
  if (data.trace?.rows.length) {
    output.append(make("h3", "Execution Trace", "trace-title"), makeTable(data.trace.columns, data.trace.rows));
  }
}

function makeTable(columns, rows, probability = false) {
  const box = make("div", "", "table-wrap");
  const table = make("table", "", probability ? "prob-table" : "");
  const head = make("thead");
  const header = make("tr");
  for (const name of columns) {
    const th = make("th", name);
    th.scope = "col";
    header.append(th);
  }
  head.append(header);
  const body = make("tbody");
  for (const row of rows) {
    const tr = make("tr");
    for (const value of row) {
      const td = make("td");
      const text = asText(value);
      td.append(make(/^[a-z0-9?]/i.test(String(text)) ? "bdi" : "span", text));
      tr.append(td);
    }
    body.append(tr);
  }
  table.append(head, body);
  box.append(table);
  return box;
}

function plannerPosition(data) {
  const history = state.history;
  const result = data.result;
  if (result.conditional_policy) {
    const policy = result.conditional_policy;
    const node = policy.nodes[history.at(-1)?.next || policy.initial_node];
    return {current: node.state, action: node.action_id, choices: node.outcomes,
            ready: node.goal_reached};
  }
  const plan = result.plan ?? [];
  const current = history.at(-1)?.stateAfter ?? data.initial;
  const step = plan[history.length];
  return {current, action: step?.action_id, choices: step ? {[step.outcome]: {stateAfter: step.state_after}} : {},
          ready: current.class_can_proceed};
}

function renderPlanner(focus = false) {
  const data = state.plan;
  const output = byId("result");
  const step = plannerPosition(data);
  const invalid = data.status !== "success";
  const rooms = make("div", "", "room-strip");
  for (const room of data.rooms) {
    const card = make("div", "", "room");
    const current = step.current.room_id === room.room_id;
    const closed = room.status === "unavailable";
    const ranking = data.ranking.find((row) => row.room === room.room_id);
    card.classList.toggle("closed", closed);
    card.classList.toggle("chosen", current && !closed);
    card.append(make("bdi", room.room_id),
      make("span", (closed ? "Closed" : "Eligible option") + (current ? " · Current classroom" : "")),
      make("span", ranking ? "Group 10 score: " + percent.format(ranking.utility)
                          : "Capacity: " + numberFormat.format(room.capacity) + " seats", "score"));
    rooms.append(card);
  }

  const policy = make("div", "", "policy");
  const heading = make("div", "", "policy-head");
  const method = data.result.algorithm === "bfs" ? "BFS" : "AND–OR";
  const caption = invalid ? "No guaranteed plan"
    : step.ready ? "Goal reached: The class can continue"
    : titles[step.action] ?? "Next action";
  heading.append(make("h3", caption), make("bdi", method, "step-counter"));
  policy.append(heading);
  const count = state.history.length;
  const stateText = data.initial.course_id + " · Monday at 9:00 AM · "
    + numberFormat.format(count) + (count === 1 ? " action completed" : " actions completed");
  policy.append(make("p", stateText));

  if (invalid) {
    policy.append(make("p", "A rejection for R101 leaves no recovery path because R102 is closed. The planner reports no solution."));
  } else if (step.ready) {
    policy.append(make("p", "The class is now in " + step.current.room_id + " and class_can_proceed is true."));
  } else {
    const meaning = {
      check_room: ["The class is still in R103, and the closure has yet to be confirmed.", "Group 5 records that R103 is closed."],
      reserve_alternative: ["R103 is confirmed closed and the booking is still pending.",
        data.result.algorithm === "bfs" ? "The booking for R101 is recorded." : "Choose the booking outcome to see the next step."],
      reserve_backup: ["The booking for R101 was rejected. R102 is an eligible option.", "R102 is booked as the backup."],
      move_class_r101: ["The booking for R101 is confirmed.", "The class moves to R101 and can continue."],
      move_class_r102: ["The booking for R102 is confirmed.", "The class moves to R102 and can continue."],
    }[step.action];
    if (meaning) {
      const dl = make("dl");
      dl.append(make("dt", "Precondition"), make("dd", meaning[0]), make("dt", "Effect"), make("dd", meaning[1]));
      policy.append(dl);
    }
  }

  const controls = make("div", "", "controls");
  for (const [name, edge] of Object.entries(step.choices ?? {})) {
    controls.append(button(
      outcomes[name] ?? name, name === "denied" ? "secondary" : "primary",
      () => {
        state.history.push({action: step.action, name, next: edge.next_node, stateAfter: edge.stateAfter});
        renderPlanner(true);
      },
    ));
  }
  if (!invalid) {
    const back = button("Back one step", "quiet", () => {
      state.history.pop();
      renderPlanner(true);
    });
    back.disabled = !state.history.length;
    controls.append(back);
    policy.append(controls);
  }

  if (state.history.length) {
    const trace = make("ol", "", "trace");
    trace.setAttribute("aria-label", "Completed actions");
    for (const entry of state.history) {
      const extra = entry.name === "completed" ? "" : " · " + outcomes[entry.name];
      trace.append(make("li", titles[entry.action] + extra));
    }
    policy.append(trace);
  }

  const handoff = make("div", "", "handoff");
  const feasible = data.rooms.slice(1).filter((_, index) => data.feasibility[index ? "backup" : "preferred"] === "success");
  const approved = data.rooms.slice(1).filter((room) => data.rule_status["eligible_in_slot(" + room.room_id + ", AI501, MON_09)"] === "true");
  for (const [group, summary] of [
    ["Group 4", "Feasible rooms for this time: " + (feasible.map((room) => room.room_id).join(", ") || "None")],
    ["Group 7", "R103 closure confirmed. Approved alternatives: " + (approved.map((room) => room.room_id).join(", ") || "None")],
    ["Group 10", "Ranked by spare seat ratio: " + data.ranking.map(({room}) => room).join(", ")],
  ]) {
    const row = make("div", "", "handoff-row");
    row.append(make("strong", group), make("p", summary));
    handoff.append(row);
  }
  output.replaceChildren(rooms, policy, handoff);
  if (focus) controls.querySelector("button:enabled")?.focus();
}

function showRaw(data) {
  state.raw = {"Request": data.request, "Response": data.response};
  if (data.handoff) state.raw["Outputs from Groups 4, 7, and 10"] = data.handoff;
  const tabs = byId("raw-switch");
  function select(key) {
    for (const tab of tabs.children) tab.setAttribute("aria-pressed", String(tab.textContent === key));
    byId("raw-content").textContent = JSON.stringify(state.raw[key], null, 2);
  }
  tabs.replaceChildren(...Object.keys(state.raw).map((key) => button(key, "quiet", () => select(key))));
  select("Request");
  byId("raw-panel").hidden = false;
}

for (const [number, lesson] of Object.entries(lessons)) {
  const btn = button("", "nav-item", () => showLesson(Number(number)));
  btn.dataset.module = number;
  btn.append(make("span", Number(number) === 0 ? "↳" : numberFormat.format(number), "nav-num"), make("span", lesson.nav));
  byId("module-nav").append(btn);
  byId("module-select").append(option(number, Number(number) === 0 ? lesson.nav : "Group " + numberFormat.format(number) + " · " + lesson.nav));
}
byId("run-button").addEventListener("click", loadDemo);
byId("case-select").addEventListener("change", loadDemo);
byId("module-select").addEventListener("change", (event) => showLesson(Number(event.target.value)));
window.addEventListener("hashchange", () => {
  const number = location.hash.match(/^#group-(\d+)$/)?.[1];
  if (number && lessons[number] && Number(number) !== state.module) {
    showLesson(Number(number));
    window.scrollTo(0, 0);
  }
});
byId("module-dialog").addEventListener("close", () => {
  state.dialogStage = null;
});
const initialModule = location.hash.match(/^#group-(\d+)$/)?.[1];
showLesson(initialModule && lessons[initialModule] ? Number(initialModule) : 5);
