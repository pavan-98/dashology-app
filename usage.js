// The usage log as a page. Riders type their names themselves, so everything goes in as text, never as HTML.
"use strict";

const $ = (id) => document.getElementById(id);
const APPS = [["Android", "android"], ["iPhone", "iphone"]];
const SVG = "http://www.w3.org/2000/svg";
const DAY = 86400000;
const VIEWS = [
  ["overview", "Overview", "M4 20V11M10 20V4M16 20v-7M21 20H3"],
  ["downloads", "Downloads", "M12 4v11M7 11l5 5 5-5M4 20h16"],
  ["features", "Features", "M4 6h16M4 12h10M4 18h6"],
  ["riders", "Riders", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6"],
  ["devices", "Devices", "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2"],
];
// what a counter belongs to; one that is not here yet still shows, without it
const AREAS = {
  "On the road": "connected maps routes googlemaps bikestart helmetstart",
  Navigation: "search pin saveplace routeoffline routeonline region saveroute savedroute findbike",
  Rides: "rides cards export rename deleteride",
  Bike: "logbook bikesettings profile shiftlamp",
  App: "opens backups restore bugreport kmsense coffee whatsnew planned privacy update",
};
const AREA = Object.fromEntries(Object.entries(AREAS).flatMap(([a, keys]) => keys.split(" ").map((k) => [k, a])));
const REACH = [["all", "All", () => true], ["popular", "Popular", (r) => r >= 0.5], ["some", "Some riders", (r) => r >= 0.1 && r < 0.5],
  ["rare", "Rare", (r) => r > 0 && r < 0.1], ["never", "Never used", (r) => r === 0]];

const REPO = "pavan-98/dashology-app";
let data = null, newest = {}, files = null, asking = false;
const state = { period: 30, app: "", debug: false, metric: "riders", kind: "do", reach: "all", find: "", rider: "", sort: "last" };
try { Object.assign(state, JSON.parse(localStorage.getItem("usage") || "{}")); } catch { /* as it starts */ }
function remember() {
  try { localStorage.setItem("usage", JSON.stringify({ period: state.period, app: state.app, debug: state.debug })); } catch { /* not kept */ }
}

function el(tag, attrs, ...children) { return fill(document.createElement(tag), attrs, children); }
function svg(tag, attrs, ...children) { return fill(document.createElementNS(SVG, tag), attrs, children); }
function fill(e, attrs, children) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "tip") tip(e, v);
    else if (k === "click") e.addEventListener("click", v);
    else if (v !== undefined && v !== false && v !== null) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false && c !== ""));
  return e;
}
const count = (n) => Math.round(n).toLocaleString("en-IN");
const hours = (min) => (min < 600 ? (min / 60).toFixed(1).replace(/\.0$/, "") : count(min / 60));
const plural = (n, one, many) => `${count(n)} ${n === 1 ? one : many || one + "s"}`;
// days are the riders' own dates, without a time: handled as UTC throughout
const at = (day) => Date.parse(day + "T00:00:00Z");
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const nice = (ms, year) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year && { year: "numeric" }), timeZone: "UTC" });
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
function ago(day) {
  const n = Math.round((today() - at(day)) / DAY);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 14 ? `${n} days ago` : nice(at(day), n > 300);
}
const css = (app) => (app === "iPhone" ? "iphone" : "android");
const number = (version) => version.split(" ")[0];
const isOld = (p) => Boolean(newest[p.app]) && newer(newest[p.app], number(p.version));
function newer(a, b) {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  const i = x.findIndex((v, j) => v !== (y[j] || 0));
  return i >= 0 && x[i] > (y[i] || 0);
}
const called = (p) => p.name || `${p.phone || "Unnamed phone"} · ${p.id.slice(-4)}`;

/* the tooltip, for the pointer and the keyboard */
function tip(e, content) {
  const box = $("tip");
  const place = (x, y) => {
    box.style.left = Math.max(8, Math.min(x + 14, innerWidth - box.offsetWidth - 8)) + "px";
    box.style.top = (y + 16 + box.offsetHeight > innerHeight ? y - box.offsetHeight - 10 : y + 16) + "px";
  };
  const show = () => { box.replaceChildren(...content()); box.hidden = false; };
  const hide = () => { box.hidden = true; };
  e.addEventListener("pointerenter", (p) => { show(); place(p.clientX, p.clientY); });
  e.addEventListener("pointermove", (p) => place(p.clientX, p.clientY));
  e.addEventListener("pointerleave", hide);
  e.addEventListener("focus", () => { show(); const r = e.getBoundingClientRect(); place(r.left + r.width / 2, r.top + 20); });
  e.addEventListener("blur", hide);
}

/* ------------------------------------------------------------------ what is counted */

