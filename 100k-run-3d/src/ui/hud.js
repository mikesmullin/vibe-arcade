// The in-game HUD: top bar, side panel, bottom dock and Pip's advice card.
import { $, h, button } from "./dom.js";
import { money } from "./format.js";
import { scoutOverview, dossier } from "./panels/scout.js";
import { buildPanel } from "./panels/build.js";
import { growPanel } from "./panels/grow.js";
import { audio } from "../audio/engine.js";
import { seasonOf } from "../worlds/district.js";
import * as D from "../../../100k-run/src/data.js";
import { QUAD_COLOR, hex } from "../config.js";

export function createHud(app) {
  const root = $("#hud");
  const top = h("header.topbar.panel");
  const side = h("aside.side.panel");
  const dock = h("nav.dock");
  const coach = h("div.coach.panel");
  root.append(top, side, dock, coach);
  let sideKey = "";
  let coachOpen = window.innerWidth > 900;   // small screens: Pip starts tucked away
  let advice = null;

  const stat = (label, value, extra, tone = "") =>
    h("div.pill", h("small", label), h("b", { class: tone }, value), extra ?? null);

  function renderTop(ctx) {
    const { game } = ctx;
    const s = game.state;
    const month = Math.min(s.month, D.MONTHS);
    const mrr = game.mrr();
    const runway = game.runwayMonths();
    const share = Math.min(1, mrr / D.TARGET_MRR);
    const auto = app.assist.play.active;
    top.replaceChildren(
      stat(`${["🌸", "☀️", "🍂", "❄️"][seasonOf(month)]} Month`, `${month} / ${D.MONTHS}`),
      stat("Capital", money(s.capital), null, s.capital < 15000 ? "bad" : ""),
      stat("MRR → $100K", money(mrr), h("i.meter", h("i", { style: `width:${share * 100}%` })), share >= 1 ? "good" : ""),
      s.company ? stat("Runway", runway === Infinity ? "∞" : `${runway} mo`, null, runway !== Infinity && runway < 3 ? "bad" : "") : "",
      h("div.pill", h("small", "Actions"), h("span.slots", Array.from({ length: D.SLOTS_PER_MONTH }, (_, i) => h("i", { class: i < s.slots ? "on" : "" })))),
      button("End month ⏭", () => app.endMonth(), { cls: `primary ${s.slots <= 0 ? "pulse" : ""}`, id: "btn-endmonth" }),
      h("div.spacer"),
      button(auto ? "⏸ Autoplay" : "▶ Autoplay", () => app.toggleAutoplay(), { cls: auto ? "active" : "ghost", title: "Watch a bot play" }),
      auto ? button(`${app.assist.play.speed}×`, () => app.cycleSpeed(), { cls: "ghost", title: "Autoplay speed" }) : "",
      button(audio.settings.muted ? "🔇" : "🔊", () => app.toggleMute(), { cls: "ghost icon", title: "Mute (M)" }),
      button("⚙", () => app.soundSettings(), { cls: "ghost icon", title: "Sound levels" }),
      button("?", () => app.help(), { cls: "ghost icon", title: "How to play" }),
      button("▦", () => app.index(), { cls: "ghost icon", title: "Idiot Index" }),
      button("☰", () => app.quit(), { cls: "ghost icon", title: "Back to title" }));
  }

  function renderSide(ctx) {
    const s = ctx.game.state;
    let content;
    if (s.phase === "scout") content = ctx.selected != null && s.hand[ctx.selected] ? dossier(ctx, s.hand[ctx.selected]) : scoutOverview(ctx);
    else if (s.phase === "build") content = buildPanel(ctx);
    else content = growPanel(ctx, ctx.tab);
    const key = `${s.phase}:${ctx.selected}:${ctx.tab}`;
    const scroll = key === sideKey ? side.scrollTop : 0;
    sideKey = key;
    side.replaceChildren(...content.flat(Infinity).filter(Boolean));
    side.scrollTop = scroll;
  }

  function renderDock(ctx) {
    const s = ctx.game.state;
    const target = advice?.target;
    let items = [];
    if (s.phase === "scout") {
      items = s.hand.slice(0, 5).map((id, i) => {
        const card = D.CARD_BY_ID[id];
        const n = s.probes[id]?.length ?? 0;
        return h("button.chip", {
          type: "button", style: `--c:${hex(QUAD_COLOR[card.quadrant])}`,
          class: `${ctx.selected === i ? "active" : ""} ${target?.kind === "card" && target.index === i ? "hinted" : ""}`,
          onclick: () => app.select(i),
        }, h("small", `${i + 1} · ${D.QUADRANTS[card.quadrant].short}${n ? ` · 🔍${n}` : ""}`), h("b", card.name));
      });
    } else if (s.phase === "gtm") {
      items = D.CHANNELS.map((ch, i) => h("button.chip", {
        type: "button", disabled: s.slots <= 0 || s.capital < 500,
        class: target?.kind === "channel" && target.id === ch.id ? "hinted" : "",
        onclick: () => ctx.campaign(ch.id),
      }, h("small", `${i + 1} · CAC ~${money(ctx.game.cacEff(s.company.card, ch.id))}`), h("b", ch.name)));
    }
    dock.replaceChildren(...items);
  }

  function renderCoach() {
    coach.classList.toggle("closed", !coachOpen);
    if (!advice) { coach.replaceChildren(); return; }
    if (!coachOpen) {
      coach.replaceChildren(button("🤖 Ask Pip", () => { coachOpen = true; renderCoach(); }, { cls: "primary" }));
      return;
    }
    coach.replaceChildren(
      h("div.row.spread", h("b", "🤖 Pip suggests"), button("Hide", () => { coachOpen = false; renderCoach(); }, { cls: "ghost small" })),
      h("p", advice.advice),
      advice.why ? h("details", h("summary", "Why?"), h("p.muted", advice.why)) : "",
      button(advice.doLabel, () => app.followCoach(), { cls: "primary wide", disabled: app.assist.play.active }));
  }

  return {
    show(on) { root.classList.toggle("hidden", !on); },
    /** Screen height hidden behind the bottom sheet on small screens. */
    get sheetHeight() {
      return root.classList.contains("hidden") || window.innerWidth > 900 ? 0 : side.offsetHeight;
    },
    get sideWidth() {
      return root.classList.contains("hidden") || window.innerWidth <= 900 ? 0 : side.offsetWidth + 16;
    },
    render(ctx) {
      advice = app.assist.advice();
      renderTop(ctx);
      renderSide(ctx);
      renderDock(ctx);
      renderCoach();
      return advice;
    },
  };
}
