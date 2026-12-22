// panels.js — the close-up views: paper clues, the two code pads, the
// Morse key, the clue notebook and the hint card. Each panel is built
// fresh from state and reports back through callbacks, never by reaching
// into the puzzle logic itself.

import { sfx } from "./audio.js";

const $ = (id) => document.getElementById(id);

export function closePanel() {
  $("overlay").hidden = true;
  $("panel-body").replaceChildren();
}

export function openPanel(title, buildBody) {
  $("panel-title").textContent = title;
  const body = $("panel-body");
  body.replaceChildren();
  buildBody(body);
  $("overlay").hidden = false;
}

export function paperPanel(title, html) {
  openPanel(title, (body) => {
    const paper = document.createElement("div");
    paper.className = "paper";
    paper.innerHTML = html;
    body.append(paper);
  });
  sfx.page();
}

export function notebookPanel(state, steps) {
  openPanel("📓 Clue notebook", (body) => {
    const list = document.createElement("div");
    list.className = "clue-list";
    steps.forEach((step, i) => {
      const row = document.createElement("div");
      row.className = "clue" + (i < state.step ? " done" : "");
      const mark = i < state.step ? "✓" : i === state.step ? "➤" : "·";
      row.textContent = `${mark} Step ${i + 1}: ${step.goal}`;
      list.append(row);
    });
    if (state.clues.length) {
      const head = document.createElement("div");
      head.className = "clue";
      head.innerHTML = "<b>What you have learned</b>";
      list.append(head);
      for (const clue of state.clues) {
        const row = document.createElement("div");
        row.className = "clue" + (clue.done ? " done" : "");
        row.textContent = (clue.done ? "✓ " : "✎ ") + clue.text;
        list.append(row);
      }
    }
    body.append(list);
  });
}

export function hintPanel(text, costNote) {
  openPanel("💡 A keeper's whisper", (body) => {
    const p = document.createElement("p");
    p.className = "hint-text";
    p.textContent = text;
    const note = document.createElement("p");
    note.className = "hint-text";
    note.style.marginTop = "14px";
    note.style.color = "#9db0d4";
    note.textContent = costNote;
    body.append(p, note);
  });
}

// A numeric code pad. onSubmit(code) returns true when the code is right;
// a wrong code shakes the panel and clears, a right one closes it.
export function keypadPanel({ title, intro, length, onSubmit }) {
  openPanel(title, (body) => {
    if (intro) {
      const p = document.createElement("p");
      p.className = "hint-text";
      p.style.marginBottom = "14px";
      p.textContent = intro;
      body.append(p);
    }
    const display = document.createElement("div");
    display.className = "keypad-display";
    let entered = "";
    const paint = () => {
      display.textContent = entered.padEnd(length, "·").split("").join(" ");
    };
    paint();
    const pad = document.createElement("div");
    pad.className = "keypad";
    const press = (digit) => {
      if (entered.length >= length) return;
      entered += digit;
      sfx.keypad();
      paint();
      if (entered.length === length) {
        setTimeout(() => {
          if (onSubmit(entered)) {
            closePanel();
          } else {
            $("panel").classList.remove("shake");
            void $("panel").offsetWidth;   // restart the shake animation
            $("panel").classList.add("shake");
            entered = "";
            paint();
          }
        }, 260);
      }
    };
    for (const digit of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "C"]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = digit;
      btn.addEventListener("click", () => {
        if (digit === "⌫") { entered = entered.slice(0, -1); paint(); }
        else if (digit === "C") { entered = ""; paint(); }
        else press(digit);
      });
      pad.append(btn);
    }
    body.append(display, pad);
  });
}

// The Morse key close-up. onPattern(symbols) is called after every press
// with the symbols so far; it returns "done", "wrong" or "more".
export function morsePanel({ target, onPattern }) {
  openPanel("📡 The Morse key", (body) => {
    const intro = document.createElement("p");
    intro.className = "hint-text";
    intro.style.marginBottom = "14px";
    intro.textContent =
      "The signal card shows the fog-bell call. Key it exactly — " +
      "the harbour bell answers only the right rhythm.";
    const track = document.createElement("div");
    track.className = "morse-track";
    let entered = [];
    const paint = () => {
      track.textContent = entered.length
        ? entered.map((s) => (s === "." ? "•" : "—")).join(" ")
        : "· · · ·";
    };
    paint();
    const row = document.createElement("div");
    row.className = "morse-btns";
    const makeBtn = (label, symbol) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wide-btn";
      btn.textContent = label;
      btn.addEventListener("click", () => {
        if (symbol === ".") sfx.dot(); else sfx.dash();
        entered.push(symbol);
        paint();
        const verdict = onPattern([...entered]);
        if (verdict === "done") {
          setTimeout(closePanel, 650);
        } else if (verdict === "wrong") {
          $("panel").classList.remove("shake");
          void $("panel").offsetWidth;
          $("panel").classList.add("shake");
          setTimeout(() => { entered = []; paint(); }, 420);
        }
      });
      return btn;
    };
    row.append(makeBtn("• SHORT", "."), makeBtn("— LONG", "-"));
    const goal = document.createElement("p");
    goal.className = "hint-text";
    goal.style.marginTop = "14px";
    goal.style.color = "#9db0d4";
    goal.textContent = `Signal card: ${target.map((s) => (s === "." ? "•" : "—")).join("  ")}`;
    body.append(intro, track, row, goal);
  });
}
