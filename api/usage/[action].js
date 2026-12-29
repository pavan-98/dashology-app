// The API behind usage.html: a password, and the usage log read from the Google Sheet's script.
//   POST /api/usage/login   { password }
//   GET  /api/usage/data    with a session only
//   GET  /api/usage/downloads the website's own count of its download buttons, with a session only
//   POST /api/usage/logout
// From the project's environment variables (Vercel → Settings → Environment Variables); without all three nobody gets in:
//   USAGE_PASSWORD                at least 12 characters
//   SHEET_URL, SHEET_READ_TOKEN   the script's address, and its secret word for reading
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { counted } from "../_downloads.js";

const NEEDED = ["USAGE_PASSWORD", "SHEET_URL", "SHEET_READ_TOKEN"];
const HOSTS = [/^dashology\.vercel\.app$/, /^dashology-[a-z0-9-]+-pavans-projects-992f60a2\.vercel\.app$/];
const METHODS = { login: "POST", logout: "POST", data: "GET", downloads: "GET" };
const COOKIE = "__Host-usage";
const SESSION_S = 30 * 24 * 3600;
const SHORTEST = 12;
const KEEP_MS = 60000;
/** Wrong passwords from one address before it has to wait, and how long. */
const TRIES = 5, WAIT_MS = 15 * 60000;

const setting = (name) => (process.env[name] || "").trim();

// Signed with the sheet's long random word as well: a stolen cookie is then no help in guessing the password. A new
// password ends every session.
function sign(until) {
  return createHmac("sha256", setting("SHEET_READ_TOKEN")).update(`usage:${until}:${setting("USAGE_PASSWORD")}`).digest("base64url");
}

function same(a, b) {
  const hash = (s) => createHash("sha256").update(String(s)).digest();
  return timingSafeEqual(hash(a), hash(b));
}

function signedIn(req, now = Date.now()) {
  const found = (req.headers.cookie || "").split(";").map((c) => c.trim()).find((c) => c.startsWith(COOKIE + "="));
  const [until, mac] = (found || "").slice(COOKIE.length + 1).split(".");
  return Boolean(mac) && Number(until) > now && same(mac, sign(until));
}

const cookie = (value, seconds) => `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;

const wrong = new Map();

/** Counts wrong passwords by address, in this function's memory; `add` for one more. */
function blocked(ip, add, now = Date.now()) {
  if (wrong.size > 5000) wrong.clear();
  let w = wrong.get(ip);
  if (!w || now - w.since > WAIT_MS) w = { since: now, n: 0 };
  if (add) wrong.set(ip, { since: w.since, n: w.n + 1 });
  return w.n >= TRIES;
}

let kept = { at: 0, data: null };

async function sheet(fresh) {
  if (kept.data && !fresh && Date.now() - kept.at < KEEP_MS) return null;
  let data = null;
  try {
    const r = await fetch(setting("SHEET_URL"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ read: true, token: setting("SHEET_READ_TOKEN") }),
      signal: AbortSignal.timeout(25000),
    });
    data = await r.json();
  } catch (e) {
    console.error("usage: the sheet did not answer:", e && e.name);
  }
  if (data && data.ok && Array.isArray(data.phones)) {
    kept = { at: Date.now(), data };
    return null;
  }
  if (!data) return "The sheet didn't answer. Check SHEET_URL, and that the script's access is Anyone.";
  if (data.error === "wrong token") return "The sheet doesn't accept SHEET_READ_TOKEN.";
  return "The sheet runs an old version of the script, or SHEET_URL is another address. In Apps Script: Deploy → Manage deployments → Edit → New version.";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const host = req.headers.host || "";
  if (!HOSTS.some((h) => h.test(host))) return res.status(403).json({ error: "Not this website." });
  const action = req.query.action;
  const method = Object.hasOwn(METHODS, action) ? METHODS[action] : null;
  if (!method) return res.status(404).json({ error: "Nothing here." });
  if (req.method !== method) {
    res.setHeader("Allow", method);
    return res.status(405).json({ error: `Use ${method}.` });
  }
  if (method === "POST" && req.headers.origin !== `https://${host}`) return res.status(403).json({ error: "Not from the website." });
  const missing = NEEDED.filter((k) => !setting(k));
  if (missing.length) return res.status(503).json({ error: `Not set up yet. Missing in Vercel's environment variables: ${missing.join(", ")}.` });
  if (setting("USAGE_PASSWORD").length < SHORTEST) return res.status(503).json({ error: `USAGE_PASSWORD needs at least ${SHORTEST} characters.` });

  if (action === "login") {
    const ip = String(req.headers["x-real-ip"] || "");
    if (blocked(ip)) return res.status(429).json({ error: "Too many wrong passwords. Try again in 15 minutes." });
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    if (typeof body?.password !== "string" || !same(body.password.trim(), setting("USAGE_PASSWORD"))) {
      blocked(ip, true);
      await new Promise((done) => setTimeout(done, 700));
      return res.status(401).json({ error: "That's not the password." });
    }
    wrong.delete(ip);
    const until = Date.now() + SESSION_S * 1000;
    res.setHeader("Set-Cookie", cookie(`${until}.${sign(until)}`, SESSION_S));
    return res.status(200).json({ ok: true });
  }

  if (action === "logout") {
    res.setHeader("Set-Cookie", cookie("", 0));
    return res.status(200).json({ ok: true });
  }

  if (!signedIn(req)) return res.status(401).json({ error: "Enter the password first." });
  if (action === "downloads") {
    try {
      return res.status(200).json({ days: await counted() });
    } catch (e) {
      console.error("usage: the website's count could not be read:", e && e.message);
      return res.status(502).json({ error: "The website's own count can't be read just now." });
    }
  }
  const problem = await sheet(req.query.fresh);
  if (problem) return res.status(502).json({ error: problem });
  return res.status(200).json({ ...kept.data, at: kept.at });
}
