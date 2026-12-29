// Fills in the two apps' downloads and changelogs, switches the page between Android and iPhone, and
// sets up the share buttons.
//  - Android: the latest GitHub release (tag v…, its Dashology-v….apk) and changelog.json.
//  - iPhone: altstore.json (the SideStore / AltStore source, newest version first, with its IPA) and
//    changelog-ios.json. Both are written here by the app's release workflow; until the first iPhone
//    release they are missing and the iPhone button says "Coming soon".
// The tabs (Android / iPhone) are kept in step across the sections. They start on the iPhone on an
// iPhone or with /#iphone (where /ios leads), otherwise on Android. /#install-android and
// /#install-iphone (where /install/android and /install/iphone lead, the links to share) open that
// phone's install steps, whatever phone reads them.
// Without JavaScript the Android tabs show and the download buttons still point at /download and
// /download/ios.
// The iPhone update page (/ios-update, where the app's update sheet leads) shows the newest IPA from
// altstore.json and, below the steps, changelog-ios.json; until the first iPhone release, "Coming soon".
// The iPhone's test builds (alpha and beta) ended with its first release, 1.0.0: /beta and /alpha lead to
// /#iphone.
// The feedback forms post to /api/feedback, which keeps each message in a private Vercel Blob store.
"use strict";

// Vercel Web Analytics (its script is /_vercel/insights/script.js in each page): the queue it reads
// events from until it has loaded, as Vercel's guide for plain HTML sites has it inline (the site's
// Content-Security-Policy allows no inline scripts).
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };

// A tap on a download button adds one to the website's own count (/api/downloads): a number a day, nothing about who tapped.
const counted = new Set();
document.addEventListener("click", (e) => {
  const link = e.target instanceof Element && e.target.closest("a[data-download], a[data-download-ios], a#update-download");
  if (!link || !link.hasAttribute("href")) return;
  const app = link.hasAttribute("data-download") ? "android" : "iphone";
  if (counted.has(app)) return;
  counted.add(app);
  if (navigator.sendBeacon) navigator.sendBeacon("/api/downloads", JSON.stringify({ app }));
});

const REPO = "pavan-98/dashology-app";

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
  for (const c of children) node.append(c);
  return node;
}

function megabytes(bytes) {
  return (bytes / 1048576).toFixed(1) + " MB";
}

function date(iso) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

// undefined: unknown (rate limit, offline), keep the defaults; null: nothing released yet
async function latestRelease() {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (res.status === 404) return null;
    if (!res.ok) return undefined;
    const release = await res.json();
    // iPhone releases are never marked latest; should one be, it says nothing about Android
    return /^v\d/.test(release.tag_name || "") ? release : undefined;
  } catch {
    return undefined;
  }
}

async function json(path) {
  try {
    const res = await fetch(path, { cache: "no-cache" });
    if (res.status === 404) return null;
    return res.ok ? await res.json() : undefined;
  } catch {
    return undefined;
  }
}

const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// --- tabs

function pick(platform) {
  for (const tab of document.querySelectorAll("[data-pick]")) {
    const on = tab.dataset.pick === platform;
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on ? 0 : -1;
  }
  for (const panel of document.querySelectorAll("[role=tabpanel][data-platform]")) {
    panel.hidden = panel.dataset.platform !== platform;
  }
  // after a link to one phone's install steps, the address follows the phone picked, so it can be
  // copied and shared as it is
  if (installFor(location.hash) && location.hash !== INSTALL_HASH[platform]) {
    history.replaceState(null, "", INSTALL_HASH[platform]);
  }
}

// the links to one phone's install steps
const INSTALL_FOR = { "#install-android": "android", "#install-iphone": "ios", "#install-ios": "ios" };
const INSTALL_HASH = { android: "#install-android", ios: "#install-iphone" };

function installFor(hash) {
  return INSTALL_FOR[hash.toLowerCase()];
}