/** The phones and their days from one date to another, inclusive, for the app and builds picked. */
function between(from, to) {
  const all = new Map(data.phones.filter((p) => !state.app || p.app === state.app).map((p) => [p.id, { ...p, debug: / debug$/.test(p.version), n: {}, days: [] }]));
  for (const d of data.days) {
    const p = all.get(d.id);
    if (!p || d.day < from || d.day > to) continue;
    p.days.push(d);
    for (const [k, v] of Object.entries(d.n)) p.n[k] = (p.n[k] || 0) + v;
  }
  const seen = [...all.values()].filter((p) => p.days.length);
  const phones = seen.filter((p) => state.debug || !p.debug);
  return { from, to, phones, hidden: seen.length - phones.length };
}

/** The period, and the same length before it when the log goes back that far. */
function scope() {
  const last = "9999-12-31";
  if (!state.period) return { ...between("", last), before: null };
  const from = today() - (state.period - 1) * DAY;
  const start = data.days.reduce((a, d) => (d.day < a ? d.day : a), last);
  const early = iso(from - state.period * DAY);
  return { ...between(iso(from), last), before: start <= early ? between(early, iso(from - DAY)) : null };
}

const sum = (phones, key) => phones.reduce((t, p) => t + (p.n[key] || 0), 0);
const METRICS = {
  riders: { label: "Active riders", unit: "rider", total: (s) => s.phones.length, slot: (p) => (p.days.length ? 1 : 0), show: count },
  fresh: { label: "New riders", unit: "new rider", total: (s) => s.phones.filter((p) => p.first >= s.from && p.first <= s.to).length, slot: (p, days) => (days.some((d) => d.day === p.first) ? 1 : 0), show: count },
  rides: { label: "Rides recorded", unit: "ride", total: (s) => sum(s.phones, "rides"), slot: (p, days) => days.reduce((t, d) => t + (d.n.rides || 0), 0), show: count },
  hours: { label: "Time connected", unit: "h", total: (s) => sum(s.phones, "connected"), slot: (p, days) => days.reduce((t, d) => t + (d.n.connected || 0), 0) / 60, show: hours },
};

/** Counters or settings, each with who used it: `reach` is the share of the phones whose app has it. */
function features(s, kind) {
  const list = kind === "set" ? data.settings : data.features.filter((f) => f.title.startsWith("Screen: ") === (kind === "see"));
  const using = (scope, f) => scope.phones.filter((p) => (kind === "set" ? p.on.includes(f.key) : p.n[f.key]));
  return list.filter((f) => !state.app || f.app === "both" || f.app === state.app).map((f) => {
    const only = f.app === "both" ? "" : f.app;
    const base = only ? s.phones.filter((p) => p.app === only).length : s.phones.length;
    const phones = using(s, f);
    return {
      key: f.key, only, base, phones, kind, reach: base ? phones.length / base : 0, minutes: / \(min\)$/.test(f.title), times: kind === "set" ? null : sum(phones, f.key),
      change: s.before && kind !== "set" ? phones.length - using(s.before, f).length : null,
      title: f.title.replace(/^Screen: /, "").replace(/ \(min\)$/, "").replace(/^./, (c) => c.toUpperCase()), area: kind === "do" ? AREA[f.key] || "" : "",
    };
  }).sort((a, b) => b.reach - a.reach || b.times - a.times || a.title.localeCompare(b.title));
}
const amount = (f, n = f.times) => (f.minutes ? `${hours(n)} h` : count(n));

/* ------------------------------------------------------------------ pieces */

const box = (size, title, about, ...body) => el("section", { class: `box ${size}` }, title && el("header", {}, el("h2", {}, title), typeof about === "string" ? el("p", { class: "about" }, about) : about), body);
const go = (label, view, change) => el("button", { type: "button", class: "link", click: () => { Object.assign(state, change); location.hash = view; if (view === current()) show(); } }, label);
const legend = () => !state.app && el("div", { class: "legend" }, APPS.map(([name, c]) => el("span", {}, el("i", { class: c }), name)));
const perApp = (phones) => APPS.map(([name, c]) => [name, c, phones.filter((p) => p.app === name).length]).filter((x) => x[2]);
function meter(phones, base) {
  return el("span", { class: "meter", "aria-hidden": "true" }, perApp(phones).map(([, c, n]) => el("i", { class: c, style: `width:${100 * n / base}%` })));
}
const splitTip = (title, phones, base) => () => [el("b", {}, title), ...perApp(phones).map(([name, c, n]) => el("div", {}, el("i", { class: c }), el("strong", {}, count(n)), name)), el("div", {}, `${Math.round(100 * phones.length / base)}% of ${count(base)}`)];

function bars(items) {
  return el("ul", { class: "rows" }, items.map((r) => el("li", { class: "row-main", tip: splitTip(r.title, r.phones, r.base) },
    el("span", { class: "what" }, r.title, r.only && !state.app && el("small", {}, r.only)),
    el("span", { class: "many" }, el("b", {}, count(r.phones.length)), ` of ${count(r.base)}`), meter(r.phones, r.base))));
}
const face = (p) => el("span", { class: "face", "aria-hidden": "true" }, [...(p.name || p.phone || "?")][0].toUpperCase(), el("i", { class: css(p.app) }));

