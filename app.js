// Fills in the two apps' downloads and changelogs, switches the page between Android and iPhone, and
// sets up the share buttons.
//  - Android: the latest GitHub release (tag v…, its Dashology-v….apk) and changelog.json.
//  - iPhone: altstore.json (the SideStore / AltStore source, newest version first, with its IPA) and
//    changelog-ios.json. Both are written here by the app's release workflow; until the first iPhone
//    release they are missing and the iPhone button says "Coming soon".
// The tabs (Android / iPhone) are kept in step across the sections. They start on the iPhone on an
// iPhone or with /#iphone (where /ios leads), otherwise on Android.
// Without JavaScript the Android tabs show and the download buttons still point at /download and
// /download/ios.
// The iPhone update page (/ios-update, where the app's update sheet leads) shows the newest IPA: the
// newest version in altstore.json, or until the first iPhone release the newest build in alpha/alpha.json;
// and below the steps, changelog-ios.json (or the alpha builds' changes).
"use strict";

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
  const start = hash === "#iphone" || hash === "#ios" ? "ios" : hash === "#android" ? "android" : IPHONE ? "ios" : "android";
  pick(start);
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
    header.append(el("span", { class: "tag" }, "Latest"), el("span", { class: "when" }, date(latest.published)));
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
  box.append(el("p", { class: "meta" }, el("a", { href: file }, "The changelog as a file")));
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

// --- the iPhone update page

async function setUpIosUpdate() {
  const [source, versions, alpha] = await Promise.all([json("/altstore.json"), json("/changelog-ios.json"), json("/alpha/alpha.json")]);
  const newest = source && (((source.apps || [])[0] || {}).versions || [])[0];
  const builds = (alpha && alpha.builds) || [];
  const build = builds.find((b) => b.file);
  let latest;
  let file;
  if (newest && newest.downloadURL) {
    file = { name: `v${newest.version}`, url: newest.downloadURL, size: newest.size, date: newest.date, sha256: newest.sha256, alpha: false };
    latest = { version: newest.version, published: newest.date };
  } else if (build) {
    file = { name: build.name, url: build.file, size: build.size, date: build.date, sha256: build.sha256, alpha: true };
    latest = { version: build.name, published: build.date };
  }

  const title = document.getElementById("update-title");
  const label = document.getElementById("update-label");
  const meta = document.getElementById("update-meta");
  const button = document.getElementById("update-download");
  if (file) {
    title.textContent = `Dashology ${file.name}`;
    button.href = file.url;
    label.textContent = `Download ${file.name}`;
    const size = file.size ? `${megabytes(file.size)} · ` : "";
    meta.textContent = `${size}${file.alpha ? "Built" : "Released"} ${date(file.date)} · Installs over the Dashology you have`;
    if (file.alpha) {
      document.getElementById("update-what").textContent =
        "A test build before the first release: it may change or break. For iOS 18 or newer, signed with your own Apple ID.";
    }
    if (file.sha256) {
      const sha = document.getElementById("update-sha");
      sha.hidden = false;
      sha.replaceChildren("SHA-256 ", el("code", {}, file.sha256));
    }
  } else if (source !== undefined && alpha !== undefined) {
    comingSoon(button, label, meta, "The first iPhone version is on its way.");
  }

  const box = document.getElementById("versions-update");
  if (versions && versions.versions && versions.versions.length) {
    showChangelog(box, versions.versions, latest, "/changelog-ios.json");
  } else if (builds.length) {
    document.getElementById("changelog-note").textContent =
      "Until the first release, the test builds: what each one changed.";
    showChangelog(box, builds.map((b) => ({ version: b.name, changes: b.changes || [] })), latest, "/alpha/README.md");
  } else {
    showChangelog(box, null);
  }
}

setUpSharing();
setUpTabs();

if (document.body.dataset.page === "ios-update") setUpIosUpdate();
else (async () => {
  const [release, versions] = await Promise.all([latestRelease(), json("/changelog.json")]);
  const latest = showRelease(release);
  showChangelog(document.getElementById("versions"), versions && versions.versions, latest, "/changelog.json");
})();

if (document.body.dataset.page !== "ios-update") (async () => {
  const [source, versions] = await Promise.all([json("/altstore.json"), json("/changelog-ios.json")]);
  const latest = showIosRelease(source);
  const box = document.getElementById("versions-ios");
  if (versions === null) {
    box.replaceChildren(el("p", { class: "sub" }, "The first iPhone version is on its way; its changes will show here."));
  } else {
    showChangelog(box, versions && versions.versions, latest, "/changelog-ios.json");
  }
})();
