/* =====================================================================
   MOMENT OF FORCE & VARIGNON'S THEOREM SIMULATION - script.js
   ===================================================================== */

/* =====================================================================
   1. SETTINGS
   ===================================================================== */

const DEBUG = false;

// Beam dimensions
const BEAM_LENGTH = 10;              // metres
const PIXELS_PER_METRE = 80;         // 1 m = 80 px
const BEAM_LEFT_X = 50;
const BEAM_HEIGHT = 36;
const BEAM_CENTRE_Y = 240;
const BEAM_TOP_Y = BEAM_CENTRE_Y - BEAM_HEIGHT / 2;
const BEAM_BOTTOM_Y = BEAM_CENTRE_Y + BEAM_HEIGHT / 2;

// Ruler ticks
const MAJOR_TICK_LENGTH = 14;
const HALF_TICK_LENGTH = 9;
const MINOR_TICK_LENGTH = 5;
const RULER_NUMBER_SIZE = 15;

// Fulcrum
const FULCRUM_HEIGHT = 90;
const FULCRUM_HALF_WIDTH = 45;
const GROUND_HEIGHT = 14;
const PIVOT_PIN_RADIUS = 6;

// Forces
const MAX_FORCE = 1000;
const MAX_FORCES = 20;
const ARROW_MIN_LENGTH = 20;
const ARROW_MAX_LENGTH = 130;
const ARROW_HEAD_SIZE = 14;

// Tilting
const DEGREES_PER_NEWTON_METRE = 0.2;
const MAX_TILT_DEGREES = 10;
const TILT_SPEED = 0.12;
const BALANCE_TOLERANCE = 0.05;

// Colours
const CLOCKWISE_COLOUR = "#d9480f";
const ANTICLOCKWISE_COLOUR = "#0284c7";
const NO_MOMENT_COLOUR = "#64748b";
const RESULTANT_COLOUR = "#15803d";


/* =====================================================================
   2. HTML ELEMENTS
   ===================================================================== */

// Tabs & Views
const tabButtons = document.querySelectorAll(".tab-btn");
const simulationLayout = document.getElementById("simulationLayout");
const creatorsView = document.getElementById("creatorsView");

// SVG Drawing
const beamGroup = document.getElementById("beamGroup");
const beam = document.getElementById("beam");
const ticksGroup = document.getElementById("ticksGroup");
const guideLine = document.getElementById("guideLine");
const forcesGroup = document.getElementById("forcesGroup");
const resultantGroup = document.getElementById("resultantGroup");
const fulcrum = document.getElementById("fulcrum");
const ground = document.getElementById("ground");
const pivotPin = document.getElementById("pivotPin");
const fulcrumText = document.getElementById("fulcrumText");
const positionReadout = document.getElementById("positionReadout");
const stageTitle = document.getElementById("stageTitle");
const varignonLegendItem = document.getElementById("varignonLegendItem");

// Controls
const controlsHeading = document.getElementById("controlsHeading");
const controlsInstruction = document.getElementById("controlsInstruction");
const forceInput = document.getElementById("forceInput");
const directionSelect = document.getElementById("directionSelect");
const fulcrumLabel = document.getElementById("fulcrumLabel");
const fulcrumInput = document.getElementById("fulcrumInput");
const sandboxActionsRow = document.getElementById("sandboxActionsRow");
const resetButton = document.getElementById("resetButton");
const sampleVarignonBtn = document.getElementById("sampleVarignonBtn");
const messageBox = document.getElementById("messageBox");

// Challenge Panel (Tab 2)
const challengePanel = document.getElementById("challengePanel");
const challengeSelect = document.getElementById("challengeSelect");
const challengeText = document.getElementById("challengeText");
const checkButton = document.getElementById("checkButton");
const hintButton = document.getElementById("hintButton");
const clearStudentForcesBtn = document.getElementById("clearStudentForcesBtn");
const nextChallengeBtn = document.getElementById("nextChallengeBtn");
const challengeResult = document.getElementById("challengeResult");

// Varignon Panels (Tab 3)
const varignonPanel = document.getElementById("varignonPanel");
const verifyVarignonBtn = document.getElementById("verifyVarignonBtn");
const resetResultantPosBtn = document.getElementById("resetResultantPosBtn");
const varignonFeedback = document.getElementById("varignonFeedback");
const varignonResultsPanel = document.getElementById("varignonResultsPanel");
const varignonAppliedMoment = document.getElementById("varignonAppliedMoment");
const varignonResultantMag = document.getElementById("varignonResultantMag");
const varignonResultantPos = document.getElementById("varignonResultantPos");
const varignonResultantMoment = document.getElementById("varignonResultantMoment");
const varignonNetMoment = document.getElementById("varignonNetMoment");
const varignonStatus = document.getElementById("varignonStatus");

// Standard Results, Table & Formula
const standardResultsPanel = document.getElementById("standardResultsPanel");
const clockwiseTotalText = document.getElementById("clockwiseTotal");
const anticlockwiseTotalText = document.getElementById("anticlockwiseTotal");
const netMomentText = document.getElementById("netMoment");
const netForceText = document.getElementById("netForce");
const statusText = document.getElementById("statusText");
const tableBody = document.getElementById("tableBody");
const formulaMain = document.getElementById("formulaMain");
const formulaSub = document.getElementById("formulaSub");
const principleText = document.getElementById("principleText");

const PRINCIPLE_NORMAL_TEXT = principleText.textContent;
const READOUT_DEFAULT_TEXT = positionReadout.textContent;


/* =====================================================================
   3. STATE & INDEPENDENT TAB WORKSPACES
   ===================================================================== */

let currentTab = "sandbox"; // "sandbox" | "challenges" | "varignon" | "creators"

const tabStates = {
  sandbox: {
    forces: [],
    nextForceId: 1,
    fulcrumPosition: 5.0
  },
  challenges: {
    forces: [],
    nextForceId: 1,
    fulcrumPosition: 5.0,
    challengeIndex: 0
  },
  varignon: {
    forces: [
      { id: 1, magnitude: 40, direction: "down", position: 2.0, locked: false, distance: 0, moment: 0 },
      { id: 2, magnitude: 60, direction: "down", position: 7.0, locked: false, distance: 0, moment: 0 },
      { id: 3, magnitude: 50, direction: "down", position: 8.0, locked: false, distance: 0, moment: 0 }
    ],
    nextForceId: 4,
    fulcrumPosition: 5.0,
    // Starts at 2.00 m; dragging R (150 N upward) to 6.00 m (d = +1.00 m) balances the beam
    resultantPos: 2.0
  }
};

let forces = tabStates.sandbox.forces;
let nextForceId = tabStates.sandbox.nextForceId;
let fulcrumPosition = tabStates.sandbox.fulcrumPosition;