/** The last 30 days, or as many as asked for, a cell each: used, and stronger with the bike connected. */
function strip(p, n) {
  const byDay = new Map(p.days.map((d) => [d.day, d.n]));
  return el("span", { class: "strip", role: "img", "aria-label": `Used on ${plural(p.days.length, "day")}` }, Array.from({ length: n }, (_, i) => {
    const d = byDay.get(iso(today() - (n - 1 - i) * DAY));
    return el("i", { class: d ? css(p.app) + (d.connected ? "" : " light") : false });
  }));
}

function riderRow(p, short) {
  const did = [p.n.rides && plural(p.n.rides, "ride"), p.n.connected && `${hours(p.n.connected)} h connected`].filter(Boolean).join(" · ") || plural(p.n.opens || 0, "time") + " opened";
  const version = el("div", { class: isOld(p) ? "under old" : "under" }, `${p.app} ${p.version}${isOld(p) ? " · old" : ""}`);
  return el("li", {}, el("button", { type: "button", click: () => openRider(p.id) }, face(p),
    el("span", {}, el("div", { class: "name" }, called(p)), el("div", { class: "under" }, short ? did : [p.name && p.phone, p.bike || "no bike yet"].filter(Boolean).join(" · "))),
    short ? el("span", { class: "under" }, ago(p.last)) : [
      el("span", { class: "drop" }, version), strip(p, 30),
      el("span", { class: "num drop" }, count(p.n.rides || 0), el("small", {}, "rides")), el("span", { class: "num drop" }, `${hours(p.n.connected || 0)} h`, el("small", {}, "connected")),
      el("span", { class: "num" }, ago(p.last), el("small", {}, plural(p.days.length, "day")))]));
}

/* columns a day (a week, for a long time), Android and iPhone stacked */
function chart(s, metric, size) {
  const m = typeof metric === "string" ? METRICS[metric] : metric;
  const days = s.phones.flatMap((p) => p.days);
  const last = Math.max(today(), ...days.map((d) => at(d.day)));
  const first = Math.min(s.from ? at(s.from) : last - 6 * DAY, ...days.map((d) => at(d.day)));
  const step = (last - first) / DAY >= 92 ? 7 : 1;
  const total = Math.floor((last - first) / DAY / step) + 1;
  const slots = Array.from({ length: total }, (_, i) => {
    const t = last - (total - 1 - i) * step * DAY;
    return { t, n: {}, sum: 0, name: step === 7 ? `${nice(t - 6 * DAY)} – ${nice(t, true)}` : nice(t, true) };
  });
  const shown = APPS.filter(([name]) => !state.app || state.app === name);
  for (const [, c] of shown) for (const x of slots) x.n[c] = 0;
  for (const p of s.phones) {
    const mine = new Map();
    for (const d of p.days) {
      const i = total - 1 - Math.floor((last - at(d.day)) / DAY / step);
      if (!mine.has(i)) mine.set(i, []);
      mine.get(i).push(d);
    }
    for (const [i, d] of mine) { const v = m.slot(p, d); slots[i].n[css(p.app)] += v; slots[i].sum += v; }
  }
  const say = (v) => (m.unit === "h" ? `${Math.round(v * 10) / 10}` : count(v));
  const e = plot(slots, shown, m, say, size);
  const table = !size && el("details", { class: "day-table" }, el("summary", {}, "As a table"), el("div", {}, el("table", {},
    el("thead", {}, el("tr", {}, el("th", {}, step === 7 ? "Week" : "Day"), shown.map(([name]) => el("th", {}, name)))),
    el("tbody", {}, slots.slice().reverse().map((x) => el("tr", {}, el("td", {}, x.name), shown.map(([, c]) => el("td", {}, say(x.n[c])))))))));
  return { e, table, step };
}

function plot(slots, shown, m, say, size) {
  const e = svg("svg", { class: "chart" + (size ? " " + size : ""), role: "group", "aria-label": m.label });
  new ResizeObserver(() => columns(e, slots, shown, m, say)).observe(e);
  return e;
}

