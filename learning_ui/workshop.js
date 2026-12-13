"use strict";

const byId = (id) => document.getElementById(id);
const numberFormat = new Intl.NumberFormat("en-US");
const state = {catalog: null, course: null, kind: null, request: null, result: null,
  node: null, error: "", history: []};

function make(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function button(text, className, onClick) {
  const item = make("button", text, className);
  item.type = "button";
  item.addEventListener("click", onClick);
  return item;
}

async function fetchJson(path, signal) {
  const response = await fetch(path, {signal});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The request failed.");
  return data;
}

function selectCourse(course) {
  state.course = course;
  for (const item of byId("classes").children) {
    item.setAttribute("aria-pressed", String(item.dataset.course === course.id));
  }
  reset();
}

async function loadClasses() {
  const message = byId("load-message");
  message.replaceChildren("Loading classes…");
  try {
    state.catalog = await fetchJson("/api/workshop/classes");
    byId("classes").replaceChildren(...state.catalog.classes.map((course) => {
      const item = button("", "class-option", () => selectCourse(course));
      item.dataset.course = course.id;
      item.append(make("strong", course.name),
        make("small", course.id + " · " + course.room + " · " + numberFormat.format(course.enrollment) + " students"));
      return item;
    }));
    selectCourse(state.catalog.classes[0]);
    message.hidden = true;
    byId("exercise").hidden = false;
  } catch (error) {
    message.replaceChildren("Could not load the classes. ", button("Try again", "text-button", loadClasses));
  }
}

function reset() {
  state.request?.abort();
  Object.assign(state, {kind: null, request: null, result: null, node: null, error: "", history: []});
  render();
}

async function start(kind) {
  const request = new AbortController();
  state.kind = kind;
  state.request = request;
  state.history = [kind === "projector" ? "The room projector stopped working." : "Room " + state.course.room + " was closed."];
  const params = new URLSearchParams({
    certain: byId("certain").checked ? "1" : "0",
    backup: byId("backup").checked ? "1" : "0",
  });
  render();
  try {
    const result = await fetchJson("/api/workshop/" + state.course.id + "/" + kind + "?" + params, request.signal);
    if (request !== state.request) return;
    state.result = result;
    state.node = result.policy?.start ?? null;
  } catch (error) {
    if (request !== state.request) return;
    state.error = error.message;
  } finally {
    if (request === state.request) {
      state.request = null;
      render();
      focusNext();
    }
  }
}

function currentNode() {
  return state.result?.policy?.nodes[state.node];
}

function describe(action) {
  const actions = {
    confirm_closure: ["Confirm the room closure", "Record the closure to start looking for a replacement room."],
    request_portable: ["Request a portable projector", "If the projector is available, the class can stay in this room."],
    continue_projector: ["Resume the lesson with the projector", "The portable projector is ready, and the class can stay in this room."],
    distribute_handouts: ["Distribute the prepared handouts", "The portable projector is unavailable. Hand out the printed material so the lesson can continue."],
    continue_handouts: ["Resume the lesson with handouts", "The students have the handouts and can stay in this room."],
  };
  if (action in actions) return actions[action];
  if (action.startsWith("reserve_")) {
    return ["Book room " + action.slice(8), "Confirm the booking before moving the class."];
  }
  if (action.startsWith("move_to_")) {
    return ["Move the class to " + action.slice(8), "The booking is confirmed. Check the equipment in the new classroom."];
  }
  return [action, ""];
}

function focusNext() {
  const action = byId("step-buttons").querySelector("button") || byId("next").querySelector("h3");
  action?.focus();
}

function advance(name) {
  const node = currentNode();
  if (!node || !Object.hasOwn(node.outcomes, name)) return;
  const label = describe(node.action)[0];
  const branch = name === "approved" ? " · Approved" : name === "denied" ? " · Rejected" : "";
  state.history.push(label + branch);
  state.node = node.outcomes[name];
  render();
  focusNext();
}

function resource(text, style = "") {
  return make("span", text, "resource " + style);
}

function renderRoom() {
  const {course, kind} = state;
  const facts = currentNode()?.state ?? state.result?.initial ?? {};
  const roomId = facts.room_id ?? course.room;
  const room = state.catalog.rooms[roomId];
  const closed = kind === "room" && roomId === course.room;
  const broken = kind === "projector";
  const completed = Boolean(currentNode()?.goal);

  byId("class-meta").textContent = course.name + " · " + course.day +
    " " + course.time + " · " + numberFormat.format(course.enrollment) + " students";
  const classStatus = byId("class-status");
  classStatus.textContent = completed ? "Lesson resumed" : kind ? "Lesson paused" : "Class ready";
  classStatus.classList.toggle("alert", Boolean(kind) && !completed);
  byId("room-number").textContent = roomId;
  byId("room-status").textContent = closed ? "Closed" : "Open";
  byId("room-view").classList.toggle("closed", closed);
  byId("projector-drawing").classList.toggle("broken", broken);

  const items = [resource("Capacity: " + numberFormat.format(room.capacity) + " seats")];
  if (room.equipment.includes("projector")) {
    items.push(resource("Room projector: " + (closed ? "Unavailable" : broken ? "Broken" : "Ready"),
      closed || broken ? "bad" : "good"));
  }
  if (room.equipment.includes("whiteboard")) items.push(resource("Whiteboard"));
  if (broken) {
    items.push(resource("Portable projector: " + (facts.projector_ready ? "Ready" :
      facts.portable_requested === "denied" ? "Request rejected" : "Not yet approved"),
      facts.projector_ready ? "good" : facts.portable_requested === "denied" ? "bad" : ""));
    items.push(resource("Handouts: " + (facts.handouts_distributed ? "Distributed" :
      byId("backup").checked ? "Ready" : "Unavailable"), facts.handouts_distributed ? "good" : ""));
  }
  byId("resources").replaceChildren(...items);
  const roomChange = byId("recovered-room");
  roomChange.hidden = roomId === course.room;
  roomChange.textContent = roomId === course.room ? "" : "The class moved from " + course.room + " to " + roomId + ".";
}

function renderPlan() {
  const {kind, request, result, error} = state;
  const next = byId("next");
  const buttons = byId("step-buttons");
  const method = byId("method");
  const active = Boolean(kind);
  for (const [id, value] of [["break-projector", "projector"], ["close-room", "room"]]) {
    const item = byId(id);
    item.disabled = active;
    item.setAttribute("aria-pressed", String(kind === value));
  }
  byId("certain").disabled = active;
  byId("backup").disabled = active;
  byId("reset").hidden = !active;
  byId("reset").textContent = error || result?.status === "no_solution" ? "Change settings and start over" : "Start over";
  method.hidden = !result?.algorithm;
  method.textContent = result?.algorithm === "and_or" ? "AND–OR" : result?.algorithm === "bfs" ? "BFS" : "";
  buttons.replaceChildren();

  function describeStep(title, detail, tone) {
    const heading = make("h3", title, tone);
    heading.tabIndex = -1;
    next.replaceChildren(heading, make("p", detail));
  }
  if (!active) {
    next.replaceChildren(make("p", "Choose a disruption to see the first action."));
  } else if (request) {
    next.replaceChildren(make("p", "Group 5 is building a recovery plan…"));
  } else if (error) {
    describeStep("Could not load the plan", error, "bad");
  } else if (result.status === "no_solution") {
    describeStep("No guaranteed plan",
      kind === "projector" ? "If the projector request is rejected, there are no handouts to continue the lesson."
        : "If the replacement booking is rejected, there is no eligible backup room.", "bad");
  } else {
    const node = currentNode();
    if (node.goal) {
      describeStep("The lesson has resumed", kind === "room"
        ? "The lesson continues in room " + node.state.room_id + "."
        : "The lesson continues in the same room using " + (node.state.handouts_distributed ? "handouts" : "a portable projector") + ".", "good");
      return;
    }
    const [title, detail] = describe(node.action);
    const outcomes = Object.keys(node.outcomes);
    describeStep(title, outcomes.length > 1 ? "Choose an outcome to see the next action." : detail);
    if (outcomes.length > 1) {
      buttons.append(
        button(kind === "room" ? "Booking approved" : "Projector available", "", () => advance("approved")),
        button(kind === "room" ? "Booking rejected" : "Request rejected", "secondary", () => advance("denied")));
    } else {
      buttons.append(button("Apply this action", "", () => advance(outcomes[0])));
    }
  }
}

function render() {
  renderRoom();
  renderPlan();
  byId("history").replaceChildren(...(state.history.length ? state.history :
    ["No disruption yet."]).map((event) => make("li", event)));
}

byId("break-projector").addEventListener("click", () => start("projector"));
byId("close-room").addEventListener("click", () => start("room"));
byId("reset").addEventListener("click", () => {
  const trigger = state.kind === "projector" ? "break-projector" : "close-room";
  reset();
  byId(trigger).focus();
});
loadClasses();
