// Saves a message from one of the website's forms ("feedback" on the home page, "beta-release" on the
// beta page; "alpha-release" was the page's name before) as a JSON file in the private Vercel Blob store "dashology-feedback", under
// feedback/<form>/<date>/. Read them in Vercel: Storage → dashology-feedback → Browser.
// Only what the form asks for is kept: no IP address, no browser details.
import { put } from "@vercel/blob";

const FORMS = {
  feedback: { kinds: ["improvement", "feature", "other"], apps: ["android", "iphone", "both"] },
  "beta-release": { kinds: ["problem", "idea", "other"], apps: ["iphone"] },
  "alpha-release": { kinds: ["problem", "idea", "other"], apps: ["iphone"] },
};
const ORIGINS = [/^https:\/\/dashology\.vercel\.app$/, /^https:\/\/dashology-[a-z0-9-]+-pavans-projects-992f60a2\.vercel\.app$/];
const FIELDS = { device: 120, bike: 120, build: 60, contact: 160 };

function text(v, max) {
  return typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "";
}

// what is saved, or a reason it isn't
export function entry(body) {
  if (!body || typeof body !== "object") return { error: "Nothing was sent." };
  const form = FORMS[body.form];
  if (!form) return { error: "Unknown form." };
  if (text(body.website, 200)) return { spam: true };
  const message = text(body.message, 4000);
  if (message.length < 3) return { error: "Please write a few words." };
  const out = {
    form: body.form,
    kind: form.kinds.includes(body.kind) ? body.kind : form.kinds[form.kinds.length - 1],
    app: form.apps.includes(body.app) ? body.app : form.apps[form.apps.length - 1],
    message,
  };
  for (const [k, max] of Object.entries(FIELDS)) {
    const v = text(body[k], max);
    if (v) out[k] = v;
  }
  return { entry: out };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }
  const origin = req.headers.origin || "";
  if (!ORIGINS.some((o) => o.test(origin))) return res.status(403).json({ error: "Not from the website." });
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const result = entry(body);
  if (result.spam) return res.status(200).json({ ok: true });
  if (result.error) return res.status(400).json({ error: result.error });
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const saved = { ...result.entry, received: now.toISOString() };
  try {
    await put(`feedback/${saved.form}/${day}/${now.toISOString().replace(/[:.]/g, "-")}-${saved.kind}.json`,
      JSON.stringify(saved, null, 2), { access: "private", addRandomSuffix: true, contentType: "application/json" });
  } catch (e) {
    console.error("feedback: could not save", e && e.message);
    return res.status(500).json({ error: "It couldn't be saved just now. Please try again later." });
  }
  return res.status(200).json({ ok: true });
}