function columns(e, slots, shown, m, say) {
  const w = e.clientWidth, h = e.clientHeight, left = 34, bottom = 26, top = 10;
  if (!w) return;
  const peak = Math.max(m.unit === "h" ? 0.5 : 1, ...slots.map((x) => x.sum));
  const lines = h < 160 ? 2 : 4;
  const unit = [...(m.unit === "h" ? [0.25, 0.5] : []), 1, 2, 5, 10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 1e5, 1e6].find((u) => peak / u <= lines);
  const max = Math.ceil(peak / unit) * unit;
  const y = (v) => top + (h - top - bottom) * (1 - v / max);
  const band = (w - left) / slots.length, bar = Math.max(1.5, Math.min(24, band * 0.68));
  const parts = [];
  for (let v = 0; v <= max + 1e-9; v += unit) {
    parts.push(svg("line", { class: v ? "grid" : "base", x1: left, x2: w, y1: y(v), y2: y(v) }), svg("text", { x: left - 8, y: y(v) + 4, "text-anchor": "end" }, v % 1 ? String(v) : count(v)));
  }
  const every = Math.max(1, Math.ceil(slots.length / Math.max(2, Math.floor((w - left) / 76))));
  slots.forEach((x, i) => {
    const cx = left + band * (i + 0.5), x0 = cx - bar / 2;
    const present = shown.map(([, c]) => c).filter((c) => x.n[c] > 0);
    let below = 0;
    present.forEach((c, j) => {
      const y1 = y(below + x.n[c]), y0 = Math.max(y1, y(below) - (j ? 2 : 0)), r = Math.min(4, bar / 2, y0 - y1);
      below += x.n[c];
      const d = j === present.length - 1 ? `M${x0} ${y0}V${y1 + r}q0 ${-r} ${r} ${-r}H${x0 + bar - r}q${r} 0 ${r} ${r}V${y0}Z` : `M${x0} ${y0}V${y1}H${x0 + bar}V${y0}Z`;
      parts.push(svg("path", { class: c[0], d }));
    });
    if ((slots.length - 1 - i) % every === 0) {
      const end = i === slots.length - 1 && band < 60;
      parts.push(svg("text", { x: end ? w : cx, y: h - 6, "text-anchor": end ? "end" : "middle" }, nice(x.t)));
    }
    parts.push(svg("rect", { class: "hit", x: left + band * i, y: top, width: band, height: h - top - bottom, tabindex: "0", role: "img",
      "aria-label": `${x.name}: ${say(x.sum)} ${m.unit}`,
      tip: () => [el("b", {}, x.name), ...shown.map(([name, c]) => el("div", {}, el("i", { class: c }), el("strong", {}, say(x.n[c]) + (m.unit === "h" ? " h" : "")), name)), x.more && el("div", {}, x.more)].filter(Boolean) }));
  });
  e.setAttribute("viewBox", `0 0 ${w} ${h}`);
  e.replaceChildren(...parts);
}

/* ------------------------------------------------------------------ the views */

function overview(s) {
  const m = METRICS[state.metric];
  const figure = (key) => {
    const f = METRICS[key], now = f.total(s), was = s.before && f.total(s.before);
    const diff = was === null ? 0 : now - was;
    const delta = !state.period ? "since the start" : was === null ? `in ${state.period} days` : null;
    return el("button", { type: "button", class: "figure", "aria-pressed": String(state.metric === key), click: () => { state.metric = key; show(); } },
      el("span", { class: "label" }, f.label), el("span", { class: "value" }, f.show(now), f.unit === "h" && el("small", {}, "h")),
      delta ? el("span", { class: "delta" }, delta)
        : el("span", { class: `delta ${diff > 0 ? "up" : diff < 0 ? "down" : ""}` }, el("b", {}, diff ? `${diff > 0 ? "▲" : "▼"} ${f.show(Math.abs(diff))}${f.unit === "h" ? " h" : ""}` : "Same"), ` ${diff ? "vs" : "as"} ${state.period} days before`));
  };
  const c = chart(s, state.metric);
  const doing = features(s, "do").filter((f) => f.key !== "opens"), seeing = features(s, "see");
  const none = [...doing, ...seeing].filter((f) => !f.phones.length);
  const rare = doing.filter((f) => f.phones.length).slice(-6).reverse();
  const recent = s.phones.slice().sort((a, b) => b.last.localeCompare(a.last) || (b.n.connected || 0) - (a.n.connected || 0));
  const stale = s.phones.filter(isOld);
  return [
    box("all", null, null, el("div", { class: "figures" }, Object.keys(METRICS).map(figure)),
      el("div", { class: "chart-head" }, el("span", {}, `${m.label} ${c.step === 7 ? "a week" : "a day"}${m.unit === "h" ? ", hours" : ""}`), legend()), c.e, c.table),
    el("div", { class: "pair" },
      box("", "Most used", go("All features", "features", { kind: "do", reach: "all", find: "" }), bars(doing.filter((f) => f.phones.length).slice(0, 6))),
      box("", "Up to date", go("Versions", "devices", {}),
        bars(APPS.filter(([a]) => newest[a] && s.phones.some((p) => p.app === a)).map(([a]) => {
          const mine = s.phones.filter((p) => p.app === a);
          return { title: `${a} ${newest[a]}`, phones: mine.filter((p) => !isOld(p)), base: mine.length };
        })),
        el("p", { class: "about" }, stale.length ? `${plural(stale.length, "rider")} on an older version.` : "Everyone has the newest version."))),
    el("div", { class: "pair" },
      box("", "Not used by anyone", none.length > 0 && go("See them", "features", { kind: "do", reach: "never", find: "" }),
        none.length ? el("div", { class: "never" }, none.slice(0, 12).map((f) => el("span", {}, f.kind === "see" ? `${f.title} (screen)` : f.title)), none.length > 12 && el("span", {}, `and ${none.length - 12} more`))
          : el("p", { class: "empty" }, "Everything was used by someone.")),
      s.phones.length > 4 && rare.length > 0 && box("", "Used by the fewest", "", bars(rare))),
    box("all", "Last seen", go("All riders", "riders", {}), el("ul", { class: "riders short" }, recent.slice(0, 6).map((p) => riderRow(p, true)))),
  ];
}

