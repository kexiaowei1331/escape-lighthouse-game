// main.js — wires the lighthouse together: HUD, inventory tray, timer,
// hints, notebook, end screens, and the staged screenshot states the
// maker uses (?shot=cover / drawer / morse / win). Puzzle rules live in
// puzzles.js; this file only presents them.

import {
  TIME_LIMIT, HINT_COST, ITEMS, STEPS, HINTS,
  freshState, scoreOf, gradeOf, giveItem, formatClock,
} from "./state.js";
import { sfx, setSoundEnabled, startRain, stopRain } from "./audio.js";
import { buildHotspots, seedWeather, paintRoom } from "./scene.js";
import { closePanel, notebookPanel, hintPanel } from "./panels.js";
import { makePuzzleHandler } from "./puzzles.js";

const $ = (id) => document.getElementById(id);
let state = freshState();
let toastTimer = null;

const ui = {
  say(html) { $("message").innerHTML = html; },
  toast(text) {
    const toast = $("toast");
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3400);
  },
  refresh() { render(); },
  advance(stepId) {
    const index = STEPS.findIndex((s) => s.id === stepId);
    if (index >= state.step) state.step = Math.min(index + 1, STEPS.length - 1);
    render();
  },
  finish(won) { endGame(won); },
};

let pick = makePuzzleHandler(state, ui);

function render() {
  const left = TIME_LIMIT - state.elapsed;
  const clock = $("clock");
  clock.textContent = formatClock(left);
  clock.classList.toggle("low", left <= 60 && !state.over);
  $("score").textContent = String(scoreOf(state));
  $("step-count").textContent = `${Math.min(state.step + 1, STEPS.length)} / ${STEPS.length}`;
  $("objective-text").textContent = state.over
    ? (state.won ? "Out — down the stairs and into the dawn." : "The tide came in. The light stays dark.")
    : STEPS[state.step].goal;
  paintRoom(state);
  renderInventory();
}

function renderInventory() {
  const tray = $("inventory");
  tray.replaceChildren();
  for (let i = 0; i < 5; i++) {
    const id = state.inventory[i];
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "slot" + (id ? " filled" : "") +
      (id && state.selected === id ? " selected" : "");
    if (id) {
      slot.innerHTML = `${ITEMS[id].icon}<small>${ITEMS[id].name}</small>`;
      slot.title = ITEMS[id].blurb;
      slot.addEventListener("click", () => {
        state.selected = state.selected === id ? null : id;
        sfx.click();
        ui.say(`<b>${ITEMS[id].name}.</b> ${ITEMS[id].blurb}`);
        render();
      });
    } else {
      slot.textContent = "·";
      slot.disabled = true;
    }
    tray.append(slot);
  }
}

function endGame(won) {
  state.over = true;
  state.won = won;
  closePanel();
  render();
  const score = scoreOf(state);
  $("end-title").textContent = won ? "🌅 You escaped the lighthouse" : "🌊 The tide came in";
  $("end-text").textContent = won
    ? "The latch gives, the door swings wide, and the stairwell breathes cold sea air. " +
      "Behind you the great lens turns on, beam sweeping the storm — and somewhere below, " +
      "a ship alters course by your light. Dawn is coming. So is breakfast."
    : "Ten minutes gone. The chain, the code, the bell — the room keeps its secrets " +
      "for one more tide. The keeper's logbook will have a strange page tonight.";
  const stats = $("end-stats");
  stats.replaceChildren();
  const rows = [
    ["Score", String(score)],
    ["Grade", gradeOf(score).split(" — ")[0]],
    ["Time used", formatClock(state.elapsed)],
    ["Hints", String(state.hintsUsed)],
    ["Mistakes", String(state.mistakes)],
  ];
  for (const [label, value] of rows) {
    const box = document.createElement("div");
    box.className = "stat";
    box.innerHTML = `<label>${label}</label><strong>${value}</strong>`;
    stats.append(box);
  }
  $("end-screen").hidden = false;
  if (won) sfx.win(); else sfx.lose();
}

function restart() {
  const sound = state.sound;
  state = freshState();
  state.sound = sound;
  pick = makePuzzleHandler(state, ui);
  $("end-screen").hidden = true;
  closePanel();
  ui.say("The storm took the lamp, the chain took the door. Ten minutes of tide left.");
  render();
}

