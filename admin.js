// The admin page: the usage log (docs/USAGE_LOG.md in the apps' repository), from /api/admin/usage. Riders type
// their names themselves, so everything goes in as text, never as HTML.
"use strict";

const $ = (id) => document.getElementById(id);
const PROBLEMS = {
  setup: "The admin page isn't set up yet.",
  denied: "That Vercel account has no access to this page.",
  again: "That sign-in took too long or was started elsewhere. Please sign in again.",
  vercel: "Vercel didn't complete the sign-in. Please try again.",
};
const APPS = [["Android", "android"], ["iPhone", "iphone"]];
const SVG = "http://www.w3.org/2000/svg";
const DAY = 86400000;
let data = null, newest = {};

function el(tag, attrs, ...children) {
  const e = document.createElement(tag);
  fill(e, attrs, children);
  return e;
}
function svg(tag, attrs, ...children) {
  const e = document.createElementNS(SVG, tag);
  fill(e, attrs, children);
  return e;
}
function fill(e, attrs, children) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "tip") tip(e, v);
    else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
}
const count = (n) => Math.round(n).toLocaleString("en-IN");
const plural = (n, one, many) => `${count(n)} ${n === 1 ? one : many || one + "s"}`;
// days are the riders' own dates, without a time: handled as UTC throughout
const at = (day) => Date.parse(day + "T00:00:00Z");
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const nice = (ms, year) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year && { year: "numeric" }), timeZone: "UTC" });
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
const group = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };

/* the tooltip, for the pointer and the keyboard */
function tip(e, content) {
  const box = $("tip");
  const place = (x, y) => {
    box.style.left = Math.max(8, Math.min(x + 14, innerWidth - box.offsetWidth - 8)) + "px";
    box.style.top = (y + 16 + box.offsetHeight > innerHeight ? y - box.offsetHeight - 10 : y + 16) + "px";
  };
  const show = () => { box.replaceChildren(...content()); box.hidden = false; };
  e.addEventListener("pointerenter", (p) => { show(); place(p.clientX, p.clientY); });
  e.addEventListener("pointermove", (p) => place(p.clientX, p.clientY));
  e.addEventListener("pointerleave", () => { box.hidden = true; });
  e.addEventListener("focus", () => { show(); const r = e.getBoundingClientRect(); place(r.left + r.width / 2, r.top + 20); });
  e.addEventListener("blur", () => { box.hidden = true; });
}
const split = (n) => APPS.filter(([, c]) => n[c] !== undefined).map(([name, c]) => el("div", {}, el("i", { class: c }), el("strong", {}, count(n[c])), name));

/* ------------------------------------------------------------------ what is shown */

function picked() {
  const f = new FormData($("filters"));
  return { period: Number(f.get("period")), app: f.get("app"), debug: f.has("debug") };
}

/** The phones and days the filters leave: everything on the page is worked out from these. */
function slice() {
  const { period, app, debug } = picked();
  const isDebug = (p) => / debug$/.test(p.version);
  const from = period ? iso(today() - (period - 1) * DAY) : "";
  const all = new Map(data.phones.filter((p) => !app || p.app === app).map((p) => [p.id, { ...p, debug: isDebug(p), n: {}, used: 0 }]));
  const days = [];
  for (const d of data.days) {
    const p = all.get(d.id);
    if (!p || d.day < from) continue;
    p.used++;
    if (p.debug && !debug) continue;
    days.push({ ...d, phone: p });
    for (const [k, v] of Object.entries(d.n)) p.n[k] = (p.n[k] || 0) + v;
  }
  const seen = [...all.values()].filter((p) => p.used);
  const phones = seen.filter((p) => debug || !p.debug);
  return { phones, days, from, period, app, hidden: seen.length - phones.length };
}

function byApp(phones, app) {
  const n = {};
  for (const [name, c] of APPS) if (!app || app === name) n[c] = phones.filter((p) => p.app === name).length;
  return n;
}