function featureView(s) {
  const all = features(s, state.kind);
  const list = el("div", {});
  const chips = el("div", { class: "reach", role: "group", "aria-label": "How many riders" });
  const draw = () => {
    const found = all.filter((f) => `${f.title} ${f.area}`.toLowerCase().includes(state.find.trim().toLowerCase()));
    chips.replaceChildren(...REACH.map(([key, label, test]) => el("button", { type: "button", "aria-pressed": String(state.reach === key), click: () => { state.reach = key; draw(); } },
      state.kind === "set" && key === "never" ? "Nobody" : label, el("span", {}, count(found.filter((f) => test(f.reach)).length)))));
    const rows = found.filter((f) => REACH.find((r) => r[0] === state.reach)[2](f.reach));
    list.replaceChildren(rows.length ? el("ul", { class: "rows features" }, el("li", { class: "heads" }, el("span", {}, "Feature"), el("span", {}, "Share of riders"), el("span", { class: "num" }, "Riders"),
      el("span", { class: "num drop" }, state.kind === "set" ? "" : "In all"), el("span", { class: "num drop" }, s.before && state.kind !== "set" ? "Change" : ""), el("span", {})), rows.map((f) => feature(f, s))) : el("p", { class: "empty" }, "None."));
  };
  const find = el("input", { type: "search", placeholder: "Find a feature", "aria-label": "Find a feature", value: state.find });
  find.addEventListener("input", () => { state.find = find.value; draw(); });
  draw();
  return [box("all", null, null, el("div", { class: "tools" }, segment([["do", "What riders do"], ["see", "Screens"], ["set", "Settings on"]], state.kind, (k) => { state.kind = k; show(); }), find), chips, list,
    el("p", { class: "about" }, "Tap a feature for who uses it. A feature only one app has is measured against that app's riders."))];
}

function feature(f, s) {
  const change = f.change === null ? "" : f.change ? `${f.change > 0 ? "+" : "−"}${Math.abs(f.change)}` : "same";
  const d = el("details", {}, el("summary", {},
    el("span", { class: "what" }, f.title, (f.area || (f.only && !state.app)) && el("small", {}, [f.area, f.only && !state.app && `${f.only} only`].filter(Boolean).join(" · "))),
    meter(f.phones, f.base || 1),
    el("span", { class: "num" }, el("b", {}, `${Math.round(100 * f.reach)}%`), ` ${f.phones.length} of ${f.base}`),
    el("span", { class: "num drop" }, f.times === null ? "" : amount(f)), el("span", { class: "num drop" }, change)));
  d.addEventListener("toggle", () => {
    if (!d.open || d.children.length > 1) return;
    const by = f.phones.slice().sort((a, b) => (b.n[f.key] || 0) - (a.n[f.key] || 0));
    d.append(by.length ? el("div", { class: "more" },
      el("div", {}, el("h3", {}, f.kind === "set" ? "Switched on by" : "Used by"), el("div", { class: "people" }, by.map((p) => el("button", { type: "button", click: () => openRider(p.id) }, called(p) + (f.times === null ? "" : ` · ${amount(f, p.n[f.key])}`))))),
      f.times !== null && el("div", {}, el("h3", {}, f.minutes ? "Hours over time" : "Times over time"),
        chart(s, { label: f.title, unit: f.minutes ? "h" : "time", slot: (p, days) => days.reduce((t, x) => t + (x.n[f.key] || 0), 0) / (f.minutes ? 60 : 1) }, "small").e)) : el("div", { class: "more" }, el("p", { class: "empty" }, "Nobody in this period.")));
  });
  return el("li", {}, d);
}