// picks the phone and brings its install steps to the top, under the header
function openInstall(platform, smooth) {
  const section = document.getElementById("install");
  if (!section) return;
  pick(platform);
  section.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "instant" });
  if (!smooth) return;
  // pictures loading on the way can move the steps while the page glides there: once it stops, put
  // them back at the top if they moved (browsers without scrollend skip this)
  const at = section.getBoundingClientRect().top + scrollY;
  addEventListener("scrollend", () => {
    if (Math.abs(section.getBoundingClientRect().top + scrollY - at) > 4) {
      section.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, { once: true });
}

function setUpTabs() {
  for (const tab of document.querySelectorAll("[data-pick]")) {
    tab.addEventListener("click", () => {
      // keep the tab bar where it is on the screen while the content above it changes height
      const before = tab.getBoundingClientRect().top;
      pick(tab.dataset.pick);
      window.scrollBy(0, tab.getBoundingClientRect().top - before);
    });
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const next = tab.dataset.pick === "android" ? "ios" : "android";
      pick(next);
      tab.parentElement.querySelector(`[data-pick="${next}"]`).focus();
    });
  }
  const hash = location.hash.toLowerCase();
  const start = installFor(hash)
    || (hash === "#iphone" || hash === "#ios" ? "ios" : hash === "#android" ? "android" : IPHONE ? "ios" : "android");
  pick(start);
  if (installFor(hash) && document.getElementById("install")) {
    // no element has these ids, so the browser doesn't scroll by itself: open the steps now, and once
    // more when the page has loaded (fonts and pictures can move it), unless the reader has scrolled
    openInstall(start, false);
    let moved = false;
    for (const type of ["wheel", "touchmove", "keydown"]) addEventListener(type, () => { moved = true; }, { once: true, passive: true });
    addEventListener("load", () => { if (!moved && installFor(location.hash)) openInstall(start, false); }, { once: true });
  }
  // a link to them on this page (How to install on Android or iPhone), also when the address already
  // has it and the browser would do nothing
  document.addEventListener("click", (e) => {
    const link = e.target.closest?.("a[href^='#']");
    const platform = link && installFor(link.getAttribute("href"));
    if (!platform || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash !== INSTALL_HASH[platform]) history.pushState(null, "", INSTALL_HASH[platform]);
    openInstall(platform, true);
  });
  // back and forward between them
  addEventListener("hashchange", () => {
    const platform = installFor(location.hash);
    if (platform) openInstall(platform, true);
  });
  if (start === "ios") {
    document.getElementById("platforms")?.classList.add("ios-first");
    const shot = document.getElementById("hero-shot");
    if (shot) {
      shot.src = "/img/ios-home.webp";
      shot.height = 1304;
      shot.alt = "Dashology's Home on the iPhone: the bike connected, directions, phone and bike battery, fuel economy and the last ride";
    }
  }
}

// --- downloads

function comingSoon(button, label, meta, text) {
  button.classList.add("off");
  button.removeAttribute("href");
  button.setAttribute("aria-disabled", "true");
  label.textContent = "Coming soon";
  meta.textContent = text;
}

// returns { version, published } of the latest Android release, null if none, undefined if unknown
function showRelease(release) {
  const button = document.getElementById("download");
  const label = document.getElementById("download-label");
  const meta = document.getElementById("release-meta");
  if (release === null) {
    comingSoon(button, label, meta, "The first version is on its way.");
    for (const link of document.querySelectorAll("[data-download]")) link.removeAttribute("href");
    return null;
  }
  if (!release) return undefined;
  const version = String(release.tag_name).replace(/^v/, "");
  const apk = (release.assets || []).find((a) => a.name === `Dashology-v${version}.apk`)
    || (release.assets || []).find((a) => a.name === "Dashology.apk");
  if (apk) {
    for (const link of document.querySelectorAll("[data-download]")) link.href = apk.browser_download_url;
    label.textContent = `Download v${version}`;
    meta.textContent = `${megabytes(apk.size)} · Released ${date(release.published_at)} · Updates itself`;
  }
  return { version, published: release.published_at };
}

// the same for the iPhone, from the SideStore / AltStore source
function showIosRelease(source) {
  const button = document.getElementById("download-ios");
  const label = document.getElementById("download-ios-label");
  const meta = document.getElementById("release-meta-ios");
  if (source === undefined) return undefined;
  const newest = source && (((source.apps || [])[0] || {}).versions || [])[0];
  if (!newest || !newest.downloadURL) {
    comingSoon(button, label, meta, "The first iPhone version is on its way.");
    for (const link of document.querySelectorAll("[data-download-ios]")) link.removeAttribute("href");
    for (const link of document.querySelectorAll("[data-source]")) {
      link.removeAttribute("href");
      link.classList.add("off");
      link.title = "Once the first iPhone version is out";
    }
    return null;
  }
  for (const link of document.querySelectorAll("[data-download-ios]")) link.href = newest.downloadURL;
  label.textContent = `Download v${newest.version}`;
  const size = newest.size ? `${megabytes(newest.size)} · ` : "";
  meta.textContent = `${size}Released ${date(newest.date)} · Signed with your own Apple ID`;
  return { version: newest.version, published: newest.date };
}

// --- changelogs

