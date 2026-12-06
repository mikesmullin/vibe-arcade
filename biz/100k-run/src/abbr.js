// ============================================================
// Hover glossary — financial/accounting acronyms
// Wraps acronym tokens in any text with <span class="abbr"
// title="…"> so hovering explains them. A MutationObserver
// keeps up with dynamically rendered UI (logs, modals, coach,
// debrief), so every surface gets it for free.
// ============================================================
const TERMS = [
  ["CAC:LTV", "Acquisition efficiency: dollars of lifetime value returned per acquisition dollar. Rule of thumb ≥ 3:1 — below that, growth destroys value."],
  ["MRR", "Monthly Recurring Revenue — subscription-style revenue collected every month. This run's target: $100K MRR by month 24."],
  ["CAC", "Customer Acquisition Cost — sales + marketing spend ÷ customers won. Watch payback: CAC ÷ (price × margin) in months."],
  ["LTV", "Life-Time Value — gross profit one customer produces before churning: (price × margin) ÷ churn rate. Healthy: LTV ≥ 3 × CAC."],
  ["TAM", "Total Addressable Market — every plausible buyer, top-down. '0.001% of a $48B market' quotes this. It is bait, not a plan."],
  ["SAM", "Serviceable Addressable Market — the part of TAM your product and channels can actually serve, bottom-up: buyers × price."],
  ["SOM", "Serviceable Obtainable Market — the slice of SAM you can realistically capture in your time horizon. '$100K/mo?' is a SOM question."],
  ["P&L", "Profit & Loss — the month's income statement: revenue − gross costs − burn, and what's left in the bank."],
];
const DICT = Object.fromEntries(TERMS);
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp(
  "(?<![A-Za-z0-9])(" + TERMS.map(([t]) => escRe(t)).join("|") + ")(?![A-Za-z0-9])",
  "g",
);

const SKIP = ".abbr, script, style, input, textarea, option, title";

function wrapNode(node) {
  const text = node.nodeValue;
  RE.lastIndex = 0;
  if (!RE.test(text)) return;
  RE.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0, m;
  while ((m = RE.exec(text))) {
    if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
    const span = document.createElement("span");
    span.className = "abbr";
    span.textContent = m[0];
    span.title = DICT[m[0]];
    frag.appendChild(span);
    last = m.index + m[0].length;
  }
  if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
  node.parentNode.replaceChild(frag, node);
}

function tidyWithin(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      return n.parentElement && n.parentElement.closest(SKIP)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(wrapNode);
}

// ---------- observer ----------
let queue = new Set();
let scheduled = false;
function flush() {
  // synchronous drain (rAF pauses in background tabs); guard against
  // re-entrant mutations from our own wrapping
  let guard = 0;
  while (queue.size && guard++ < 10) {
    const nodes = [...queue];
    queue.clear();
    for (const n of nodes) {
      if (!n.isConnected) continue;
      if (n.nodeType === Node.TEXT_NODE) {
        if (!n.parentElement || !n.parentElement.closest(SKIP)) wrapNode(n);
      } else if (n.nodeType === Node.ELEMENT_NODE) {
        if (n.matches(SKIP)) continue;
        tidyWithin(n);
      }
    }
  }
}
const mo = new MutationObserver((muts) => {
  for (const m of muts) for (const n of m.addedNodes) queue.add(n);
  if (!scheduled) {
    scheduled = true;
    try { flush(); } finally { scheduled = false; }
  }
});

export function initAbbr() {
  tidyWithin(document.body);
  mo.observe(document.body, { childList: true, subtree: true });
}