function riderView(s) {
  const list = el("ul", { class: "riders" });
  const sorts = { last: ["Last seen", (a, b) => b.last.localeCompare(a.last)], hours: ["Most time connected", (a, b) => (b.n.connected || 0) - (a.n.connected || 0)], rides: ["Most rides", (a, b) => (b.n.rides || 0) - (a.n.rides || 0)],
    days: ["Most days", (a, b) => b.days.length - a.days.length], first: ["Newest riders", (a, b) => b.first.localeCompare(a.first)] };
  const head = el("p", { class: "about" });
  const draw = () => {
    const q = state.rider.trim().toLowerCase();
    const found = s.phones.filter((p) => [called(p), p.phone, p.bike, p.app, p.version, p.system].join(" ").toLowerCase().includes(q)).sort(sorts[state.sort][1]);
    head.textContent = `${plural(found.length, "rider")}. The strip is the last 30 days: bright with the bike connected, dim without.`;
    list.replaceChildren(...found.map((p) => riderRow(p)));
  };
  const find = el("input", { type: "search", placeholder: "Name, phone, bike or version", "aria-label": "Find a rider", value: state.rider });
  find.addEventListener("input", () => { state.rider = find.value; draw(); });
  const sort = el("select", { "aria-label": "Sort by" }, Object.entries(sorts).map(([k, [label]]) => el("option", { value: k, selected: k === state.sort }, label)));
  sort.addEventListener("change", () => { state.sort = sort.value; draw(); });
  draw();
  return [box("all", null, null, el("div", { class: "tools" }, find, sort), head, list)];
}

function deviceView(s) {
  const by = (of) => {
    const m = new Map();
    for (const p of s.phones) { const k = of(p); m.set(k, [...(m.get(k) || []), p]); }
    return [...m].map(([title, phones]) => ({ title, phones, base: s.phones.length })).sort((a, b) => b.phones.length - a.phones.length || b.title.localeCompare(a.title, "en", { numeric: true }));
  };
  const list = (title, of, about = "") => box("", title, about, bars(by(of)));
  return [list("App versions", (p) => `${p.app} ${p.version}${isOld(p) ? "" : newest[p.app] ? " (newest)" : ""}`, legend() || ""), list("Bikes", (p) => p.bike || "Not connected yet"),
    list("Phones", (p) => p.phone || "Not known"), list("Android and iOS versions", (p) => p.system || "Not known")];
}

/** GitHub's count of every release file, asked from this browser, and the website's own count of its buttons. */
async function askDownloads() {
  asking = true;
  const site = fetch("/api/usage/downloads", { cache: "no-store" }).then(async (r) => (r.ok ? (await r.json()).days : null)).catch(() => null);
  try {
    const releases = [];
    for (let page = 1; page < 20; page++) {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" });
      if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? "GitHub has had too many questions from this connection. Try again in an hour." : "GitHub didn't answer.");
      const some = await r.json();
      releases.push(...some);
      if (some.length < 100) break;
    }
    files = { site: await site, releases: releases.filter((r) => !r.draft && /^(ios-)?v\d/.test(r.tag_name)).map((r) => {
      const of = (test) => r.assets.filter((a) => test(a.name)).reduce((t, a) => t + a.download_count, 0);
      return { app: r.tag_name.startsWith("ios-") ? "iPhone" : "Android", version: r.tag_name.replace(/^(ios-)?v/, ""), at: Date.parse(r.published_at),
        n: of((name) => /\.(apk|ipa)$/.test(name) && !name.includes("-debug")), debug: of((name) => /-debug\.apk$/.test(name)) };
    }).sort((a, b) => a.at - b.at) };
  } catch (e) {
    const text = e instanceof TypeError ? "GitHub didn't answer. Check the internet connection." : e.message;
    files = { error: text };
  }
  asking = false;
  if (data && current() === "downloads") show();
}

