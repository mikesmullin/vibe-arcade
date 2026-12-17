// In-game tooltip that replaces the browser's native one for every [title]
// element: glossary acronyms, icon buttons and vehicle badges.
const SHOW_DELAY = 110;
const GAP = 12;

export function initTooltips() {
  const tip = document.createElement("div");
  tip.id = "tooltip";
  tip.setAttribute("role", "tooltip");
  // Fill text nodes in place: the acronym observer only watches added nodes,
  // so the tooltip's own text never gets underlined again.
  const [head, body] = ["tip-head", "tip-body"].map((cls) => {
    const el = document.createElement("div");
    el.className = cls;
    el.append(document.createTextNode(""));
    tip.append(el);
    return el;
  });
  document.body.append(tip);

  let anchor = null;
  let timer = 0;
  let frame = 0;

  /** Move title → data-tip all the way up, so no native tooltip can appear. */
  function adopt(from) {
    let found = null;
    for (let el = from; el instanceof Element; el = el.parentElement) {
      if (el.title) {
        el.dataset.tip = el.title;
        // icon-only buttons were named by their title; keep that name
        if (el.matches("button") && !el.hasAttribute("aria-label")) el.setAttribute("aria-label", el.title);
        el.removeAttribute("title");
      }
      if (el.dataset.tip) found ??= el;
    }
    return found;
  }

  function split(el) {
    const text = el.dataset.tip;
    if (!el.classList.contains("abbr")) return ["", text];
    const term = el.textContent;
    // "Monthly Recurring Revenue — …" reads better with the expansion up top
    const m = text.match(/^([^—:.]{8,40}) — (.+)$/);
    return m ? [`${term} · ${m[1]}`, m[2][0].toUpperCase() + m[2].slice(1)] : [term, text];
  }

  function place() {
    const a = anchor.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const centre = a.left + a.width / 2;
    const x = Math.max(8, Math.min(window.innerWidth - w - 8, centre - w / 2));
    const below = a.top - h - GAP < 8;
    tip.style.left = `${x}px`;
    tip.style.top = `${below ? a.bottom + GAP : a.top - h - GAP}px`;
    tip.style.setProperty("--arrow", `${Math.max(14, Math.min(w - 14, centre - x))}px`);
    tip.classList.toggle("below", below);
  }

  // follow moving anchors (3D labels) and close when a re-render removes them
  function track() {
    if (!anchor?.isConnected || !anchor.getClientRects().length) return hide();
    place();
    frame = requestAnimationFrame(track);
  }

  function show(el) {
    if (el === anchor) return;
    hide();
    anchor = el;
    timer = setTimeout(() => {
      const [title, text] = split(el);
      head.firstChild.nodeValue = title;
      head.hidden = !title;
      body.firstChild.nodeValue = text;
      tip.classList.add("on");
      track();
    }, SHOW_DELAY);
  }

  function hide() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    anchor = null;
    tip.classList.remove("on");
  }

  document.addEventListener("pointerover", (e) => {
    const el = adopt(e.target);
    if (el) show(el); else hide();
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.matches(":focus-visible")) return;
    const el = adopt(e.target);
    if (el) show(el);
  });
  document.addEventListener("focusout", hide);
  document.documentElement.addEventListener("pointerleave", hide);
  // touch has no hover: a tap on an acronym keeps the tooltip up until the next tap
  document.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch") hide(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
}