function showHint() {
  if (state.over) return;
  const step = STEPS[state.step];
  const level = state.hintLevel[step.id] || 0;
  const hints = HINTS[step.id];
  if (level >= hints.length) {
    hintPanel(hints[hints.length - 1],
      "That was the explicit hint for this step — no further charge. You've got this.");
    return;
  }
  state.hintLevel[step.id] = level + 1;
  state.hintsUsed++;
  hintPanel(hints[level],
    level === 0
      ? `−${HINT_COST} points. Ask again on this step for the explicit version.`
      : `−${HINT_COST} points. No more hints needed on this step.`);
  render();
}

// Staged states for the maker's screenshots: real game state, reached
// through the same flags play would set, frozen at a readable moment.
function stageShot(mode) {
  state.shotMode = mode;
  document.body.classList.add("shot");
  const litRoom = () => {
    state.lit = true;
    state.readLogbook = true;
    state.readTide = true;
    giveItem(state, "matches");
  };
  if (mode === "cover") {
    litRoom();
    giveItem(state, "wrench");
    state.winchFreed = true;
    state.notch = 3;
    state.lensTurning = true;
    state.step = 3;
    state.elapsed = 214;
    ui.say("The lens turns true at <b>NOTCH III</b>, beam sweeping the storm. " +
           "Under the pedestal the light paints <b>7 · 1 · 3</b> — and the desk drawer still wants its four digits.");
  } else if (mode === "drawer") {
    litRoom();
    giveItem(state, "wrench");
    state.winchFreed = true;
    state.notch = 3;
    state.lensTurning = true;
    state.step = 3;
    state.elapsed = 268;
    ui.say("Low tide <b>03:17</b>, circled in red. Four digits, if a lock ever asked.");
    render();
    pick("drawer");
    return;
  } else if (mode === "morse") {
    litRoom();
    giveItem(state, "wrench");
    giveItem(state, "key");
    giveItem(state, "card");
    state.winchFreed = true;
    state.notch = 3;
    state.lensTurning = true;
    state.drawerOpen = true;
    state.step = 4;
    state.elapsed = 341;
    ui.say("The signal card: <b>dot — dash — dot — dash</b>. The harbour bell is listening.");
    render();
    pick("morse");
    return;
  } else if (mode === "win") {
    litRoom();
    giveItem(state, "wrench");
    giveItem(state, "key");
    giveItem(state, "card");
    state.winchFreed = true;
    state.notch = 3;
    state.lensTurning = true;
    state.drawerOpen = true;
    state.morseDone = true;
    state.chainOff = true;
    state.keyUsed = true;
    state.step = 5;
    state.elapsed = 402;
    state.hintsUsed = 1;
    render();
    endGame(true);
    return;
  }
  render();
}

function tick() {
  if (!state.over && !state.shotMode) {
    state.elapsed = (Date.now() - state.startedAt) / 1000;
    if (state.elapsed >= TIME_LIMIT) {
      state.elapsed = TIME_LIMIT;
      endGame(false);
      return;
    }
    render();
  }
  requestAnimationFrame(tick);
}

function init() {
  seedWeather();
  buildHotspots((id) => pick(id));
  $("panel-close").addEventListener("click", closePanel);
  $("overlay").addEventListener("click", (event) => {
    if (event.target === $("overlay")) closePanel();
  });
  $("btn-notebook").addEventListener("click", () => notebookPanel(state, STEPS));
  $("btn-hint").addEventListener("click", showHint);
  $("btn-restart").addEventListener("click", restart);
  $("btn-again").addEventListener("click", restart);
  $("btn-sound").addEventListener("click", () => {
    state.sound = !state.sound;
    setSoundEnabled(state.sound);
    $("btn-sound").textContent = state.sound ? "🔊" : "🔇";
    if (state.sound && state.lit) startRain(); else stopRain();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closePanel();
    if (event.key.toLowerCase() === "h") showHint();
    if (event.key.toLowerCase() === "n") notebookPanel(state, STEPS);
  });
  const shot = new URLSearchParams(location.search).get("shot");
  if (shot) stageShot(shot); else render();
  requestAnimationFrame(tick);
}

init();