function downloadView() {
  if (!files) {
    if (!asking) askDownloads();
    return [box("all", null, null, el("p", { class: "empty" }, "Counting on GitHub…"))];
  }
  if (files.error) return [box("all", "No numbers", "", el("p", { class: "empty" }, files.error), el("button", { type: "button", class: "link", click: () => { files = null; show(); } }, "Try again"))];
  const shown = APPS.filter(([name]) => !state.app || state.app === name);
  const list = files.releases.filter((r) => !state.app || r.app === state.app).map((r) => ({ ...r, n: r.n + (state.debug ? r.debug : 0) }));
  const total = (name) => list.filter((r) => !name || r.app === name).reduce((t, r) => t + r.n, 0);
  const debug = list.reduce((t, r) => t + r.debug, 0);
  const days = Object.entries(files.site || {}).sort(([a], [b]) => a.localeCompare(b));
  const taps = days.reduce((t, [, d]) => t + shown.reduce((s, [, c]) => s + (d[c] || 0), 0), 0);
  const figure = (label, value, under) => el("div", { class: "figure" }, el("span", { class: "label" }, label), el("span", { class: "value" }, value), el("span", { class: "delta" }, under));
  const of = (n) => `${Math.round(100 * n / (total() || 1))}% of all`;
  const sofar = Object.fromEntries(shown.map(([, c]) => [c, 0]));
  const slots = list.map((r) => {
    sofar[css(r.app)] += r.n;
    return { t: r.at, name: `Up to ${r.app} ${r.version}, ${nice(r.at, true)}`, n: { ...sofar }, sum: Object.values(sofar).reduce((a, b) => a + b, 0), more: `${count(r.n)} of ${r.app} ${r.version}` };
  });
  const versions = ([name, c]) => {
    const mine = list.filter((r) => r.app === name).reverse(), most = Math.max(1, ...mine.map((r) => r.n));
    return box(shown.length === 1 ? "all" : "", `${name} versions`, plural(total(name), "download"), el("ul", { class: "rows" }, mine.map((r, i) => el("li", { class: "row-main" },
      el("span", { class: "what" }, r.version, el("small", {}, nice(r.at, true) + (i ? "" : " · newest"))), el("span", { class: "many" }, el("b", {}, count(r.n))),
      el("span", { class: "meter", "aria-hidden": "true" }, r.n > 0 && el("i", { class: c, style: `width:${100 * r.n / most}%` }))))));
  };
  return [
    box("all", null, null,
      el("div", { class: `figures still n${shown.length + (shown.length > 1 ? 2 : 1)}` }, figure(shown.length > 1 ? "All downloads" : `${shown[0][0]} downloads`, count(total()), `since ${nice(list[0].at, true)}`),
        shown.length > 1 && shown.map(([name]) => figure(name, count(total(name)), of(total(name)))),
        figure("From the website", files.site ? count(taps) : "–", !files.site ? "can't be read just now" : days.length ? `button taps since ${nice(at(days[0][0]))}` : "button taps, from now on")),
      el("div", { class: "chart-head" }, el("span", {}, "Running total by release"), legend()), plot(slots, shown, { label: "Running total of downloads", unit: "download" }, count),
      el("p", { class: "about" }, "All files are on GitHub, so its count has every download, the website's included: its buttons and links, updates from inside the app, SideStore and AltStore. A rider who updates counts once per version."),
      debug > 0 && el("p", { class: "about" }, state.debug ? `${count(debug)} of these are debug APKs. ` : `${plural(debug, "debug APK download")} left out. `, el("button", { type: "button", class: "link", click: () => { state.debug = !state.debug; remember(); show(); } }, state.debug ? "Leave them out" : "Count them"))),
    ...shown.map(versions),
  ];
}