// Calculated totals for applied forces on beam
let totalClockwise = 0;
let totalAnticlockwise = 0;
let netMoment = 0;
let netForce = 0;

// Varignon resultant force metrics
let varignonSignedSum = 0;
let varignonAppliedNetMoment = 0;
let varignonBalancingDir = "up";
let varignonBalancingMoment = 0;
let varignonCombinedNetMoment = 0;

// Tilting animation
let currentAngle = 0;
let targetAngle = 0;

// Dragging
let draggedForceId = null;
let draggingResultant = false;


/* =====================================================================
   4. CHALLENGES DATA
   ===================================================================== */

const challenges = [
  {
    text: "Fulcrum at 5.0 m. 8 forces are already acting: 30 N down at 0.5 m, 45 N up at 1.5 m, 25 N down at 2.5 m, 50 N up at 3.5 m, 20 N down at 6.5 m, 40 N up at 7.5 m, 35 N down at 8.5 m, and 55 N up at 9.5 m. Add force(s) to balance the beam.",
    fulcrum: 5,
    givenForces: [
      { magnitude: 30, direction: "down", position: 0.5 },
      { magnitude: 45, direction: "up", position: 1.5 },
      { magnitude: 25, direction: "down", position: 2.5 },
      { magnitude: 50, direction: "up", position: 3.5 },
      { magnitude: 20, direction: "down", position: 6.5 },
      { magnitude: 40, direction: "up", position: 7.5 },
      { magnitude: 35, direction: "down", position: 8.5 },
      { magnitude: 55, direction: "up", position: 9.5 }
    ]
  },
  {
    text: "Fulcrum at 3.5 m. 9 given forces: 60 N down at 0.5 m, 40 N up at 1.2 m, 25 N down at 2.0 m, 50 N up at 2.8 m, 35 N down at 4.5 m, 70 N up at 5.5 m, 45 N down at 7.0 m, 80 N up at 8.2 m, and 55 N down at 9.5 m. Balance the beam.",
    fulcrum: 3.5,
    givenForces: [
      { magnitude: 60, direction: "down", position: 0.5 },
      { magnitude: 40, direction: "up", position: 1.2 },
      { magnitude: 25, direction: "down", position: 2.0 },
      { magnitude: 50, direction: "up", position: 2.8 },
      { magnitude: 35, direction: "down", position: 4.5 },
      { magnitude: 70, direction: "up", position: 5.5 },
      { magnitude: 45, direction: "down", position: 7.0 },
      { magnitude: 80, direction: "up", position: 8.2 },
      { magnitude: 55, direction: "down", position: 9.5 }
    ]
  },
  {
    text: "Fulcrum at 6.5 m. 10 given forces: 35 N up at 0.5 m, 50 N down at 1.5 m, 45 N up at 2.5 m, 30 N down at 3.5 m, 65 N up at 4.5 m, 40 N down at 5.5 m, 55 N up at 7.5 m, 75 N down at 8.2 m, 60 N up at 9.0 m, and 45 N down at 9.8 m. Balance the beam.",
    fulcrum: 6.5,
    givenForces: [
      { magnitude: 35, direction: "up", position: 0.5 },
      { magnitude: 50, direction: "down", position: 1.5 },
      { magnitude: 45, direction: "up", position: 2.5 },
      { magnitude: 30, direction: "down", position: 3.5 },
      { magnitude: 65, direction: "up", position: 4.5 },
      { magnitude: 40, direction: "down", position: 5.5 },
      { magnitude: 55, direction: "up", position: 7.5 },
      { magnitude: 75, direction: "down", position: 8.2 },
      { magnitude: 60, direction: "up", position: 9.0 },
      { magnitude: 45, direction: "down", position: 9.8 }
    ]
  },
  {
    text: "Fulcrum at 4.0 m. 11 given forces: 80 N down at 0.5 m, 60 N up at 1.0 m, 45 N down at 1.8 m, 70 N up at 2.5 m, 30 N down at 3.2 m, 55 N up at 4.8 m, 90 N down at 5.6 m, 65 N up at 6.4 m, 50 N down at 7.2 m, 85 N up at 8.4 m, and 75 N down at 9.6 m. Balance the beam.",
    fulcrum: 4,
    givenForces: [
      { magnitude: 80, direction: "down", position: 0.5 },
      { magnitude: 60, direction: "up", position: 1.0 },
      { magnitude: 45, direction: "down", position: 1.8 },
      { magnitude: 70, direction: "up", position: 2.5 },
      { magnitude: 30, direction: "down", position: 3.2 },
      { magnitude: 55, direction: "up", position: 4.8 },
      { magnitude: 90, direction: "down", position: 5.6 },
      { magnitude: 65, direction: "up", position: 6.4 },
      { magnitude: 50, direction: "down", position: 7.2 },
      { magnitude: 85, direction: "up", position: 8.4 },
      { magnitude: 75, direction: "down", position: 9.6 }
    ]
  },
  {
    text: "Fulcrum at 5.5 m. 12 given forces: 40 N up at 0.4 m, 55 N down at 1.2 m, 70 N up at 2.0 m, 35 N down at 2.8 m, 60 N up at 3.6 m, 45 N down at 4.5 m, 80 N up at 6.2 m, 65 N down at 7.0 m, 50 N up at 7.8 m, 90 N down at 8.5 m, 75 N up at 9.1 m, and 40 N down at 9.7 m. Balance the beam.",
    fulcrum: 5.5,
    givenForces: [
      { magnitude: 40, direction: "up", position: 0.4 },
      { magnitude: 55, direction: "down", position: 1.2 },
      { magnitude: 70, direction: "up", position: 2.0 },
      { magnitude: 35, direction: "down", position: 2.8 },
      { magnitude: 60, direction: "up", position: 3.6 },
      { magnitude: 45, direction: "down", position: 4.5 },
      { magnitude: 80, direction: "up", position: 6.2 },
      { magnitude: 65, direction: "down", position: 7.0 },
      { magnitude: 50, direction: "up", position: 7.8 },
      { magnitude: 90, direction: "down", position: 8.5 },
      { magnitude: 75, direction: "up", position: 9.1 },
      { magnitude: 40, direction: "down", position: 9.7 }
    ]
  },
  {
    text: "Fulcrum at 2.5 m. 8 given forces: 120 N down at 0.5 m, 95 N up at 1.2 m, 65 N down at 1.9 m, 85 N up at 3.5 m, 110 N down at 5.0 m, 140 N up at 6.5 m, 75 N down at 8.0 m, and 150 N up at 9.5 m. Balance the beam.",
    fulcrum: 2.5,
    givenForces: [
      { magnitude: 120, direction: "down", position: 0.5 },
      { magnitude: 95, direction: "up", position: 1.2 },
      { magnitude: 65, direction: "down", position: 1.9 },
      { magnitude: 85, direction: "up", position: 3.5 },
      { magnitude: 110, direction: "down", position: 5.0 },
      { magnitude: 140, direction: "up", position: 6.5 },
      { magnitude: 75, direction: "down", position: 8.0 },
      { magnitude: 150, direction: "up", position: 9.5 }
    ]
  },
  {
    text: "Fulcrum at 7.5 m. 9 given forces: 75 N up at 0.5 m, 90 N down at 1.5 m, 60 N up at 2.5 m, 105 N down at 3.5 m, 80 N up at 4.5 m, 95 N down at 5.5 m, 110 N up at 6.5 m, 130 N down at 8.5 m, and 160 N up at 9.5 m. Balance the beam.",
    fulcrum: 7.5,
    givenForces: [
      { magnitude: 75, direction: "up", position: 0.5 },
      { magnitude: 90, direction: "down", position: 1.5 },
      { magnitude: 60, direction: "up", position: 2.5 },
      { magnitude: 105, direction: "down", position: 3.5 },
      { magnitude: 80, direction: "up", position: 4.5 },
      { magnitude: 95, direction: "down", position: 5.5 },
      { magnitude: 110, direction: "up", position: 6.5 },
      { magnitude: 130, direction: "down", position: 8.5 },
      { magnitude: 160, direction: "up", position: 9.5 }
    ]
  },
  {
    text: "Fulcrum at 5.0 m. 10 given forces: 22.5 N down at 0.8 m, 37.5 N up at 1.6 m, 45 N down at 2.4 m, 18.5 N up at 3.2 m, 32 N down at 4.0 m, 27.5 N up at 6.0 m, 42 N down at 6.8 m, 52.5 N up at 7.6 m, 29 N down at 8.4 m, and 47.5 N up at 9.2 m. Balance the beam.",
    fulcrum: 5,
    givenForces: [
      { magnitude: 22.5, direction: "down", position: 0.8 },
      { magnitude: 37.5, direction: "up", position: 1.6 },
      { magnitude: 45, direction: "down", position: 2.4 },
      { magnitude: 18.5, direction: "up", position: 3.2 },
      { magnitude: 32, direction: "down", position: 4.0 },
      { magnitude: 27.5, direction: "up", position: 6.0 },
      { magnitude: 42, direction: "down", position: 6.8 },
      { magnitude: 52.5, direction: "up", position: 7.6 },
      { magnitude: 29, direction: "down", position: 8.4 },
      { magnitude: 47.5, direction: "up", position: 9.2 }
    ]
  },
  {
    text: "Fulcrum at 4.5 m. 12 given forces: 50 N down at 0.5 m, 65 N up at 1.1 m, 35 N down at 1.7 m, 80 N up at 2.3 m, 45 N down at 2.9 m, 55 N up at 3.7 m, 70 N down at 5.3 m, 40 N up at 6.1 m, 85 N down at 6.9 m, 60 N up at 7.7 m, 95 N down at 8.5 m, and 75 N up at 9.3 m. Balance the beam.",
    fulcrum: 4.5,
    givenForces: [
      { magnitude: 50, direction: "down", position: 0.5 },
      { magnitude: 65, direction: "up", position: 1.1 },
      { magnitude: 35, direction: "down", position: 1.7 },
      { magnitude: 80, direction: "up", position: 2.3 },
      { magnitude: 45, direction: "down", position: 2.9 },
      { magnitude: 55, direction: "up", position: 3.7 },
      { magnitude: 70, direction: "down", position: 5.3 },
      { magnitude: 40, direction: "up", position: 6.1 },
      { magnitude: 85, direction: "down", position: 6.9 },
      { magnitude: 60, direction: "up", position: 7.7 },
      { magnitude: 95, direction: "down", position: 8.5 },
      { magnitude: 75, direction: "up", position: 9.3 }
    ]
  },
  {
    text: "Fulcrum at 6.0 m. 13 given forces: 30 N down at 0.5 m, 45 N up at 1.2 m, 60 N down at 1.9 m, 25 N up at 2.6 m, 50 N down at 3.3 m, 70 N up at 4.0 m, 40 N down at 4.7 m, 55 N up at 5.4 m, 85 N down at 6.8 m, 65 N up at 7.5 m, 75 N down at 8.2 m, 90 N up at 8.9 m, and 45 N down at 9.6 m. Balance the beam.",
    fulcrum: 6,
    givenForces: [
      { magnitude: 30, direction: "down", position: 0.5 },
      { magnitude: 45, direction: "up", position: 1.2 },
      { magnitude: 60, direction: "down", position: 1.9 },
      { magnitude: 25, direction: "up", position: 2.6 },
      { magnitude: 50, direction: "down", position: 3.3 },
      { magnitude: 70, direction: "up", position: 4.0 },
      { magnitude: 40, direction: "down", position: 4.7 },
      { magnitude: 55, direction: "up", position: 5.4 },
      { magnitude: 85, direction: "down", position: 6.8 },
      { magnitude: 65, direction: "up", position: 7.5 },
      { magnitude: 75, direction: "down", position: 8.2 },
      { magnitude: 90, direction: "up", position: 8.9 },
      { magnitude: 45, direction: "down", position: 9.6 }
    ]
  }
];