function showChangelog(box, versions, latest, file) {
  if (!box) return;
  box.replaceChildren();
  if (!versions || !versions.length) {
    box.append(el("p", { class: "sub" }, "The changelog couldn't be loaded. ",
      el("a", { href: `https://github.com/${REPO}/releases` }, "See the releases on GitHub"), "."));
    return;
  }
  const changes = (n) => `${n} change${n === 1 ? "" : "s"}`;
  const list = (v) => el("ul", {}, ...v.changes.map((c) => el("li", {}, c)));

  // the newest version: its first few changes, the rest a tap away
  const first = versions[0];
  const header = el("header", {}, el("h3", {}, `Version ${first.version}`));
  if (latest && first.version === latest.version) {
    header.append(el("span", { class: latest.tag ? "tag soon" : "tag" }, latest.tag || "Latest"),
      el("span", { class: "when" }, date(latest.published)));
  } else if (latest === null || (latest && first.version !== latest.version)) {
    header.append(el("span", { class: "tag soon" }, "Coming soon"));
  }
  const ul = list(first);
  const card = el("article", { class: "version" }, header, ul);
  const FEW = 4;
  if (first.changes.length > FEW) {
    ul.classList.add("folded");
    const more = el("button", { type: "button", class: "more", "aria-expanded": "false" },
      `Show all ${changes(first.changes.length)}`);
    more.addEventListener("click", () => {
      const open = ul.classList.toggle("folded") === false;
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? "Show fewer" : `Show all ${changes(first.changes.length)}`;
    });
    card.append(more);
  }
  box.append(card);

  // the versions before it: one line each, opened by a tap
  const older = versions.slice(1);
  if (older.length) {
    box.append(el("div", { class: "history" }, ...older.map((v) =>
      el("details", {},
        el("summary", {}, el("span", { class: "v" }, `Version ${v.version}`), el("span", { class: "n" }, changes(v.changes.length))),
        list(v)))));
  }
  if (file) box.append(el("p", { class: "meta" }, el("a", { href: file }, "The changelog as a file")));
}

// the iPhone's changelog on the home and update pages
async function showIosChangelog(box, latest) {
  const versions = await json("/changelog-ios.json");
  const released = versions && versions.versions && versions.versions.length ? versions.versions : null;
  box.replaceChildren();
  if (released) {
    const part = el("div", { class: "versions" });
    showChangelog(part, released, latest, "/changelog-ios.json");
    box.append(part);
  } else {
    box.append(el("p", { class: "sub" }, versions === null
      ? "The first iPhone version is on its way; its changes will show here."
      : "The changelog couldn't be loaded."));
  }
}

// --- planned features: planned.json (copied here from the apps' repository by the release workflow), a
// card each with the phones it is planned for

const PLATFORM_NAMES = { android: "Android", ios: "iPhone" };

async function showPlanned(box) {
  if (!box) return;
  const planned = await json("/planned.json");
  const features = ((planned && planned.features) || []).filter((f) => f.title && f.text);
  box.replaceChildren();
  if (!features.length) {
    box.append(el("p", { class: "sub" }, planned
      ? "Nothing is planned right now: send an idea below."
      : "The planned features couldn't be loaded."));
    return;
  }
  for (const f of features) {
    const tags = (f.platforms || []).filter((p) => PLATFORM_NAMES[p])
      .map((p) => el("span", { class: "platform" }, PLATFORM_NAMES[p]));
    box.append(el("article", { class: "card" },
      el("h3", {}, f.title),
      el("p", { class: "for" }, ...tags),
      el("p", {}, f.text)));
  }
}

// --- sharing: the phone's own share sheet where the browser has one, and copying the link

function setUpSharing() {
  const url = "https://dashology.vercel.app/";
  const text = "Dashology puts turn-by-turn directions on your Kawasaki's TFT dash and records rides with the bike's own data. For Android and iPhone.";
  const native = document.getElementById("share-native");
  if (native && navigator.share) {
    native.hidden = false;
    native.addEventListener("click", () => navigator.share({ title: "Dashology", text, url }).catch(() => {}));
  }
  const copy = document.getElementById("share-copy");
  const label = document.getElementById("share-copy-label");
  if (copy) {
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(url);
        label.textContent = "Link copied";
      } catch {
        label.textContent = url;
      }
      copy.classList.add("done");
      setTimeout(() => { label.textContent = "Copy link"; copy.classList.remove("done"); }, 2500);
    });
  }
}