function openRider(id) {
  const p = scope().phones.find((x) => x.id === id);
  if (!p) return;
  const d = $("rider");
  const titles = new Map([...features({ phones: [], before: null }, "do"), ...features({ phones: [], before: null }, "see").map((f) => ({ ...f, title: `${f.title} (screen)` }))].map((f) => [f.key, f]));
  const did = Object.entries(p.n).filter(([k]) => titles.has(k)).sort((a, b) => b[1] - a[1]);
  const names = new Map(data.settings.map((f) => [f.key, f.title]));
  const fact = (k, v) => [el("div", {}, el("dt", {}, k), el("dd", {}, v))];
  const n = state.period === 7 ? 7 : 30;
  d.replaceChildren(
    el("div", { class: "sheet-head" }, face(p), el("div", {}, el("h2", { id: "rider-name" }, called(p)), el("p", { class: "under" }, p.bike || "No bike connected yet")),
      el("button", { type: "button", class: "close", "aria-label": "Close", click: () => d.close() }, "×")),
    el("dl", { class: "facts" }, fact("Phone", p.phone || "–"), fact("System", p.system || "–"), fact("App", el("span", { class: isOld(p) ? "old" : false }, `${p.app} ${p.version}`)),
      fact("Rides", count(p.n.rides || 0)), fact("Connected", `${hours(p.n.connected || 0)} h`), fact("Days used", count(p.days.length)),
      fact("Last seen", ago(p.last)), fact("First seen", nice(at(p.first), true)), fact("ID ends in", p.id.slice(-4))),
    el("section", {}, el("h3", {}, `The last ${n} days`), strip(p, n), el("div", { class: "ends" }, el("span", {}, nice(today() - (n - 1) * DAY)), el("span", {}, "today"))),
    el("section", {}, el("h3", {}, state.period ? `Used in ${state.period} days` : "Used since the start"),
      did.length ? el("ul", { class: "did" }, did.map(([k, v]) => el("li", {}, el("span", {}, titles.get(k).title), el("span", {}, amount(titles.get(k), v))))) : el("p", { class: "empty" }, "Nothing.")),
    el("section", {}, el("h3", {}, "Settings on"), el("div", { class: "people never" }, p.on.length ? p.on.map((k) => el("span", {}, names.get(k))) : "None")));
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

/* ------------------------------------------------------------------ the page */

const current = () => (VIEWS.find(([v]) => "#" + v === location.hash) || VIEWS[0])[0];
const segment = (options, value, pick) => el("div", { class: "seg", role: "group" }, buttons(options, value, pick));
const buttons = (options, value, pick) => options.map(([v, label]) => el("button", { type: "button", "aria-pressed": String(v === value), click: () => pick(v) }, label));

function show() {
  if (!data) return;
  $("tip").hidden = true;
  const view = current();
  $("views").replaceChildren(...VIEWS.map(([v, label, path]) => el("a", { href: "#" + v, "aria-current": v === view ? "page" : null }, svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, svg("path", { d: path })), label)));
  const pick = (key) => (v) => { state[key] = v; remember(); show(); };
  $("period").replaceChildren(...buttons([[7, "7 days"], [30, "30 days"], [90, "90 days"], [0, "All"]], state.period, pick("period")));
  $("app").replaceChildren(...buttons([["", "Both"], ["Android", "Android"], ["iPhone", "iPhone"]], state.app, pick("app")));
  $("debug").checked = state.debug;
  $("read").textContent = `Read at ${new Date(data.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  $("period").hidden = view === "downloads";
  if (view === "downloads") {
    $("notes").replaceChildren();
    $("view").replaceChildren(...downloadView());
    return;
  }
  const s = scope();
  const notes = [];
  if (s.hidden) {
    notes.push(el("p", { class: "note-line" }, `${plural(s.hidden, "phone")} with a debug build ${s.hidden === 1 ? "is" : "are"} left out. `, el("button", { type: "button", class: "link", click: () => { state.debug = true; remember(); show(); } }, s.hidden === 1 ? "Count it" : "Count them")));
  }
  if (data.more && (!s.from || s.from < data.days[0].day)) notes.push(el("p", { class: "note-line" }, "Only the newest 8,000 days of use are read here; the sheet has the older ones."));
  $("notes").replaceChildren(...notes);
  $("view").replaceChildren(...(s.phones.length ? { overview, features: featureView, riders: riderView, devices: deviceView }[view](s)
    : [box("all", data.phones.length ? "Nothing here" : "No riders yet", "", el("p", { class: "empty" }, data.phones.length ? "No phone sent anything for this period and app." : "Phones show up here once they have sent their first day. Each sends a day when it is over."))]));
}

function gate(text, { password = false, retry = false } = {}) {
  $("gate").hidden = false;
  $("board").hidden = true;
  if ($("rider").open) $("rider").close();
  $("login").hidden = !password;
  $("wait").hidden = password;
  if (password) { $("login-error").textContent = text; $("password").focus(); }
  else $("wait-text").textContent = text;
  $("retry").hidden = !retry;
}

async function load(fresh) {
  $("board").setAttribute("aria-busy", "true");
  if (data) $("read").textContent = "Reading the sheet…";
  try {
    const r = await fetch("/api/usage/data" + (fresh ? "?fresh=1" : ""), { cache: "no-store" });
    const body = await r.json().catch(() => ({}));
    if (r.status === 401) { data = null; return gate("", { password: true }); }
    if (!r.ok) {
      const text = body.error || "Something went wrong.";
      if (data) { $("read").textContent = text; return; }
      return gate(text, { retry: true });
    }
    data = body;
    const sheet = /^https:\/\/docs\.google\.com\//.test(data.sheet);
    if (sheet) $("sheet").href = data.sheet;
    $("sheet").hidden = !sheet;
    $("gate").hidden = true;
    $("board").hidden = false;
    show();
  } catch {
    if (data) $("read").textContent = "No answer. These are the numbers from before.";
    else gate("No answer. Check the internet connection.", { retry: true });
  } finally {
    $("board").removeAttribute("aria-busy");
  }
}

$("login").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("enter").disabled = true;
  $("login-error").textContent = "";
  try {
    const r = await fetch("/api/usage/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: $("password").value }) });
    if (r.ok) {
      $("password").value = "";
      gate("Reading the sheet…");
      await load();
    } else {
      $("login-error").textContent = (await r.json().catch(() => ({}))).error || "Something went wrong.";
      $("password").select();
    }
  } catch {
    $("login-error").textContent = "No answer. Check the internet connection.";
  } finally {
    $("enter").disabled = false;
  }
});
$("retry").addEventListener("click", () => { gate("Loading…"); load(); });
$("refresh").addEventListener("click", () => { $("menu").open = false; files = null; load(true); });
$("debug").addEventListener("change", () => { state.debug = $("debug").checked; remember(); show(); });
$("logout").addEventListener("click", async () => {
  $("menu").open = false;
  const r = await fetch("/api/usage/logout", { method: "POST" }).catch(() => null);
  if (!r || !r.ok) { $("read").textContent = "Couldn't sign out just now."; return; }
  data = null;
  $("view").replaceChildren();
  gate("", { password: true });
});
$("rider").addEventListener("click", (e) => { if (e.target === $("rider")) $("rider").close(); });
document.addEventListener("click", (e) => { if ($("menu").open && !$("menu").contains(e.target)) $("menu").open = false; });
addEventListener("hashchange", () => { show(); scrollTo(0, 0); });

Promise.all([["Android", "/changelog.json"], ["iPhone", "/changelog-ios.json"]].map(async ([app, file]) => {
  try { newest[app] = (await (await fetch(file)).json()).versions[0].version; } catch { /* then no version counts as old */ }
})).then(show);
load();