/* =====================================================================
   5. HELPER FUNCTIONS
   ===================================================================== */

function showMessage(text) {
  messageBox.textContent = text;
}

function roundToScaleStep(number) {
  return Math.round(number * 20) / 20;
}

function formatNumber(value, decimals) {
  const cleaned = Number(value.toFixed(decimals));
  return cleaned.toFixed(decimals);
}

function formatSigned(value, decimals) {
  const text = formatNumber(value, decimals);
  if (Number(text) > 0) {
    return "+" + text;
  }
  return text;
}

function makeSvgElement(tagName, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tagName);
  for (const name in attributes) {
    element.setAttribute(name, attributes[name]);
  }
  return element;
}

function findForceById(id) {
  for (let i = 0; i < forces.length; i++) {
    if (forces[i].id === id) {
      return forces[i];
    }
  }
  return null;
}

function getEffect(force) {
  if (force.moment < 0) return "Clockwise";
  if (force.moment > 0) return "Anticlockwise";
  return "None";
}

function getForceColour(force) {
  if (force.moment < 0) return CLOCKWISE_COLOUR;
  if (force.moment > 0) return ANTICLOCKWISE_COLOUR;
  return NO_MOMENT_COLOUR;
}

function getArrowLength(magnitude) {
  let length = 15 + Math.sqrt(magnitude) * 5.8;
  if (length < ARROW_MIN_LENGTH) length = ARROW_MIN_LENGTH;
  if (length > ARROW_MAX_LENGTH) length = ARROW_MAX_LENGTH;
  return length;
}