// the install steps' own links: the share sheet on a phone, else copied
function setUpStepLinks() {
  for (const button of document.querySelectorAll("[data-share-steps]")) {
    const label = button.querySelector("span");
    const text = label.textContent;
    button.addEventListener("click", async () => {
      const url = button.dataset.shareSteps;
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        navigator.share({ title: button.dataset.shareTitle, url }).catch(() => {});
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        label.textContent = "Link copied";
      } catch {
        label.textContent = url;
      }
      button.classList.add("done");
      setTimeout(() => { label.textContent = text; button.classList.remove("done"); }, 2500);
    });
  }
}

// --- the iPhone update page: the newest version from altstore.json, its changelog below the steps

async function setUpIosUpdate() {
  const source = await json("/altstore.json");
  const newest = source && (((source.apps || [])[0] || {}).versions || [])[0];
  const button = document.getElementById("update-download");
  const label = document.getElementById("update-label");
  const meta = document.getElementById("update-meta");
  let latest;
  if (newest && newest.downloadURL) {
    latest = { version: newest.version, published: newest.date };
    document.getElementById("update-title").textContent = `Dashology ${newest.version}`;
    button.href = newest.downloadURL;
    label.textContent = `Download v${newest.version}`;
    const size = newest.size ? `${megabytes(newest.size)} · ` : "";
    meta.textContent = `${size}Released ${date(newest.date)} · Installs over the Dashology you have`;
    if (newest.sha256) {
      const sha = document.getElementById("update-sha");
      sha.hidden = false;
      sha.replaceChildren("SHA-256 ", el("code", {}, newest.sha256));
    }
  } else if (source !== undefined) {
    comingSoon(button, label, meta, "The first iPhone version is on its way.");
  }

  await showIosChangelog(document.getElementById("versions-update"), latest);
}

// --- feedback forms

function setUpForms() {
  for (const form of document.querySelectorAll("form.feedback")) {
    const status = form.querySelector(".form-status");
    const button = form.querySelector("button[type=submit]");
    const say = (text, kind) => {
      status.textContent = text;
      status.className = `form-status ${kind || ""}`;
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      data.form = form.dataset.form;
      if (!data.message || data.message.trim().length < 3) {
        say("Please write a few words first.", "error");
        form.querySelector("textarea").focus();
        return;
      }
      button.disabled = true;
      say("Sending…");
      try {
        const res = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const answer = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(answer.error || "It couldn't be sent.");
        const build = form.querySelector("[data-build]");
        const kept = build ? build.value : "";
        form.reset();
        if (build) build.value = kept;
        say("Thank you, it's on its way to the developer.", "ok");
      } catch (err) {
        say(`${err.message || "It couldn't be sent."} Please try again in a moment.`, "error");
      } finally {
        button.disabled = false;
      }
    });
  }
}

// The Buy me a coffee popup (#support): once a visitor has spent 25 s on the home page, at most once a
// month; not again for half a year once they have followed its link. Kept in
// localStorage, nothing leaves the browser. /#support opens it at once.
function setUpSupport() {
  const dialog = document.getElementById("support");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const KEY = "dashology-support";
  const DAY = 86400000;
  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  };
  const save = (state) => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...state })); } catch { /* private mode */ }
  };
  const open = () => {
    if (dialog.open || document.querySelector("dialog[open]")) return;
    dialog.showModal();
    save({ shown: Date.now() });
  };
  for (const button of dialog.querySelectorAll("[data-support-close]")) {
    button.addEventListener("click", () => dialog.close());
  }
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.querySelector("[data-support-give]").addEventListener("click", () => {
    save({ gave: Date.now() });
    dialog.close();
  });
  for (const link of document.querySelectorAll(".coffee-btn:not([data-support-give])")) {
    link.addEventListener("click", () => save({ gave: Date.now() }));
  }

  if (location.hash === "#support") { open(); return; }
  const state = read();
  const now = Date.now();
  if (state.gave && now - state.gave < 180 * DAY) return;
  if (state.shown && now - state.shown < 30 * DAY) return;
  // Only by time: the download buttons scroll the page to the install steps, where it shouldn't jump in.
  setTimeout(open, 25000);
}

setUpSharing();
setUpTabs();
setUpStepLinks();
setUpForms();

const PAGE = document.body.dataset.page || "home";
if (PAGE === "ios-update") setUpIosUpdate();

if (PAGE === "home") (async () => {
  const [release, versions] = await Promise.all([latestRelease(), json("/changelog.json")]);
  const latest = showRelease(release);
  showChangelog(document.getElementById("versions"), versions && versions.versions, latest, "/changelog.json");
})();

if (PAGE === "home") setUpSupport();

if (PAGE === "home") showPlanned(document.getElementById("planned-list"));

if (PAGE === "home") (async () => {
  const latest = showIosRelease(await json("/altstore.json"));
  await showIosChangelog(document.getElementById("versions-ios"), latest);
})();
