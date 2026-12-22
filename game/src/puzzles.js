// puzzles.js — the escape chain itself. Six steps, each answer earned
// from the step before: matches in the coat light the lamp; the logbook
// and tide table name a notch and an hour; the wrench frees the winch
// and the turning beam paints three digits; low tide opens the drawer;
// the signal card keys the fog bell and drops the chain; the iron key
// and the beam digits open the stair door.

import {
  DRAWER_CODE, DOOR_CODE, MORSE_PATTERN, WINNING_NOTCH, ROMAN,
  hasItem, giveItem, addClue, completeCluesMatching,
} from "./state.js";
import { sfx, startRain } from "./audio.js";
import { paperPanel, keypadPanel, morsePanel } from "./panels.js";

// ui: { say(html), toast(text), refresh(), advance(), finish(won) }
export function makePuzzleHandler(state, ui) {
  const needLight = (what) => {
    if (state.lit) return false;
    ui.say(`Too dark to make out ${what}. <b>Light first.</b>`);
    sfx.click();
    return true;
  };

  const handlers = {
    coat() {
      if (!hasItem(state, "matches")) {
        giveItem(state, "matches");
        sfx.pickup();
        ui.toast("🔥 Matches found in the coat pocket");
        ui.say("The keeper's coat still smells of pipe smoke and salt. " +
               "In the pocket: a <b>dry matchbox</b>. The oil lamp is on the desk.");
      } else {
        ui.say("Oilskin coat, brass buttons, empty pockets now. The keeper left in a hurry — or was taken off watch.");
        sfx.click();
      }
      ui.refresh();
    },

    lamp() {
      if (state.lit) {
        ui.say("The lamp burns steady, gold against the storm glass. Shadows lean away from it like they're listening.");
        sfx.click();
        return;
      }
      if (!hasItem(state, "matches")) {
        ui.say("An oil lamp, trimmed and full — but nothing to light it with. " +
               "Keepers keep matches somewhere dry. <b>Try the coat.</b>");
        sfx.click();
        return;
      }
      state.lit = true;
      sfx.match();
      startRain();
      ui.toast("🪔 The lamp room wakes");
      ui.say("One match, cupped against the draught — <b>light</b>. Now the room " +
             "can be read: a logbook, a tide table, a chained door. Start with what the keeper wrote.");
      ui.advance("light");
      ui.refresh();
    },

    logbook() {
      if (needLight("the handwriting")) return;
      const first = !state.readLogbook;
      state.readLogbook = true;
      if (first) {
        addClue(state, "Logbook: the lens turns only with the counterweight at the third notch (III).");
        sfx.page();
      }
      paperPanel("📖 Keeper's logbook", `
        <p class="hand">“Storm rising since dusk. Lamp trimmed, lens polished,
        chain on the stair door — harbour orders, no one up or down till the tide turns.</p>
        <p class="hand">If the light must turn, mind the counterweight:
        <b>she only turns true at the third notch</b>. I or II and she grinds;
        IV and she'll tear the gearing clean out.</p>
        <p class="hand">Drawer code is the hour the sea lets go, same as always.
        Signal card's in there with the spare key. — E. Vane, keeper”</p>`);
      maybeFinishReading();
      ui.refresh();
    },

    tidechart() {
      if (needLight("the tide table")) return;
      const first = !state.readTide;
      state.readTide = true;
      if (first) {
        addClue(state, "Tide table: low tide 03:17, circled in red — “the hour the sea lets go”.");
        sfx.page();
      }
      paperPanel("🌊 Tide table", `
        <p>Printed for this coast, this month. A keeper's red pencil has
        circled one line twice:</p>
        <p style="font-family:monospace; font-size:19px; margin:12px 0">
          HIGH&nbsp; 21:04<br>
          <b>LOW&nbsp;&nbsp; 03:17</b> ← circled<br>
          HIGH&nbsp; 09:41<br>
          LOW&nbsp;&nbsp; 15:52</p>
        <p class="hand">“The hour the sea lets go.” Four digits, if a lock
        ever asked. <b>0317.</b></p>`);
      maybeFinishReading();
      ui.refresh();
    },

    window() {
      ui.say(state.lit
        ? "Rain needling the glass, waves shouldering the rocks below. " +
          "Somewhere out there a ship is counting on this light turning. <b>So turn it.</b>"
        : "Black glass, white water far below. The storm is not the way out — the stairs are.");
      sfx.click();
    },

    lens() {
      if (needLight("the great lens")) return;
      if (state.lensTurning) {
        ui.say("The Fresnel lens turns slow and true, throwing its beam across the water. " +
               "Under the pedestal the light paints three figures on the iron: <b>7 · 1 · 3</b>.");
      } else {
        ui.say("A first-order Fresnel lens, taller than you, dark as a held breath. " +
               "Its counterweight winch stands to the right, rusted at rest.");
      }
      sfx.click();
    },

    toolbox() {
      if (needLight("the toolbox")) return;
      if (!hasItem(state, "wrench")) {
        giveItem(state, "wrench");
        sfx.pickup();
        ui.toast("🔧 Wrench taken");
        ui.say("Under oily rags and spare wicks: a <b>heavy wrench</b>, exactly the size of the winch nut.");
      } else {
        ui.say("Spare wicks, a tin of polish, three screws of no known origin. Nothing else useful.");
        sfx.click();
      }
      ui.refresh();
    },

    winch() {
      if (needLight("the winch")) return;
      if (!state.winchFreed) {
        if (!hasItem(state, "wrench")) {
          ui.say("The counterweight winch is <b>rusted solid</b> — bare hands won't shift it. " +
                 "There must be a tool in this room. <b>The red toolbox?</b>");
          sfx.clunk();
          return;
        }
        state.winchFreed = true;
        state.notch = 1;
        sfx.creak();
        setTimeout(() => sfx.clunk(), 320);
        ui.toast("⚙️ Winch freed — NOTCH I");
        ui.say("Wrench on the nut, shoulder into it — <b>crack</b>, the rust lets go. " +
               "The counterweight hangs at <b>NOTCH I</b>. The logbook named a notch. Click the winch to wind it on.");
        ui.refresh();
        return;
      }
      if (state.lensTurning) {
        ui.say("NOTCH III, and she turns true — just like the logbook promised. Leave the winch be.");
        sfx.click();
        return;
      }
      state.notch = state.notch >= 4 ? 1 : state.notch + 1;
      sfx.creak();
      if (state.notch === WINNING_NOTCH) {
        state.lensTurning = true;
        addClue(state, "The turning beam paints three digits under the lens: 7 · 1 · 3.");
        completeCluesMatching(state, "third notch");
        sfx.beam();
        ui.toast("◉ The lens turns — digits in the light: 7 1 3");
        ui.say("<b>NOTCH III.</b> Gears take up the weight, and the great lens begins to turn, " +
               "beam sweeping the storm. Where the light spills under the pedestal, " +
               "three painted figures shine: <b>7 · 1 · 3</b>. Remember them.");
        ui.advance("winch");
      } else if (state.notch === 4) {
        ui.say("<b>NOTCH IV</b> — the gearing screams and the whole pedestal shudders. " +
               "The logbook warned about IV. Wind it back around.");
        sfx.wrong();
      } else {
        ui.say(`<b>NOTCH ${ROMAN[state.notch]}.</b> The lens grinds, shudders, and refuses to turn true. ` +
               "The logbook was specific about which notch she likes.");
      }
      ui.refresh();
    },

    drawer() {
      if (needLight("the drawer")) return;
      if (state.drawerOpen) {
        ui.say("The drawer stands open: signal card and iron key already in your pockets, " +
               "a stub of red pencil rolling in the corner.");
        sfx.click();
        return;
      }
      keypadPanel({
        title: "🗄️ Desk drawer — four digits",
        intro: "A brass combination lock. The logbook said the code is “the hour the sea lets go”.",
        length: 4,
        onSubmit(code) {
          if (code !== DRAWER_CODE) {
            state.mistakes++;
            sfx.wrong();
            ui.say(`<b>${code}</b> — the lock clicks, unimpressed. (−25) ` +
                   "The tide table circled the hour in red.");
            ui.refresh();
            return false;
          }
          state.drawerOpen = true;
          giveItem(state, "key");
          giveItem(state, "card");
          addClue(state, "Signal card: key the fog bell dot–dash–dot–dash (• — • —).");
          completeCluesMatching(state, "low tide");
          sfx.unlock();
          ui.toast("🗝️ Iron key + signal card");
          ui.say("<b>0317.</b> The drawer sighs open: an <b>iron key</b> stamped with a tiny lighthouse, " +
                 "and a <b>signal card</b> — dot, dash, dot, dash. The Morse key is right there on the desk.");
          ui.advance("drawer");
          ui.refresh();
          return true;
        },
      });
    },

    morse() {
      if (needLight("the Morse key")) return;
      if (state.morseDone) {
        ui.say("The key sits quiet, its little lamp green. Out in the murk, the harbour bell has said its piece.");
        sfx.click();
        return;
      }
      if (!hasItem(state, "card")) {
        ui.say("A brass Morse key, wired down through the floor to the fog bell. " +
               "Keying random rhythms at a harbour bell helps no one — <b>you need the signal card</b>. " +
               "The keeper kept it with the spare key.");
        sfx.dot();
        return;
      }
      morsePanel({
        target: MORSE_PATTERN,
        onPattern(entered) {
          const prefixOk = entered.every((s, i) => s === MORSE_PATTERN[i]);
          if (!prefixOk) {
            state.mistakes++;
            sfx.wrong();
            ui.say("Wrong rhythm — the wire stays dead. (−25) The card says: <b>• — • —</b>");
            ui.refresh();
            return "wrong";
          }
          if (entered.length < MORSE_PATTERN.length) return "more";
          state.morseDone = true;
          state.chainOff = true;
          completeCluesMatching(state, "Signal card");
          sfx.bell();
          setTimeout(() => sfx.clunk(), 900);
          ui.toast("🔔 The fog bell answers — the chain drops");
          ui.say("<b>Dot — dash — dot — dash.</b> A breath. Then, out in the storm, the harbour " +
                 "fog bell answers, and somewhere in the door frame a counterweight lets go: " +
                 "the <b>chain slithers to the floor</b>. Now: key, and the beam's three digits.");
          ui.advance("morse");
          ui.refresh();
          return "done";
        },
      });
    },

    door() {
      if (!state.chainOff) {
        ui.say("The stair door: oak, iron bands, and a <b>chain</b> padlocked through the frame. " +
               "No key turns until that chain drops — and chains here answer to bells, apparently.");
        sfx.clunk();
        return;
      }
      if (!hasItem(state, "key")) {
        ui.say("Chain's down, but the lock itself wants its <b>iron key</b>. The keeper kept a spare somewhere sensible.");
        sfx.click();
        return;
      }
      if (!state.keyUsed) {
        state.keyUsed = true;
        sfx.unlock();
        ui.toast("🗝️ The iron key turns");
        ui.say("The iron key slides home and turns with a deep, satisfied <b>clunk</b>. " +
               "One thing left: the three-digit latch beside the handle. The beam painted its number.");
        ui.refresh();
        return;
      }
      keypadPanel({
        title: "🚪 Stair door latch — three digits",
        intro: "The turning beam painted three figures under the lens pedestal.",
        length: 3,
        onSubmit(code) {
          if (code !== DOOR_CODE) {
            state.mistakes++;
            sfx.wrong();
            ui.say(`<b>${code}</b> — the latch holds. (−25) Look under the turning lens: the light itself wrote the number.`);
            ui.refresh();
            return false;
          }
          completeCluesMatching(state, "three digits");
          sfx.door();
          ui.advance("door");
          ui.finish(true);
          return true;
        },
      });
    },
  };

  function maybeFinishReading() {
    if (state.readLogbook && state.readTide) {
      ui.say("Logbook and tide table agree: <b>third notch</b> for the lens, " +
             "<b>03:17</b> for the drawer. First, the winch — and it's rusted. " +
             "A toolbox sits under the lens pedestal.");
      ui.advance("read");
    } else if (state.readLogbook) {
      ui.say("The logbook names the <b>third notch</b> and a drawer code that's “the hour the sea lets go”. " +
             "The tide table on the wall should say when that is.");
    } else {
      ui.say("Low tide <b>03:17</b>, circled in red. The logbook on the desk will say what that hour unlocks.");
    }
  }

  return (id) => {
    if (state.over) return;
    const handler = handlers[id];
    if (handler) handler();
  };
}