function getActiveNetMoment() {
  if (currentTab === "varignon") {
    return varignonCombinedNetMoment;
  }
  return netMoment;
}

function isBalanced() {
  if (currentTab === "varignon") {
    return forces.length >= 2 && Math.abs(varignonSignedSum) > 0.001 && Math.abs(varignonCombinedNetMoment) <= BALANCE_TOLERANCE;
  }
  return forces.length > 0 && Math.abs(netMoment) < 0.01;
}


/* =====================================================================
   6. TAB MANAGEMENT & INITIALIZATION
   ===================================================================== */

function populateChallengeDropdown() {
  challengeSelect.innerHTML = "";
  challenges.forEach(function (ch, idx) {
    const opt = document.createElement("option");
    opt.value = idx;
    opt.textContent = "Challenge " + (idx + 1) + " (Fulcrum " + ch.fulcrum.toFixed(1) + " m)";
    challengeSelect.appendChild(opt);
  });
}

function switchTab(newTab) {
  if (currentTab === newTab) return;

  // Save current state if leaving a simulation tab
  if (currentTab !== "creators") {
    tabStates[currentTab].forces = forces;
    tabStates[currentTab].nextForceId = nextForceId;
    tabStates[currentTab].fulcrumPosition = fulcrumPosition;
  }

  currentTab = newTab;
  draggedForceId = null;
  draggingResultant = false;
  showMessage("");

  // Update tab buttons
  tabButtons.forEach(function (btn) {
    const active = btn.dataset.tab === newTab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });

  if (newTab === "creators") {
    simulationLayout.classList.add("hidden");
    creatorsView.classList.remove("hidden");
    return;
  }

  simulationLayout.classList.remove("hidden");
  creatorsView.classList.add("hidden");

  // Restore target simulation tab state
  forces = tabStates[newTab].forces;
  nextForceId = tabStates[newTab].nextForceId;
  fulcrumPosition = tabStates[newTab].fulcrumPosition;

  if (newTab === "sandbox") {
    controlsHeading.textContent = "Controls";
    controlsInstruction.innerHTML = "Choose a force and direction, then <b>click on the beam</b> to apply it there. Drag an arrow to move it along the beam.";
    stageTitle.textContent = "Beam on a triangular fulcrum";
    fulcrumLabel.textContent = "Fulcrum (m):";
    fulcrumInput.disabled = false;

    sandboxActionsRow.classList.remove("hidden");
    resetButton.classList.remove("hidden");
    sampleVarignonBtn.classList.add("hidden");

    challengePanel.classList.add("hidden");
    varignonPanel.classList.add("hidden");
    standardResultsPanel.classList.remove("hidden");
    varignonResultsPanel.classList.add("hidden");
    varignonLegendItem.classList.add("hidden");

    formulaMain.innerHTML = "M = F &times; d";
    formulaSub.textContent = "Moment = Force × Perpendicular distance";
    principleText.classList.remove("hidden");
  } else if (newTab === "challenges") {
    controlsHeading.textContent = "Add Balancing Force";
    controlsInstruction.innerHTML = "Add or drag your own forces to balance the given locked forces on the beam.";
    stageTitle.textContent = "Challenge Beam";
    fulcrumLabel.textContent = "Fulcrum (m):";
    fulcrumInput.disabled = true;

    sandboxActionsRow.classList.add("hidden");
    challengePanel.classList.remove("hidden");
    varignonPanel.classList.add("hidden");
    standardResultsPanel.classList.remove("hidden");
    varignonResultsPanel.classList.add("hidden");
    varignonLegendItem.classList.add("hidden");

    formulaMain.innerHTML = "M = F &times; d";
    formulaSub.textContent = "Equilibrium condition: ΣM = 0";
    principleText.classList.remove("hidden");

    if (forces.length === 0) {
      loadChallenge(tabStates.challenges.challengeIndex);
      return;
    }
  } else if (newTab === "varignon") {
    controlsHeading.textContent = "Apply Forces";
    controlsInstruction.innerHTML = "Click on the beam to add multiple forces, then <b>drag the green Resultant (R) arrow</b> to balance the beam.";
    stageTitle.textContent = "Varignon's Theorem — Drag Resultant to Balance";
    fulcrumLabel.textContent = "Fulcrum (m):";
    fulcrumInput.disabled = false;

    sandboxActionsRow.classList.remove("hidden");
    resetButton.classList.remove("hidden");
    sampleVarignonBtn.classList.remove("hidden");

    challengePanel.classList.add("hidden");
    varignonPanel.classList.remove("hidden");
    standardResultsPanel.classList.add("hidden");
    varignonResultsPanel.classList.remove("hidden");
    varignonLegendItem.classList.remove("hidden");

    varignonFeedback.textContent = "";
    varignonFeedback.className = "";

    formulaMain.innerHTML = "&Sigma;(F<sub>i</sub> &times; d<sub>i</sub>) = R &times; d<sub>R</sub>";
    formulaSub.textContent = "Moment of resultant equals algebraic sum of moments";
    principleText.classList.add("hidden");
  }

  fulcrumInput.value = fulcrumPosition.toFixed(2);
  updateFulcrumPosition();
  updateEverything();
}


/* =====================================================================
   7. BEAM AND FULCRUM DRAWING
   ===================================================================== */

function setupBeam() {
  beam.setAttribute("x", BEAM_LEFT_X);
  beam.setAttribute("y", BEAM_TOP_Y);
  beam.setAttribute("width", BEAM_LENGTH * PIXELS_PER_METRE);
  beam.setAttribute("height", BEAM_HEIGHT);
  drawTicks();
}

