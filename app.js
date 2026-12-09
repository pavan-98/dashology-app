// Fills in the latest release (from GitHub) and the changelog (changelog.json, next to this page),
// and sets up the share buttons. On the iPhone page (/ios) it fills in the IPA instead; on an iPhone, the
// home page's download button leads there.
// Without JavaScript the download buttons still point at the latest release's Dashology.apk / .ipa.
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

async function latestRelease() {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (res.status === 404) return null; // nothing released yet
    if (!res.ok) return undefined; // unknown (rate limit, offline): keep the defaults
    return await res.json();
  } catch {
    return undefined;
  }
}

async function changelog() {
  try {
    const res = await fetch("/changelog.json", { cache: "no-cache" });
    return res.ok ? (await res.json()).versions || [] : [];
  } catch {
    return [];
  }
}

const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// On an iPhone the APK is of no use: the home page's button leads to the iPhone page.
function iPhoneButton() {
  const button = document.getElementById("download");
  if (!IPHONE || !button) return;
  button.removeAttribute("data-download");
  button.href = "/ios";
  document.getElementById("download-label").textContent = "Dashology for iPhone";
  document.getElementById("release-meta").textContent = "Free · iOS 18 or newer · Installed with your own Apple ID";
  document.getElementById("iphone-link").hidden = true;
}

function showIosRelease(release) {
  const button = document.getElementById("download-ios");
  if (!button || release === undefined) return;
  const label = document.getElementById("download-ios-label");
  const meta = document.getElementById("release-meta-ios");
  const version = release ? String(release.tag_name || "").replace(/^v/, "") : "";
  const ipa = release && ((release.assets || []).find((a) => a.name === `Dashology-v${version}.ipa`)
    || (release.assets || []).find((a) => a.name === "Dashology.ipa"));
  if (!ipa) {
    button.classList.add("off");
    button.removeAttribute("href");
    button.setAttribute("aria-disabled", "true");
    label.textContent = "Coming soon";
    meta.textContent = "The first iPhone version is on its way. iOS 18 or newer.";
    for (const link of document.querySelectorAll("[data-download-ios]")) link.removeAttribute("href");
    return;
  }
  for (const link of document.querySelectorAll("[data-download-ios]")) link.href = ipa.browser_download_url;
  label.textContent = `Download v${version}`;
  meta.textContent = `${megabytes(ipa.size)} · iOS 18 or newer · Released ${date(release.published_at)} · Installed with your own Apple ID`;
}

function showRelease(release) {
  const label = document.getElementById("download-label");
  const meta = document.getElementById("release-meta");
  const button = document.getElementById("download");
  if (!button || !button.hasAttribute("data-download")) {
    return release ? { version: String(release.tag_name || "").replace(/^v/, ""), published: release.published_at } : null;
  }
  if (release === null) {
    button.classList.add("off");
    button.removeAttribute("href");
    button.setAttribute("aria-disabled", "true");
    label.textContent = "Coming soon";
    meta.textContent = "The first version is on its way. Android 13 or newer.";
    return null;
  }
  if (!release) return null;
  const version = String(release.tag_name || "").replace(/^v/, "");
  const apk = (release.assets || []).find((a) => a.name === `Dashology-v${version}.apk`)
    || (release.assets || []).find((a) => a.name === "Dashology.apk");
  if (apk) {
    for (const link of document.querySelectorAll("[data-download]")) link.href = apk.browser_download_url;
    label.textContent = `Download v${version}`;
    meta.textContent = `${megabytes(apk.size)} · Android 13 or newer · Released ${date(release.published_at)} · Updates itself`;
  }
  return { version, published: release.published_at };
}

function showChangelog(versions, latest) {
  const box = document.getElementById("versions");
  if (!box) return;
  box.replaceChildren();
  if (!versions.length) {
    box.append(el("p", { class: "sub" }, "The changelog couldn't be loaded. ",
      el("a", { href: `https://github.com/${REPO}/releases` }, "See the releases on GitHub"), "."));
    return;
  }
  const changes = (n) => `${n} change${n === 1 ? "" : "s"}`;
  // a line about one app only starts with "Android: " or "iOS: ", shown as a tag
  const line = (c) => {
    const m = /^(Android|iOS): (.*)$/.exec(c);
    return m ? el("li", {}, el("span", { class: "platform" }, m[1] === "iOS" ? "iPhone" : "Android"), " ", m[2]) : el("li", {}, c);
  };
  const list = (v) => el("ul", {}, ...v.changes.map(line));

  // the newest version: its first few changes, the rest a tap away
  const first = versions[0];
  const header = el("header", {}, el("h3", {}, `Version ${first.version}`));
  if (latest && first.version === latest.version) {
    header.append(el("span", { class: "tag" }, "Latest"), el("span", { class: "when" }, date(latest.published)));
  } else if (latest === null) {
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
}

// Sharing: the phone's own share sheet where the browser has one, and copying the link.
function setUpSharing() {
  const url = "https://dashology.vercel.app/";
  const text = "Dashology puts Google Maps' turns on your Kawasaki's TFT dash and records rides with the bike's own data.";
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

setUpSharing();
iPhoneButton();

(async () => {
  const [release, versions] = await Promise.all([latestRelease(), changelog()]);
  showIosRelease(release);
  const latest = showRelease(release);
  showChangelog(versions, release === null ? null : latest);
})();
