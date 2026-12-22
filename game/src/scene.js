// scene.js — builds the clickable hotspots over the hand-drawn SVG room,
// seeds the rain and dust, and paints game state back onto the artwork
// (darkness lifting, the beam sweeping, the chain falling).

import { ROMAN } from "./state.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// x, y, width, height, label position — one entry per thing you can touch.
export const HOTSPOTS = [
  { id: "tidechart", label: "Tide table",   x: 48,   y: 46,  w: 158, h: 208, lx: 127,  ly: 38 },
  { id: "coat",      label: "Keeper's coat", x: 238, y: 58,  w: 126, h: 216, lx: 301,  ly: 48 },
  { id: "window",    label: "Storm window", x: 486,  y: 34,  w: 308, h: 252, lx: 640,  ly: 26 },
  { id: "lens",      label: "Great lens",   x: 536,  y: 66,  w: 208, h: 262, lx: 640,  ly: 58 },
  { id: "winch",     label: "Counterweight winch", x: 762, y: 252, w: 112, h: 240, lx: 818, ly: 242 },
  { id: "lamp",      label: "Oil lamp",     x: 92,   y: 292, w: 74,  h: 104, lx: 129,  ly: 284 },
  { id: "logbook",   label: "Logbook",      x: 170,  y: 344, w: 146, h: 54,  lx: 243,  ly: 336 },
  { id: "morse",     label: "Morse key",    x: 322,  y: 340, w: 104, h: 54,  lx: 374,  ly: 332 },
  { id: "drawer",    label: "Desk drawer",  x: 246,  y: 408, w: 166, h: 74,  lx: 329,  ly: 402 },
  { id: "toolbox",   label: "Toolbox",      x: 464,  y: 420, w: 128, h: 80,  lx: 528,  ly: 412 },
  { id: "door",      label: "Stair door",   x: 1102, y: 112, w: 152, h: 390, lx: 1178, ly: 102 },
];

function el(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

export function buildHotspots(onPick) {
  const layer = document.getElementById("hotspots");
  layer.replaceChildren();
  for (const spot of HOTSPOTS) {
    const wrap = el("g", { class: "hotspot-wrap" });
    const rect = el("rect", {
      class: "hotspot", x: spot.x, y: spot.y, width: spot.w, height: spot.h,
      rx: 14, tabindex: "0", role: "button", "aria-label": spot.label,
    });
    const text = el("text", {
      class: "hotspot-label", x: spot.lx, y: spot.ly, "text-anchor": "middle",
    });
    text.textContent = spot.label;
    rect.addEventListener("click", () => onPick(spot.id));
    rect.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onPick(spot.id);
      }
    });
    wrap.append(rect, text);
    layer.append(wrap);
  }
}

export function seedWeather() {
  const rain = document.getElementById("rain");
  rain.replaceChildren();
  // Deterministic pseudo-random so screenshots and replays look the same.
  let seed = 1717;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 46; i++) {
    const x = 505 + rand() * 270;
    const y = 52 + rand() * 210;
    const line = el("line", {
      class: "rain-line", x1: x, y1: y, x2: x - 7, y2: y + 22,
      style: `animation-delay:${(rand() * 0.55).toFixed(2)}s`,
    });
    rain.append(line);
  }
  const dust = document.getElementById("dust");
  dust.replaceChildren();
  for (let i = 0; i < 34; i++) {
    const dot = el("circle", {
      class: "dust-dot", cx: 60 + rand() * 1160, cy: 90 + rand() * 380,
      r: (1.2 + rand() * 2.2).toFixed(1),
      style: `animation-delay:${(rand() * 9).toFixed(1)}s`,
    });
    dust.append(dot);
  }
}

export function paintRoom(state) {
  const $ = (id) => document.getElementById(id);
  $("darkness").classList.toggle("lit", state.lit);
  $("lamp-flame").classList.toggle("on", state.lit);
  $("lamp-halo").setAttribute("opacity", state.lit ? "1" : "0");
  $("lens-core").classList.toggle("lit", state.lit);
  $("beam-group").classList.toggle("on", state.lensTurning);
  $("beam-digits").setAttribute("opacity", state.lensTurning ? "1" : "0");
  $("notch-label").textContent = state.winchFreed
    ? `NOTCH ${ROMAN[state.notch]}`
    : "NOTCH –";
  // The counterweight rides higher as the notch number climbs.
  const weight = $("counterweight");
  const lift = state.winchFreed ? (state.notch - 1) * 17 : 0;
  weight.setAttribute("y", String(442 - lift));
  $("door-chain").classList.toggle("off", state.chainOff);
  $("morse-lamp").setAttribute("fill", state.morseDone ? "#57b26a" : "#5a6478");
  const dots = $("drawer-code-dots");
  dots.setAttribute("fill", state.drawerOpen ? "#57b26a" : "#d9b45c");
}