function drawTicks() {
  const stepSize = 0.05;
  const totalSteps = BEAM_LENGTH / stepSize;
  const numberY = BEAM_TOP_Y + MAJOR_TICK_LENGTH + 15;

  for (let step = 0; step <= totalSteps; step++) {
    const metres = Math.round(step * stepSize * 100) / 100;
    const x = BEAM_LEFT_X + metres * PIXELS_PER_METRE;

    let tickLength = 3;
    let tickWidth = 0.7;
    if (step % 20 === 0) {
      tickLength = MAJOR_TICK_LENGTH;
      tickWidth = 1.6;
    } else if (step % 10 === 0) {
      tickLength = HALF_TICK_LENGTH;
      tickWidth = 1.3;
    } else if (step % 2 === 0) {
      tickLength = MINOR_TICK_LENGTH;
      tickWidth = 1;
    }

    const tick = makeSvgElement("line", {
      x1: x, y1: BEAM_TOP_Y,
      x2: x, y2: BEAM_TOP_Y + tickLength,
      stroke: "#343a40",
      "stroke-width": tickWidth
    });
    ticksGroup.appendChild(tick);

    if (step % 20 === 0) {
      let anchor = "middle";
      let numberX = x;
      if (metres === 0) {
        anchor = "start";
        numberX = x + 4;
      }
      if (metres === BEAM_LENGTH) {
        anchor = "end";
        numberX = x - 4;
      }

      const number = makeSvgElement("text", {
        x: numberX,
        y: numberY,
        "text-anchor": anchor,
        "font-size": RULER_NUMBER_SIZE,
        "font-weight": "bold",
        fill: "#212529"
      });
      number.textContent = metres;
      ticksGroup.appendChild(number);
    }
  }

  const unit = makeSvgElement("text", {
    x: BEAM_LEFT_X + BEAM_LENGTH * PIXELS_PER_METRE + 8,
    y: numberY,
    "font-size": RULER_NUMBER_SIZE,
    "font-style": "italic",
    fill: "#9fb0c5"
  });
  unit.textContent = "m";
  ticksGroup.appendChild(unit);
}

function updateFulcrumPosition() {
  const fulcrumX = BEAM_LEFT_X + fulcrumPosition * PIXELS_PER_METRE;
  const baseY = BEAM_BOTTOM_Y + FULCRUM_HEIGHT;

  const topPoint = fulcrumX + "," + BEAM_BOTTOM_Y;
  const bottomLeft = (fulcrumX - FULCRUM_HALF_WIDTH) + "," + baseY;
  const bottomRight = (fulcrumX + FULCRUM_HALF_WIDTH) + "," + baseY;
  fulcrum.setAttribute("points", topPoint + " " + bottomLeft + " " + bottomRight);

  ground.setAttribute("x", fulcrumX - 80);
  ground.setAttribute("y", baseY);
  ground.setAttribute("width", 160);
  ground.setAttribute("height", GROUND_HEIGHT);

  pivotPin.setAttribute("cx", fulcrumX);
  pivotPin.setAttribute("cy", BEAM_BOTTOM_Y);
  pivotPin.setAttribute("r", PIVOT_PIN_RADIUS);

  fulcrumText.setAttribute("x", fulcrumX);
  fulcrumText.setAttribute("y", baseY + GROUND_HEIGHT + 22);
  fulcrumText.textContent = "Fulcrum (" + fulcrumPosition.toFixed(2) + " m)";
}


/* =====================================================================
   8. CALCULATIONS
   ===================================================================== */

function calculateMoments() {
  totalClockwise = 0;
  totalAnticlockwise = 0;
  netForce = 0;

  forces.forEach(function (force) {
    const signedForce = force.direction === "down" ? -force.magnitude : force.magnitude;
    netForce += signedForce;

    force.distance = roundToScaleStep(force.position - fulcrumPosition);
    force.moment = signedForce * force.distance;

    if (force.moment < 0) {
      totalClockwise -= force.moment;
    } else if (force.moment > 0) {
      totalAnticlockwise += force.moment;
    }
  });

  netMoment = totalAnticlockwise - totalClockwise;

  // Varignon calculation: draggable resultant R balances the applied forces when placed at x_R
  varignonSignedSum = netForce;
  varignonAppliedNetMoment = netMoment;

  if (Math.abs(varignonSignedSum) > 0.001) {
    varignonBalancingDir = varignonSignedSum > 0 ? "down" : "up";
    const signedBalForce = varignonBalancingDir === "down" ? -Math.abs(varignonSignedSum) : Math.abs(varignonSignedSum);
    const dBal = roundToScaleStep(tabStates.varignon.resultantPos - fulcrumPosition);
    varignonBalancingMoment = signedBalForce * dBal;
    varignonCombinedNetMoment = varignonAppliedNetMoment + varignonBalancingMoment;
  } else {
    varignonBalancingMoment = 0;
    varignonCombinedNetMoment = varignonAppliedNetMoment;
  }
}


/* =====================================================================
   9. DRAWING FORCES & DRAGGABLE RESULTANT ARROW
   ===================================================================== */

function drawForces() {
  forcesGroup.innerHTML = "";

  forces.forEach(function (force) {
    const x = BEAM_LEFT_X + force.position * PIXELS_PER_METRE;
    const colour = getForceColour(force);
    const length = getArrowLength(force.magnitude);
    const pointsDown = (force.direction === "down");

    let tipY, tailY, headBaseY, labelY;
    if (pointsDown) {
      tipY = BEAM_TOP_Y;
      tailY = tipY - length;
      headBaseY = tipY - ARROW_HEAD_SIZE;
      labelY = tailY - 8;
    } else {
      tipY = BEAM_BOTTOM_Y;
      tailY = tipY + length;
      headBaseY = tipY + ARROW_HEAD_SIZE;
      labelY = tailY + 18;
    }

    const arrow = makeSvgElement("g", {
      "class": force.locked ? "force-arrow locked" : "force-arrow"
    });

    const shaft = makeSvgElement("line", {
      x1: x, y1: tailY,
      x2: x, y2: headBaseY,
      stroke: colour,
      "stroke-width": 4,
      "stroke-linecap": "round"
    });

    const head = makeSvgElement("polygon", {
      points: x + "," + tipY + " " + (x - 7) + "," + headBaseY + " " + (x + 7) + "," + headBaseY,
      fill: colour
    });

    const label = makeSvgElement("text", {
      x: x,
      y: labelY,
      fill: colour
    });
    label.textContent = "F" + force.id + " = " + force.magnitude + " N";

    const hitArea = makeSvgElement("rect", {
      x: x - 14,
      y: Math.min(tailY, tipY),
      width: 28,
      height: length,
      fill: "transparent"
    });

    hitArea.addEventListener("pointerdown", function (event) {
      startDraggingForce(event, force.id);
    });

    arrow.appendChild(shaft);
    arrow.appendChild(head);
    arrow.appendChild(label);
    arrow.appendChild(hitArea);
    forcesGroup.appendChild(arrow);
  });

  drawDraggableResultant();
}

