// DOM helpers, toasts and the modal host.
import { sfx } from "../audio/sfx.js";

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** h("div.card", { onclick }, child, "text", …) */
export function h(spec, props, ...children) {
  const [tag, ...classes] = spec.split(".");
  const el = document.createElement(tag || "div");
  if (classes.length) el.className = classes.join(" ");
  if (props && (props.constructor !== Object)) { children.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === "html") el.innerHTML = v;
    else if (k === "class") el.className += ` ${v}`;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c);
  return el;
}

export function button(label, onclick, { cls = "", disabled = false, title, id } = {}) {
  return h("button.btn", {
    class: cls, disabled, title, id, type: "button",
    onclick: () => { sfx("click"); onclick(); },
    onmouseenter: () => sfx("hover"),
  }, ...[label].flat());
}

export const clearToasts = () => $("#toasts").replaceChildren();

export function toast(msg, kind = "") {
  if (!msg) return;
  const root = $("#toasts");
  if ([...root.children].some((el) => el.textContent === msg)) return;
  const el = h("div.toast", { class: kind }, msg);
  root.append(el);
  while (root.children.length > 3) root.firstChild.remove();
  setTimeout(() => el.classList.add("out"), 3800);
  setTimeout(() => el.remove(), 4300);
}

export function modal({ title, body, actions = [], wide = false, dismiss = true }) {
  const root = $("#modal-root");
  const card = h("div.modal.panel", { class: wide ? "wide" : "", role: "dialog", "aria-modal": "true" },
    h("h2", title), h("div.modal-body", ...[body].flat()), h("div.row.end", ...actions));
  root.replaceChildren(card);
  root.classList.remove("hidden");
  root.onpointerdown = (e) => { if (dismiss && e.target === root) closeModal(); };
  card.querySelector("button.primary:not(:disabled)")?.focus();
  return card;
}

export function closeModal() {
  const root = $("#modal-root");
  root.classList.add("hidden");
  root.replaceChildren();
}
export const modalOpen = () => !$("#modal-root").classList.contains("hidden");
