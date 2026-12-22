// state.js — the whole game state for The Tidebound Lighthouse, plus the
// puzzle chain definition. Every later module reads and mutates this one
// object, so a restart is just "build a fresh state".

export const TIME_LIMIT = 600;          // ten minutes of tide
export const HINT_COST = 75;
export const MISTAKE_COST = 25;
export const DRAWER_CODE = "0317";      // low tide, from the tide table
export const DOOR_CODE = "713";         // digits the turning beam paints
export const MORSE_PATTERN = [".", "-", ".", "-"]; // from the signal card
export const WINNING_NOTCH = 3;         // "the third notch" — the logbook
export const ROMAN = ["–", "I", "II", "III", "IV"];

export const ITEMS = {
  matches: { icon: "🔥", name: "Matches", blurb: "A dry matchbox from the keeper's coat pocket." },
  wrench:  { icon: "🔧", name: "Wrench",  blurb: "Heavy, rust-flecked, exactly winch-sized." },
  key:     { icon: "🗝️", name: "Iron key", blurb: "Cold iron, stamped with a tiny lighthouse." },
  card:    { icon: "🃏", name: "Signal card", blurb: "Morse for the fog bell: dot dash dot dash." },
};

export const STEPS = [
  { id: "light",  goal: "Find a light — the keeper's coat hangs by the chart." },
  { id: "read",   goal: "Read the logbook and the tide table. Keepers write things down." },
  { id: "winch",  goal: "Free the counterweight winch and set the notch the logbook names." },
  { id: "drawer", goal: "The desk drawer wants four digits. The sea already told you when." },
  { id: "morse",  goal: "Key the fog-bell signal on the Morse key, exactly as the card shows." },
  { id: "door",   goal: "Iron key in the stair door — then the three digits the beam paints." },
];

export const HINTS = {
  light: [
    "Something in this room was worn by a man who smoked a pipe on watch.",
    "Click the green coat for matches, then click the oil lamp on the desk.",
  ],
  read: [
    "Two things here are written down: one on the desk, one on the wall.",
    "Click the open logbook, then the tide table. Note the notch and the low-tide hour.",
  ],
  winch: [
    "The winch is rusted solid. A toolbox sits under the lens pedestal.",
    "Take the wrench from the toolbox, click the winch to free it, then keep clicking until NOTCH III.",
  ],
  drawer: [
    "Four digits, and the tide table circled one hour in red pencil.",
    "Low tide is 03:17 — the drawer code is 0317.",
  ],
  morse: [
    "The signal card in the drawer spells the fog-bell call in dots and dashes.",
    "On the Morse key press: SHORT, LONG, SHORT, LONG.",
  ],
  door: [
    "The chain is off. The door still wants its key and a number the light itself shows you.",
    "Click the stair door, use the iron key, then enter 713 — the digits under the turning lens.",
  ],
};

export function freshState() {
  return {
    startedAt: Date.now(),
    elapsed: 0,
    over: false,
    won: false,
    step: 0,                    // index into STEPS
    lit: false,                 // oil lamp burning
    readLogbook: false,
    readTide: false,
    notch: 0,                   // counterweight notch, 0 = rusted shut
    winchFreed: false,
    lensTurning: false,
    drawerOpen: false,
    morseDone: false,
    chainOff: false,
    keyUsed: false,
    inventory: [],              // item ids, in pickup order
    selected: null,             // selected inventory item id
    clues: [],                  // { text, done }
    hintsUsed: 0,
    hintLevel: {},              // step id -> hints already shown
    mistakes: 0,
    sound: true,
    shotMode: null,             // screenshot staging, set from the URL
  };
}

export function scoreOf(state) {
  const raw = 1000 - Math.floor(state.elapsed)
    - state.hintsUsed * HINT_COST
    - state.mistakes * MISTAKE_COST;
  return Math.max(0, raw);
}

export function gradeOf(score) {
  if (score >= 760) return "S — Keeper of the Light";
  if (score >= 600) return "A — Steady hand";
  if (score >= 420) return "B — Wet but out";
  return "C — The tide nearly had you";
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

export function addClue(state, text) {
  if (!state.clues.some((c) => c.text === text)) {
    state.clues.push({ text, done: false });
  }
}

export function completeCluesMatching(state, fragment) {
  for (const clue of state.clues) {
    if (clue.text.includes(fragment)) clue.done = true;
  }
}

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