function drawDraggableResultant() {
  resultantGroup.innerHTML = "";

  if (currentTab !== "varignon" || forces.length < 2 || Math.abs(varignonSignedSum) < 0.001) {
    return;
  }

  const rPos = tabStates.varignon.resultantPos;
  const x = BEAM_LEFT_X + rPos * PIXELS_PER_METRE;
  const magnitude = Math.abs(varignonSignedSum);
  const length = getArrowLength(magnitude) + 10;
  const pointsDown = varignonBalancingDir === "down";

  let tipY, tailY, headBaseY, labelY;
  if (pointsDown) {
    tipY = BEAM_TOP_Y;
    tailY = tipY - length;
    headBaseY = tipY - ARROW_HEAD_SIZE;
    labelY = tailY - 9;
  } else {
    tipY = BEAM_BOTTOM_Y;
    tailY = tipY + length;
    headBaseY = tipY + ARROW_HEAD_SIZE;
    labelY = tailY + 19;
  }

  const group = makeSvgElement("g", { "class": "resultant-arrow" });

  const shaft = makeSvgElement("line", {
    x1: x, y1: tailY,
    x2: x, y2: headBaseY,
    stroke: RESULTANT_COLOUR,
    "stroke-width": 4.5,
    "stroke-linecap": "round"
  });

  const head = makeSvgElement("polygon", {
    points: x + "," + tipY + " " + (x - 8) + "," + headBaseY + " " + (x + 8) + "," + headBaseY,
    fill: RESULTANT_COLOUR
  });

  const label = makeSvgElement("text", {
    x: x,
    y: labelY,
    fill: RESULTANT_COLOUR
  });
  label.textContent = "R = " + formatNumber(magnitude, 1) + " N (" + (pointsDown ? "↓" : "↑") + ")";

  const hitArea = makeSvgElement("rect", {
    x: x - 16,
    y: Math.min(tailY, tipY),
    width: 32,
    height: length,
    fill: "transparent",
    style: "cursor: grab; pointer-events: auto;"
  });

  hitArea.addEventListener("pointerdown", function (event) {
    event.stopPropagation();
    event.preventDefault();
    if (event.target.hasPointerCapture && event.target.hasPointerCapture(event.pointerId)) {
      event.target.releasePointerCapture(event.pointerId);
    }
    draggingResultant = true;
  });

  group.appendChild(shaft);
  group.appendChild(head);
  group.appendChild(label);
  group.appendChild(hitArea);
  resultantGroup.appendChild(group);
}


/* =====================================================================
   10. TABLE AND RESULTS UPDATES
   ===================================================================== */

function addCell(row, text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  row.appendChild(cell);
  return cell;
}

function updateTable() {
  tableBody.innerHTML = "";

  if (forces.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="8">No forces applied yet. Click on the beam to add one.</td></tr>';
    return;
  }

  forces.forEach(function (force) {
    const row = document.createElement("tr");

    addCell(row, "F" + force.id);
    addCell(row, force.magnitude);
    addCell(row, force.direction === "down" ? "Downward ↓" : "Upward ↑");
    addCell(row, force.position.toFixed(2));
    addCell(row, formatSigned(force.distance, 2));
    addCell(row, formatSigned(force.moment, 2));

    const effectCell = addCell(row, getEffect(force));
    effectCell.style.color = getForceColour(force);
    effectCell.style.fontWeight = "bold";

    const lastCell = document.createElement("td");
    if (force.locked) {
      lastCell.textContent = "Given";
    } else {
      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Delete";
      deleteButton.addEventListener("click", function () {
        deleteForce(force.id);
      });
      lastCell.appendChild(deleteButton);
    }
    row.appendChild(lastCell);

    tableBody.appendChild(row);
  });
}

function updateVarignonSummary() {
  varignonAppliedMoment.textContent = formatSigned(varignonAppliedNetMoment, 2) + " N·m";

  if (forces.length < 2) {
    varignonResultantMag.textContent = "0.00 N";
    varignonResultantPos.textContent = "—";
    varignonResultantMoment.textContent = "0.00 N·m";
    varignonNetMoment.textContent = formatSigned(varignonAppliedNetMoment, 2) + " N·m";
    varignonStatus.textContent = "Add at least 2 forces to begin";
    varignonStatus.className = "status";
    return;
  }

  if (Math.abs(varignonSignedSum) < 0.001) {
    varignonResultantMag.textContent = "0.00 N (Zero Resultant)";
    varignonResultantPos.textContent = "—";
    varignonResultantMoment.textContent = "0.00 N·m";
    varignonNetMoment.textContent = formatSigned(varignonAppliedNetMoment, 2) + " N·m";
    varignonStatus.textContent = "Forces cancel vertically (R = 0)";
    varignonStatus.className = "status";
    return;
  }

  const mag = Math.abs(varignonSignedSum);
  const dirSymbol = varignonBalancingDir === "down" ? "↓ (Balancing)" : "↑ (Balancing)";
  varignonResultantMag.textContent = formatNumber(mag, 2) + " N " + dirSymbol;
  varignonResultantPos.textContent = tabStates.varignon.resultantPos.toFixed(2) + " m";
  varignonResultantMoment.textContent = formatSigned(varignonBalancingMoment, 2) + " N·m";
  varignonNetMoment.textContent = formatSigned(varignonCombinedNetMoment, 2) + " N·m";

  if (isBalanced()) {
    varignonStatus.textContent = "Varignon's Theorem Verified Successfully! ✔";
    varignonStatus.className = "status balanced";
  } else if (varignonCombinedNetMoment < 0) {
    varignonStatus.textContent = "Beam tilts CLOCKWISE ↻ — Drag R to balance";
    varignonStatus.className = "status clockwise";
  } else {
    varignonStatus.textContent = "Beam tilts ANTICLOCKWISE ↺ — Drag R to balance";
    varignonStatus.className = "status anticlockwise";
  }
}

function updateSummary() {
  clockwiseTotalText.textContent = formatNumber(totalClockwise, 2) + " N·m";
  anticlockwiseTotalText.textContent = formatNumber(totalAnticlockwise, 2) + " N·m";
  netMomentText.textContent = formatSigned(netMoment, 2) + " N·m";

  if (netForce > 0) {
    netForceText.textContent = formatSigned(netForce, 2) + " N (Upward)";
  } else if (netForce < 0) {
    netForceText.textContent = formatSigned(netForce, 2) + " N (Downward)";
  } else {
    netForceText.textContent = "0.00 N";
  }

  const activeNet = getActiveNetMoment();
  const balancedNow = isBalanced();

  beam.classList.toggle("balanced", balancedNow);

  if (currentTab !== "varignon") {
    if (forces.length === 0) {
      statusText.textContent = "Add a force to begin";
      statusText.className = "status";
      principleText.textContent = PRINCIPLE_NORMAL_TEXT;
      principleText.className = "principle";
    } else if (balancedNow) {
      statusText.textContent = "Balanced ✔  (net moment = 0)";
      statusText.className = "status balanced";
      principleText.textContent = "✔ Principle of moments verified: clockwise moments (" +
        formatNumber(totalClockwise, 2) + " N·m) = anticlockwise moments (" +
        formatNumber(totalAnticlockwise, 2) + " N·m)";
      principleText.className = "principle balanced";
    } else if (activeNet < 0) {
      statusText.textContent = "Beam tilts CLOCKWISE ↻";
      statusText.className = "status clockwise";
      principleText.textContent = PRINCIPLE_NORMAL_TEXT;
      principleText.className = "principle";
    } else {
      statusText.textContent = "Beam tilts ANTICLOCKWISE ↺";
      statusText.className = "status anticlockwise";
      principleText.textContent = PRINCIPLE_NORMAL_TEXT;
      principleText.className = "principle";
    }
  }

  // Tilt angle based on active net moment
  if (forces.length === 0 || balancedNow) {
    targetAngle = 0;
  } else {
    let angle = -activeNet * DEGREES_PER_NEWTON_METRE;
    if (angle > MAX_TILT_DEGREES) angle = MAX_TILT_DEGREES;
    if (angle < -MAX_TILT_DEGREES) angle = -MAX_TILT_DEGREES;
    targetAngle = angle;
  }

  updateVarignonSummary();
}

