"use strict";

// Sources describe actual handoffs in the integrated workflows. Standalone
// callers can supply the same fields directly.
const moduleContracts = {
  1: {
    inputs: [
      ["Task and class details", "User or learning interface"],
      ["Rooms, courses, instructors, and time slots", 6, "In integrated workflows"],
      ["Rule decisions", 7, "In room allocation and closure scenarios"],
    ],
    process: ["Validate the request and call the modules it needs.", "Use each module’s result to prepare the next step."],
    outputs: [
      ["Class schedule, walking route, or recovery plan", "User and learning interface"],
      ["Modules called and status of each call", "Execution trace"],
    ],
  },
  2: {
    inputs: [
      ["Start and destination buildings", 1, "Based on Group 4’s room assignments in Scenario C"],
      ["Campus map, distances, and blocked paths", "Map data and user request"],
    ],
    process: ["BFS compares the number of connections. UCS compares the cost so far.", "A* combines the cost so far with an estimate of the remaining distance."],
    outputs: [
      ["Suggested route, distance, and states examined", 1, "To check whether the instructor can reach the next class in time"],
      ["No route found", "When no allowed path connects the two points"],
    ],
  },
  3: {
    inputs: [
      ["Initial course, room, and time assignments", 4, "Via Group 1"],
      ["Preferences, available facilities, and constraints", 1, "Based on the request and university data"],
    ],
    process: ["Try changing rooms within the schedule.", "Use hill climbing and simulated annealing to compare options while honoring hard constraints."],
    outputs: [
      ["Proposed assignments and costs before and after optimization", 1, "To validate the schedule"],
      ["Valid assignments for comparison", 10, "Via Group 1, after Group 4 validates them"],
    ],
  },
  4: {
    inputs: [
      ["Courses, time slots, instructors, and rooms", 6, "Group 1 prepares the data in integrated workflows"],
      ["Room and course pairs that fail the rules", 7, "Via Group 1"],
      ["Fixed bookings and request constraints", "User or Group 1"],
    ],
    process: ["Check capacity, equipment, time, and room and instructor conflicts.", "Build a valid schedule or assignment from the remaining options."],
    outputs: [
      ["Feasible room and time assignments", 5, "Via Group 1 in the room closure scenario"],
      ["Valid schedule for optimization", 3, "Via Group 1. It also goes to Group 10 for ranking"],
    ],
  },
  5: {
    inputs: [
      ["Initial state, goal, actions, and possible outcomes", 1, "Or a standalone practice request"],
      ["Feasible room and time assignments", 4, "When a class needs to move"],
      ["Rule approval or rejection for actions", 7],
      ["Ranking of eligible options", 10, "Used when choosing between options"],
    ],
    process: ["Drop actions that fail the rules. Check each remaining action’s conditions against the current state.", "Use BFS when every action has one outcome and AND–OR when an action can have several outcomes."],
    outputs: [
      ["Action sequence or conditional plan", 1, "For step-by-step simulation"],
      ["No guaranteed plan found", "When no plan covers every modeled outcome"],
    ],
  },
  6: {
    inputs: [
      ["A question about a fact or entity", 1, "Or the user in a standalone exercise"],
      ["Course, instructor, room, and time records", "Shared project data"],
    ],
    process: ["Validate the query and recorded facts.", "Find matching records and the values of any query variables."],
    outputs: [
      ["Matching facts and related entities", 1, "To prepare inputs for later modules"],
      ["Starting facts for rule inference", 7, "Via Group 1 in integrated workflows"],
    ],
  },
  7: {
    inputs: [
      ["Facts such as capacity, equipment, and class size", 6, "Via Group 1 in integrated workflows"],
      ["A specific query, the rules, and current bookings", 1, "Rules can also come from shared project data"],
    ],
    process: ["Reason forward from facts or work backward from the query to find supporting evidence.", "Compare the results and report whether the two methods agree."],
    outputs: [
      ["True, false, or unknown, with proof steps", 1, "To apply the rules to possible options"],
      ["Rule decision on whether an action is allowed", 5, "Via Group 1. The rules also help limit options for the scheduler"],
    ],
  },
  8: {
    inputs: [
      ["Room and current evidence, such as a fault or occupancy", 1, "Based on the latest room observation"],
      ["Prior probabilities and Bayesian model", "Model data or request settings"],
    ],
    process: ["Calculate how the evidence changes the probability that the room is available.", "Compare exact inference and a sampling estimate in the exercise."],
    outputs: [
      ["Current availability estimate and calculation details", 1, "Shown alongside Group 9’s forecast in Scenario B"],
    ],
  },
  9: {
    inputs: [
      ["Room and ordered reports of availability, occupancy, or faults", 1, "From the room observation history"],
      ["Model of how room states change", "Time model data and request settings"],
    ],
    process: ["Use the ordered reports to estimate the current state.", "Use a hidden Markov model to predict the state for the next time slot."],
    outputs: [
      ["Probabilities that the room will be available, occupied, or unavailable", 10, "Via Group 1 in Scenario B"],
      ["Separate estimate of the current state", 1, "Included in the forecasting result"],
    ],
  },
  10: {
    inputs: [
      ["Valid assignments or proposed rooms", 4, "Group 3’s optimized assignments can also be compared"],
      ["Rule decisions and constraints such as minimum capacity", 7, "Group 1 supplies the decisions and request constraints"],
      ["Forecast availability probability", 9, "Probability source for ranking in Scenario B"],
    ],
    process: ["Remove options that fail a hard constraint.", "Score the remaining options using the supplied criteria and weights."],
    outputs: [
      ["Ranked options and reasons for rejection", 1, "For reporting or forwarding to the planner"],
      ["Preference order for eligible options", 5, "Via Group 1 in the room closure scenario"],
    ],
  },
};
