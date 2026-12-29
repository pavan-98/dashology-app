// POST { app: "android" | "iphone" } when a download button is tapped (app.js): adds one to the website's count (_downloads.js).
// Nothing about the visitor is kept.
import { count } from "./_downloads.js";

const ORIGINS = [/^https:\/\/dashology\.vercel\.app$/, /^https:\/\/dashology-[a-z0-9-]+-pavans-projects-992f60a2\.vercel\.app$/];
const HOUR = 3600000, PER_HOUR = 5;
const seen = new Map();

/** In this function's memory only: one address doesn't count more than a few times an hour. */
function again(ip, now = Date.now()) {
  if (seen.size > 5000) seen.clear();
  let s = seen.get(ip);
  if (!s || now - s.since > HOUR) seen.set(ip, s = { since: now, n: 0 });
  return ++s.n > PER_HOUR;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }
  if (!ORIGINS.some((o) => o.test(req.headers.origin || ""))) return res.status(403).json({ error: "Not from the website." });
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const app = body && body.app;
  if (app !== "android" && app !== "iphone") return res.status(400).json({ error: "Unknown app." });
  if (again(String(req.headers["x-real-ip"] || ""))) return res.status(204).end();
  try {
    await count(app);
    return res.status(204).end();
  } catch (e) {
    console.error("downloads: could not count", e && e.message);
    return res.status(503).json({ error: "Not counted." });
  }
}