function updateEverything() {
  calculateMoments();
  drawForces();
  updateTable();
  updateSummary();
}


/* =====================================================================
   11. USER ACTIONS & DRAGGING
   ===================================================================== */

function getPositionFromPointer(event) {
  const screenPoint = new DOMPoint(event.clientX, event.clientY);
  const beamPoint = screenPoint.matrixTransform(beamGroup.getScreenCTM().inverse());

  let position = (beamPoint.x - BEAM_LEFT_X) / PIXELS_PER_METRE;
  position = roundToScaleStep(position);

  if (position < 0) position = 0;
  if (position > BEAM_LENGTH) position = BEAM_LENGTH;
  return position;
}

function showGuideAt(position) {
  const x = BEAM_LEFT_X + position * PIXELS_PER_METRE;
  guideLine.setAttribute("x1", x);
  guideLine.setAttribute("x2", x);
  guideLine.setAttribute("y1", BEAM_TOP_Y - 16);
  guideLine.setAttribute("y2", BEAM_BOTTOM_Y + 16);
  guideLine.style.display = "inline";

  const distance = roundToScaleStep(position - fulcrumPosition);
  let side = "at fulcrum";
  if (distance > 0) side = "right of fulcrum";
  else if (distance < 0) side = "left of fulcrum";

  positionReadout.textContent = "Position: " + position.toFixed(2) + " m  |  d = " +
    formatSigned(distance, 2) + " m (" + side + ")";
}

function hideGuide() {
  guideLine.style.display = "none";
  positionReadout.textContent = READOUT_DEFAULT_TEXT;
}

function placeForce(event) {
  event.preventDefault();

  const magnitude = Number(forceInput.value);
  if (!(magnitude > 0)) {
    showMessage("Please enter a force greater than 0 N first.");
    return;
  }
  if (magnitude > MAX_FORCE) {
    showMessage("The maximum force allowed is " + MAX_FORCE + " N.");
    return;
  }
  if (forces.length >= MAX_FORCES) {
    showMessage("Maximum " + MAX_FORCES + " forces allowed. Delete one or press Reset All.");
    return;
  }

  const newForce = {
    id: nextForceId,
    magnitude: magnitude,
    direction: directionSelect.value,
    position: getPositionFromPointer(event),
    locked: false
  };
  forces.push(newForce);
  nextForceId++;

  if (currentTab === "varignon") {
    varignonFeedback.textContent = "";
    varignonFeedback.className = "";
  }

  showMessage("");
  updateEverything();
}

function startDraggingForce(event, forceId) {
  const force = findForceById(forceId);
  if (force === null || force.locked) return;
  event.preventDefault();

  if (event.target.hasPointerCapture && event.target.hasPointerCapture(event.pointerId)) {
    event.target.releasePointerCapture(event.pointerId);
  }

  draggedForceId = forceId;
}

function handlePointerMove(event) {
  if (draggingResultant && currentTab === "varignon") {
    const pos = getPositionFromPointer(event);
    tabStates.varignon.resultantPos = pos;
    showGuideAt(pos);
    updateEverything();
    return;
  }

  if (draggedForceId === null) return;
  const force = findForceById(draggedForceId);
  if (force === null) {
    draggedForceId = null;
    return;
  }
  force.position = getPositionFromPointer(event);
  showGuideAt(force.position);
  updateEverything();
}

function stopDragging() {
  if (draggedForceId !== null || draggingResultant) {
    hideGuide();
  }
  draggedForceId = null;
  draggingResultant = false;
}

function deleteForce(forceId) {
  const force = findForceById(forceId);
  if (force === null || force.locked) return;
  forces = forces.filter(function (f) {
    return f.id !== forceId;
  });
  tabStates[currentTab].forces = forces;
  updateEverything();
}

function onFulcrumInputChanged() {
  const rawValue = fulcrumInput.value.trim();
  if (rawValue === "") return;

  let nextPos = Number(rawValue);
  if (Number.isNaN(nextPos)) return;

  if (nextPos < 0) nextPos = 0;
  if (nextPos > BEAM_LENGTH) nextPos = BEAM_LENGTH;
  nextPos = roundToScaleStep(nextPos);

  fulcrumPosition = nextPos;
  tabStates[currentTab].fulcrumPosition = fulcrumPosition;
  fulcrumInput.value = fulcrumPosition.toFixed(2);
  showMessage("");
  updateFulcrumPosition();
  updateEverything();
}

function resetCurrentWorkspace() {
  forces = [];
  nextForceId = 1;
  draggedForceId = null;
  draggingResultant = false;
  fulcrumPosition = 5.0;

  tabStates[currentTab].forces = forces;
  tabStates[currentTab].nextForceId = nextForceId;
  tabStates[currentTab].fulcrumPosition = fulcrumPosition;
  if (currentTab === "varignon") {
    tabStates.varignon.resultantPos = 5.0;
    varignonFeedback.textContent = "";
    varignonFeedback.className = "";
  }

  fulcrumInput.value = fulcrumPosition.toFixed(2);
  showMessage("");
  updateFulcrumPosition();
  updateEverything();
}


/* =====================================================================
   12. CHALLENGE MODE (TAB 2) & VARIGNON VERIFICATION (TAB 3)
   ===================================================================== */