function show() {
  const s = slice();
  const view = $("view");
  $("tip").hidden = true;
  $("as-of").textContent = `Signed in as ${data.user} · Read ${new Date(data.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  const notes = [];
  if (s.hidden) {
    const b = el("button", { type: "button" }, "Count them too");
    b.addEventListener("click", () => { $("filters").elements.debug.checked = true; show(); });
    notes.push(el("p", { class: "note-line" }, `${plural(s.hidden, "phone")} with a debug build ${s.hidden === 1 ? "is" : "are"} left out. `, b));
  }
  if (data.more && (!s.from || s.from < data.days[0].day)) notes.push(el("p", { class: "note-line" }, "Only the newest 8,000 days of use are read here; the sheet has the older ones."));
  if (!s.phones.length) {
    view.replaceChildren(...notes, el("div", { class: "panel" }, el("p", { class: "empty" },
      data.phones.length ? "No phone sent anything for this choice." : "No phone has sent anything yet. Rows appear here as soon as they are in the sheet.")));
    return;
  }
  const used = features(s, (f) => !f.title.startsWith("Screen: "));
  const screens = features(s, (f) => f.title.startsWith("Screen: "));
  view.replaceChildren(...notes, tiles(s), daily(s),
    listPanel("What riders do", "Phones that did it", used, s, "wide"),
    listPanel("Screens opened", "Phones that opened it", screens, s, "wide"),
    listPanel("Switched on", "Phones with the setting on", settings(s), s, "wide"),
    listPanel("Versions", "Phones", values(s, (p) => `${p.app} ${p.version}`), s, "third"),
    listPanel("Phone models", "Phones", values(s, (p) => p.phone || "Not known"), s, "third"),
    listPanel("Bikes", "Phones", values(s, (p) => p.bike || "Not known yet"), s, "third"),
    table(s));
}

function tiles(s) {
  const sum = (k) => s.phones.reduce((t, p) => t + (p.n[k] || 0), 0);
  const split = byApp(s.phones, s.app);
  const fresh = s.phones.filter((p) => p.first >= s.from).length;
  const known = s.phones.filter((p) => newest[p.app]);
  const upToDate = known.filter((p) => p.version.split(" ")[0] === newest[p.app]).length;
  const tile = (label, figure, under) => el("div", { class: "tile" }, el("div", { class: "label" }, label), el("div", { class: "figure" }, figure), el("div", { class: "under" }, under));
  const hours = sum("connected") / 60;
  return el("div", { class: "tiles" },
    tile("Phones", count(s.phones.length), s.app ? `on ${s.app}` : `${count(split.android)} Android · ${count(split.iphone)} iPhone`),
    tile("New phones", s.period ? count(fresh) : "–", s.period ? `in ${s.period} days` : "pick a period"),
    tile("Rides recorded", count(sum("rides")), `by ${plural(s.phones.filter((p) => p.n.rides).length, "phone")}`),
    tile("Bike connected", hours < 10 ? `${hours.toFixed(1)} h` : `${count(hours)} h`, `on ${plural(s.phones.filter((p) => p.n.connected).length, "phone")}`),
    tile("On the newest version", known.length ? `${Math.round(100 * upToDate / known.length)}%` : "–",
      Object.entries(newest).filter(([a]) => !s.app || a === s.app).map(([a, v]) => `${a} ${v}`).join(" · ")));
}

/* phones a day (a week, for a long time), Android and iPhone stacked */
function daily(s) {
  const last = Math.max(today(), ...s.days.map((d) => at(d.day)));
  const first = s.from ? at(s.from) : Math.min(...s.days.map((d) => at(d.day)));
  const step = (last - first) / DAY >= 92 ? 7 : 1;
  const slots = [];
  for (let t = last - Math.floor((last - first) / DAY / step) * step * DAY; t <= last; t += step * DAY) slots.push({ t, ids: { android: new Set(), iphone: new Set() } });
  for (const d of s.days) {
    const i = slots.length - 1 - Math.floor((last - at(d.day)) / DAY / step);
    if (slots[i]) slots[i].ids[d.phone.app === "iPhone" ? "iphone" : "android"].add(d.id);
  }
  const shown = APPS.filter(([name]) => !s.app || s.app === name);
  for (const x of slots) {
    x.n = Object.fromEntries(shown.map(([, c]) => [c, x.ids[c].size]));
    x.sum = Object.values(x.n).reduce((a, b) => a + b, 0);
    x.name = step === 7 ? `${nice(x.t - 6 * DAY)} – ${nice(x.t, true)}` : nice(x.t, true);
  }
  const chart = svg("svg", { class: "chart", role: "group", "aria-label": step === 7 ? "Phones a week" : "Phones a day" });
  const draw = () => columns(chart, slots);
  new ResizeObserver(draw).observe(chart);
  return el("section", { class: "panel" },
    el("header", {}, el("h2", {}, step === 7 ? "Phones a week" : "Phones a day"), shown.length > 1 && legend()),
    chart,
    el("p", { class: "meta" }, "A phone sends a day once it is over, so the latest days still fill up."),
    el("details", { class: "day-table" }, el("summary", {}, "As a table"), el("div", { class: "scroll" }, el("table", { class: "phones" },
      el("thead", {}, el("tr", {}, el("th", {}, step === 7 ? "Week" : "Day"), shown.map(([name]) => el("th", { class: "num" }, name)))),
      el("tbody", {}, slots.slice().reverse().map((x) => el("tr", {}, el("td", {}, x.name), shown.map(([, c]) => el("td", { class: "num" }, count(x.n[c]))))))))));
}
const legend = () => el("div", { class: "legend" }, APPS.map(([name, c]) => el("span", {}, el("i", { class: c }), name)));

function columns(chart, slots) {
  const w = chart.clientWidth, h = 220, left = 34, bottom = 26, top = 10;
  if (!w) return;
  const peak = Math.max(1, ...slots.map((x) => x.sum));
  const unit = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4, 1e5].find((u) => peak / u <= 4);
  const max = Math.ceil(peak / unit) * unit;
  const y = (v) => top + (h - top - bottom) * (1 - v / max);
  const band = (w - left) / slots.length, bar = Math.max(1.5, Math.min(24, band * 0.7));
  const parts = [];
  for (let v = 0; v <= max; v += unit) {
    parts.push(svg("line", { class: v ? "grid" : "base", x1: left, x2: w, y1: y(v), y2: y(v) }), svg("text", { x: left - 8, y: y(v) + 4, "text-anchor": "end" }, count(v)));
  }
  const every = Math.max(1, Math.ceil(slots.length / Math.max(2, Math.floor((w - left) / 76))));
  slots.forEach((x, i) => {
    const cx = left + band * (i + 0.5), x0 = cx - bar / 2;
    let below = 0;
    const present = APPS.map(([, c]) => c).filter((c) => x.n[c]);
    present.forEach((c, j) => {
      const y1 = y(below + x.n[c]), y0 = y(below) - (j ? 2 : 0), r = Math.min(4, bar / 2, Math.max(0, y0 - y1));
      below += x.n[c];
      parts.push(j === present.length - 1
        ? svg("path", { class: c[0], d: `M${x0} ${y0}V${y1 + r}q0 ${-r} ${r} ${-r}H${x0 + bar - r}q${r} 0 ${r} ${r}V${y0}Z` })
        : svg("rect", { class: c[0], x: x0, y: y1, width: bar, height: Math.max(0, y0 - y1) }));
    });
    if ((slots.length - 1 - i) % every === 0) {
      const end = i === slots.length - 1;
      parts.push(svg("text", { x: end ? w : cx, y: h - 6, "text-anchor": end ? "end" : "middle" }, nice(x.t)));
    }
    parts.push(svg("rect", { class: "hit", x: left + band * i, y: top, width: band, height: h - top - bottom, tabindex: "0", role: "img",
      "aria-label": `${x.name}: ${plural(x.sum, "phone")}`, tip: () => [el("b", {}, x.name), ...split(x.n)] }));
  });
  chart.setAttribute("viewBox", `0 0 ${w} ${h}`);
  chart.replaceChildren(...parts);
}

/* ranked lists: how many phones, Android and iPhone in one bar */
function features(s, which) {
  return data.features.filter(which).filter((f) => !s.app || f.app === "both" || f.app === s.app).map((f) => {
    const phones = s.phones.filter((p) => p.n[f.key]);
    const minutes = f.title.endsWith(" (min)");
    const sum = phones.reduce((t, p) => t + p.n[f.key], 0);
    return { title: f.title.replace(/^Screen: /, "").replace(/ \(min\)$/, "").replace(/^./, (c) => c.toUpperCase()), only: f.app === "both" ? "" : f.app, phones,
      extra: minutes ? `${(sum / 60).toFixed(1)} hours in all` : `${plural(sum, "time")} in all` };
  });
}
const settings = (s) => data.settings.filter((f) => !s.app || f.app === "both" || f.app === s.app)
  .map((f) => ({ title: f.title, only: f.app === "both" ? "" : f.app, phones: s.phones.filter((p) => p.on.includes(f.key)) }));
const values = (s, of) => [...group(s.phones, of)].map(([title, phones]) => ({ title, phones }));

function listPanel(title, about, rows, s, size) {
  const some = rows.filter((r) => r.phones.length).sort((a, b) => b.phones.length - a.phones.length || a.title.localeCompare(b.title));
  const none = rows.filter((r) => !r.phones.length);
  const most = some.length ? some[0].phones.length : 1;
  const list = el("ol", { class: "bars" }, some.map((r) => {
    const n = byApp(r.phones, r.only || s.app);
    const base = r.only ? s.phones.filter((p) => p.app === r.only).length : s.phones.length;
    return el("li", { tabindex: "0", tip: () => [el("b", {}, r.title), ...split(n), el("div", {}, `${Math.round(100 * r.phones.length / base)}% of the ${r.only ? r.only + " " : ""}phones`), r.extra && el("div", {}, r.extra)].filter(Boolean) },
      el("span", { class: "what" }, r.title),
      el("span", { class: "track", "aria-hidden": "true" }, APPS.filter(([, c]) => n[c]).map(([, c]) => el("i", { class: c, style: `width:${100 * n[c] / most}%` }))),
      el("span", { class: "n" }, count(r.phones.length)));
  }));
  return el("section", { class: `panel ${size}` }, el("header", {}, el("h2", {}, title), el("p", { class: "meta" }, about)),
    some.length ? list : el("p", { class: "empty" }, "Nothing in this period."),
    none.length > 0 && el("p", { class: "unused" }, el("strong", {}, "Nobody: "), none.map((r) => r.title + (r.only && !s.app ? ` (${r.only})` : "")).join(", ")));
}

function table(s) {
  const titles = new Map(data.features.map((f) => [f.key, f.title]));
  const names = new Map(data.settings.map((f) => [f.key, f.title]));
  const rows = s.phones.slice().sort((a, b) => b.last.localeCompare(a.last) || b.used - a.used).flatMap((p) => {
    const open = el("button", { class: "open", type: "button", "aria-expanded": "false" }, el("strong", {}, p.name || p.phone || "Unnamed phone"), p.name && el("small", {}, p.phone));
    const row = el("tr", { class: "row" }, el("td", {}, open), el("td", {}, `${p.app} ${p.version}`), el("td", {}, p.system), el("td", {}, p.bike || "–"),
      el("td", {}, nice(at(p.last), true)), el("td", { class: "num" }, count(p.used)), el("td", { class: "num" }, count(p.n.rides || 0)),
      el("td", { class: "num" }, ((p.n.connected || 0) / 60).toFixed(1)));
    const did = Object.entries(p.n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${titles.get(k) || k}: ${count(v)}`).join(" · ");
    const detail = el("tr", { hidden: true }, el("td", { colspan: "8" }, el("div", { class: "detail" },
      el("div", {}, el("h3", {}, "Used"), did || "Nothing in this period"),
      el("div", {}, el("h3", {}, "Switched on"), p.on.map((k) => names.get(k)).join(" · ") || "Nothing"),
      el("div", {}, `First used ${nice(at(p.first), true)}`))));
    row.addEventListener("click", () => { detail.hidden = !detail.hidden; open.setAttribute("aria-expanded", String(!detail.hidden)); });
    return [row, detail];
  });
  return el("section", { class: "panel" }, el("header", {}, el("h2", {}, "Every phone"), el("p", { class: "meta" }, "Tap one for what it used")),
    el("div", { class: "scroll" }, el("table", { class: "phones" },
      el("thead", {}, el("tr", {}, ["Phone", "App", "System", "Bike", "Last used"].map((t) => el("th", {}, t)), ["Days", "Rides", "Hours connected"].map((t) => el("th", { class: "num" }, t)))),
      el("tbody", {}, rows))));
}

