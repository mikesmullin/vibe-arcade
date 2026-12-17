// Coach + autoplay: reuses the 2D game's bot logic, rendered by our own UI.
import { CoachBot, PlayBot, setBotApi } from "../../../100k-run/src/bots.js";

export function createAssist(session, ui) {
  const coach = new CoachBot(() => session.game);
  const play = new PlayBot(() => session.game);
  // The bot "highlights" 2D DOM selectors; remember them and translate instead.
  coach.hl = (selector) => { coach.selector = selector; };
  coach.active = true;
  play.speed = 1;

  setBotApi({
    render: () => session.sync(),
    toast: (msg) => ui.toast(msg),
    endMonth: (silent) => session.endMonth(silent ?? play.active),
  });

  /** Where the coach is pointing: { kind: 'card'|'channel'|'tier'|'endmonth', index|id } */
  function target() {
    const sel = coach.selector ?? "";
    let m;
    if ((m = sel.match(/mcard:nth-child\((\d+)\)/))) return { kind: "card", index: +m[1] - 1 };
    if ((m = sel.match(/data-ch="(\w+)"/))) return { kind: "channel", id: m[1] };
    if ((m = sel.match(/#tiers .*nth-child\((\d+)\)/))) return { kind: "tier", index: +m[1] - 1 };
    if (sel === "#btn-endmonth") return { kind: "endmonth" };
    return null;
  }

  return {
    play,
    reset() { coach.redraws = 0; play.chRot = 0; this.stop(); },
    advice() {
      if (!session.game || session.game.state.ended) return null;
      coach.update();
      return { ...coach.current, target: target() };
    },
    follow() {
      coach.update();
      coach.current?.doIt?.();
      session.sync();
    },
    toggle() {
      if (play.active) this.stop(); else play.enable();
      return play.active;
    },
    stop() { if (play.active) play.disable(true); },
    cycleSpeed() {
      play.speed = play.speed >= 4 ? 1 : play.speed * 2;
      if (play.active) { clearInterval(play.timer); play.loop(); }
      return play.speed;
    },
  };
}