function loadChallenge(index) {
  const safeIndex = ((index % challenges.length) + challenges.length) % challenges.length;
  tabStates.challenges.challengeIndex = safeIndex;
  challengeSelect.value = safeIndex;

  const challenge = challenges[safeIndex];
  forces = [];
  nextForceId = 1;

  challenge.givenForces.forEach(function (given) {
    forces.push({
      id: nextForceId,
      magnitude: given.magnitude,
      direction: given.direction,
      position: given.position,
      locked: true
    });
    nextForceId++;
  });

  fulcrumPosition = roundToScaleStep(challenge.fulcrum);
  tabStates.challenges.forces = forces;
  tabStates.challenges.nextForceId = nextForceId;
  tabStates.challenges.fulcrumPosition = fulcrumPosition;

  fulcrumInput.value = fulcrumPosition.toFixed(2);
  fulcrumInput.disabled = true;

  challengeText.textContent = "Challenge " + (safeIndex + 1) + " of " + challenges.length + ": " + challenge.text;
  challengeResult.textContent = "";
  challengeResult.className = "";

  showMessage("");
  updateFulcrumPosition();
  updateEverything();
}

function clearStudentChallengeForces() {
  forces = forces.filter(function (f) {
    return f.locked;
  });
  tabStates.challenges.forces = forces;
  challengeResult.textContent = "";
  challengeResult.className = "";
  updateEverything();
}

function checkChallengeAnswer() {
  const studentForces = forces.filter(function (force) {
    return !force.locked;
  });

  if (studentForces.length === 0) {
    challengeResult.textContent = "You have not added any force yet. Click on the beam to add one.";
    challengeResult.className = "wrong";
  } else if (isBalanced()) {
    challengeResult.textContent = "✔ Correct! Clockwise moment = anticlockwise moment = " +
      formatNumber(totalClockwise, 2) + " N·m. The beam is balanced.";
    challengeResult.className = "correct";
  } else {
    const direction = netMoment < 0 ? "clockwise" : "anticlockwise";
    challengeResult.textContent = "✘ Not balanced yet. Net moment is " +
      formatNumber(Math.abs(netMoment), 2) + " N·m " + direction + ". Try again.";
    challengeResult.className = "wrong";
  }
}

function showHint() {
  if (isBalanced()) {
    challengeResult.textContent = "Hint: the beam is already balanced!";
  } else {
    const neededDirection = netMoment < 0 ? "anticlockwise" : "clockwise";
    challengeResult.textContent = "Hint: you need " + formatNumber(Math.abs(netMoment), 2) +
      " N·m more " + neededDirection + " moment.";
  }
  challengeResult.className = "hint-text";
}

function loadVarignonSample() {
  forces = [
    { id: 1, magnitude: 40, direction: "down", position: 2.0, locked: false },
    { id: 2, magnitude: 60, direction: "down", position: 7.0, locked: false },
    { id: 3, magnitude: 50, direction: "down", position: 8.0, locked: false }
  ];
  nextForceId = 4;
  fulcrumPosition = 5.0;
  tabStates.varignon.forces = forces;
  tabStates.varignon.nextForceId = nextForceId;
  tabStates.varignon.fulcrumPosition = fulcrumPosition;
  tabStates.varignon.resultantPos = 2.0;

  fulcrumInput.value = fulcrumPosition.toFixed(2);
  varignonFeedback.textContent = "";
  varignonFeedback.className = "";
  showMessage("");
  updateFulcrumPosition();
  updateEverything();
}

function resetResultantPosition() {
  tabStates.varignon.resultantPos = fulcrumPosition;
  varignonFeedback.textContent = "";
  varignonFeedback.className = "";
  updateEverything();
}

function verifyVarignonBalance() {
  if (forces.length < 2) {
    varignonFeedback.textContent = "Add at least 2 forces on the beam first.";
    varignonFeedback.className = "wrong";
    return;
  }
  if (Math.abs(varignonSignedSum) < 0.001) {
    varignonFeedback.textContent = "Net vertical force is 0 N (pure couple). Add a non-zero resultant force system.";
    varignonFeedback.className = "wrong";
    return;
  }

  if (isBalanced()) {
    varignonFeedback.textContent = "✔ Varignon's Theorem Verified Successfully! Beam is balanced at x_R = " +
      tabStates.varignon.resultantPos.toFixed(2) + " m where M_R (" +
      formatSigned(varignonBalancingMoment, 2) + " N·m) balances ΣM_i (" +
      formatSigned(varignonAppliedNetMoment, 2) + " N·m).";
    varignonFeedback.className = "correct";
  } else {
    const dir = varignonCombinedNetMoment < 0 ? "clockwise" : "anticlockwise";
    varignonFeedback.textContent = "✘ Not balanced yet (Net Moment = " +
      formatSigned(varignonCombinedNetMoment, 2) + " N·m, tilting " + dir +
      "). Drag the green Resultant arrow along the beam to balance it.";
    varignonFeedback.className = "wrong";
  }
}


/* =====================================================================
   13. EVENT LISTENERS & START-UP
   ===================================================================== */

tabButtons.forEach(function (btn) {
  btn.addEventListener("click", function () {
    switchTab(btn.dataset.tab);
  });
});

beam.addEventListener("pointerdown", placeForce);
fulcrumInput.addEventListener("change", onFulcrumInputChanged);
fulcrumInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") onFulcrumInputChanged();
});
resetButton.addEventListener("click", resetCurrentWorkspace);
sampleVarignonBtn.addEventListener("click", loadVarignonSample);

challengeSelect.addEventListener("change", function () {
  loadChallenge(Number(challengeSelect.value));
});
checkButton.addEventListener("click", checkChallengeAnswer);
hintButton.addEventListener("click", showHint);
clearStudentForcesBtn.addEventListener("click", clearStudentChallengeForces);
nextChallengeBtn.addEventListener("click", function () {
  loadChallenge(tabStates.challenges.challengeIndex + 1);
});

verifyVarignonBtn.addEventListener("click", verifyVarignonBalance);
resetResultantPosBtn.addEventListener("click", resetResultantPosition);

beam.addEventListener("pointermove", function (event) {
  showGuideAt(getPositionFromPointer(event));
});
beam.addEventListener("pointerleave", function () {
  if (draggedForceId === null && !draggingResultant) hideGuide();
});
window.addEventListener("pointermove", handlePointerMove);
window.addEventListener("pointerup", stopDragging);
window.addEventListener("pointercancel", stopDragging);

function animateBeam() {
  currentAngle = currentAngle + (targetAngle - currentAngle) * TILT_SPEED;
  if (Math.abs(targetAngle - currentAngle) < 0.01) {
    currentAngle = targetAngle;
  }

  const pivotX = BEAM_LEFT_X + fulcrumPosition * PIXELS_PER_METRE;
  const pivotY = BEAM_BOTTOM_Y;
  beamGroup.setAttribute("transform", "rotate(" + currentAngle + " " + pivotX + " " + pivotY + ")");

  requestAnimationFrame(animateBeam);
}

// Initialize
populateChallengeDropdown();
fulcrumInput.value = fulcrumPosition.toFixed(2);
setupBeam();
updateFulcrumPosition();
updateEverything();
animateBeam();