/* ------------------------------------------------------------------ signing in and loading */

function gate(text, { login = false, retry = false } = {}) {
  $("gate").hidden = false;
  $("board").hidden = $("actions").hidden = true;
  $("gate-text").textContent = text;
  $("login").hidden = !login;
  $("retry").hidden = !retry;
}

async function load(fresh) {
  const again = data !== null;
  $("board").setAttribute("aria-busy", "true");
  $("refresh").disabled = true;
  try {
    const r = await fetch("/api/admin/usage" + (fresh ? "?fresh=1" : ""), { cache: "no-store" });
    const body = await r.json().catch(() => ({}));
    if (r.status === 401) return gate(PROBLEMS[new URLSearchParams(location.search).get("problem")] || "Who uses Dashology, and what for. Only for its owner.", { login: true });
    if (!r.ok) {
      const text = body.missing ? `${PROBLEMS.setup} Missing in Vercel's environment variables: ${body.missing.join(", ")}.` : body.error || "Something went wrong.";
      if (again) { $("as-of").textContent = text; return; }
      return gate(text, { retry: true });
    }
    data = body;
    if (location.search) history.replaceState(null, "", location.pathname);
    if (/^https:\/\/docs\.google\.com\//.test(data.sheet)) $("sheet").href = data.sheet;
    $("sheet").hidden = !$("sheet").href;
    $("gate").hidden = true;
    $("board").hidden = $("actions").hidden = false;
    show();
  } catch {
    if (again) $("as-of").textContent = "No answer just now. These are the numbers from before.";
    else gate("The page couldn't be reached. Check the internet connection.", { retry: true });
  } finally {
    $("board").removeAttribute("aria-busy");
    $("refresh").disabled = false;
  }
}

async function versions() {
  await Promise.all([["Android", "/changelog.json"], ["iPhone", "/changelog-ios.json"]].map(async ([app, file]) => {
    try { newest[app] = (await (await fetch(file)).json()).versions[0].version; } catch { /* the tile shows a dash */ }
  }));
  if (data) show();
}

$("filters").addEventListener("change", () => data && show());
$("filters").addEventListener("submit", (e) => e.preventDefault());
$("refresh").addEventListener("click", () => load(true));
$("retry").addEventListener("click", () => load());
$("logout").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
  data = null;
  $("view").replaceChildren();
  gate("Signed out.", { login: true });
});
versions();
load();
