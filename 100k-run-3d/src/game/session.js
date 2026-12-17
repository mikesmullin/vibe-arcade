// Run lifecycle around the shared rules engine (../../100k-run/src).
// Anything that mutates the game (UI, coach, autoplay) calls sync() afterwards;
// sync() diffs the state and emits what changed so 3D + audio can react.
import { Game } from "../../../100k-run/src/engine.js";
import { createEmitter } from "./events.js";

function snapshot(g) {
  const s = g.state, co = s.company;
  return {
    month: s.month, phase: s.phase, capital: s.capital, slots: s.slots, ended: s.ended,
    hand: s.hand.join(), cardId: co?.cardId ?? s.committed,
    customers: co?.customers ?? 0, deals: co?.deals.length ?? 0, pending: co?.pending.length ?? 0,
    spend: { ...(co?.channelSpend ?? {}) }, hires: { ...(co?.hires ?? {}) }, auto: co?.autoStacks ?? 0,
    price: co?.priceMult ?? 1, consults: s.consults,
    skills: { ...s.skills }, probes: Object.values(s.probes).flat().length,
    mrr: g.mrr(), mrrHit: s.mrrHitMonth,
  };
}

export function createSession() {
  const bus = createEmitter();
  let game = null;
  let prev = null;

  function attach(g) {
    game = g;
    prev = snapshot(g);
    bus.emit("start", g);
  }

  function sync() {
    if (!game) return;
    const now = snapshot(game);
    const was = prev;
    prev = now;
    if (now.month !== was.month || now.ended !== was.ended) bus.emit("month", { was, now, report: game.state.lastReport });
    if (now.phase !== was.phase) bus.emit("phase", now.phase);
    bus.emit("change", { was, now });
    if (now.ended && !was.ended) {
      Game.clearSave();
      bus.emit("end", game.state.outcome);
    }
  }

  return {
    on: bus.on,
    get game() { return game; },
    start(seed) {
      Game.clearSave();
      const g = new Game(seed || undefined);
      g.save();
      attach(g);
    },
    resume() {
      const g = Game.load();
      if (!g || g.state.ended) return false;
      attach(g);
      return true;
    },
    hasSave() {
      const g = Game.load();
      return !!g && !g.state.ended;
    },
    leave() { game = null; prev = null; bus.emit("leave"); },
    sync,
    /** Call an engine action by name, then broadcast the result. */
    act(name, ...args) {
      if (!game) return null;
      const res = game[name](...args);
      if (!res.ok) bus.emit("error", res.msg);
      else if (res.msg) bus.emit("notice", res.msg);
      sync();
      return res;
    },
    endMonth(silent = false) {
      if (!game || game.state.ended) return;
      game.endMonth();
      const report = game.state.lastReport;
      sync();
      if (!silent && !game.state.ended) bus.emit("report", report);
    },
  };
}
