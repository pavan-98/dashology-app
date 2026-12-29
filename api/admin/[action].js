// The admin page's API (admin.html): sign in with Vercel, and the usage log read from the Google Sheet's script.
//   GET  /api/admin/login     to Vercel's sign-in page
//   GET  /api/admin/callback  back from it: only ADMIN_USERS get a session
//   GET  /api/admin/usage     the usage log, with a session only
//   POST /api/admin/logout
// Everything secret is in the project's environment variables (Vercel → Settings → Environment Variables):
//   ADMIN_CLIENT_ID, ADMIN_CLIENT_SECRET  the Vercel App's (team Settings → Apps)
//   ADMIN_USERS                           who may come in: Vercel usernames or user ids, separated by commas
//   SHEET_URL, SHEET_READ_TOKEN           the script's address, and its secret word for reading
// Without all of them nobody gets in.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const NEEDED = ["ADMIN_CLIENT_ID", "ADMIN_CLIENT_SECRET", "ADMIN_USERS", "SHEET_URL", "SHEET_READ_TOKEN"];
const HOSTS = [/^dashology\.vercel\.app$/, /^dashology-[a-z0-9-]+-pavans-projects-992f60a2\.vercel\.app$/];
const SESSION = "__Host-admin";
const SIGN_IN = "__Host-admin-signin";
const SESSION_S = 7 * 24 * 3600;
const SIGN_IN_S = 600;
const KEEP_MS = 60000;

const missing = (env) => NEEDED.filter((k) => !(env[k] || "").trim());
const random = () => randomBytes(32).toString("base64url");

/** What a cookie holds, signed for one purpose, so that a sign-in under way never passes for a session. */
export function seal(kind, data, seconds, env, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ ...data, until: now + seconds * 1000 })).toString("base64url");
  return `${body}.${sign(kind, body, env)}`;
}

export function open(kind, cookie, env, now = Date.now()) {
  const [body, mac, rest] = String(cookie || "").split(".");
  if (!body || !mac || rest !== undefined || !same(mac, sign(kind, body, env))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return data.until > now ? data : null;
  } catch {
    return null;
  }
}

function sign(kind, body, env) {
  return createHmac("sha256", env.ADMIN_CLIENT_SECRET).update(`dashology-admin:${kind}:${body}`).digest("base64url");
}

function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function allowed(user, env) {
  const list = (env.ADMIN_USERS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return Boolean(user) && list.some((who) => who === user.id || who === user.username);
}

/** Who Vercel says signed in. The token comes straight from Vercel over TLS, so its claims are checked, not its signature. */
export function identity(idToken, nonce, env, now = Date.now()) {
  let c;
  try {
    c = JSON.parse(Buffer.from(String(idToken).split(".")[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const mine = c && c.iss === "https://vercel.com" && [].concat(c.aud).includes(env.ADMIN_CLIENT_ID);
  if (!mine || !nonce || c.nonce !== nonce || !(c.exp * 1000 > now) || typeof c.sub !== "string" || !c.sub) return null;
  return { id: c.sub, username: typeof c.preferred_username === "string" ? c.preferred_username : "" };
}

const cookie = (name, value, seconds) => `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;

function cookies(req) {
  return Object.fromEntries((req.headers.cookie || "").split(";").map((c) => {
    const at = c.indexOf("=");
    return at < 0 ? ["", ""] : [c.slice(0, at).trim(), c.slice(at + 1).trim()];
  }));
}

function go(res, to) {
  res.setHeader("Location", to);
  return res.status(302).end();
}

let kept = { at: 0, data: null };

export default async function handler(req, res) {
  const env = process.env;
  res.setHeader("Cache-Control", "no-store");
  const host = req.headers.host || "";
  if (!HOSTS.some((h) => h.test(host))) return res.status(403).json({ error: "Not this website." });
  const origin = `https://${host}`;
  const action = req.query.action;
  const method = action === "logout" ? "POST" : "GET";
  if (req.method !== method) {
    res.setHeader("Allow", method);
    return res.status(405).json({ error: `Use ${method}.` });
  }
  const gaps = missing(env);
  if (gaps.length) {
    if (action === "login" || action === "callback") return go(res, "/admin?problem=setup");
    return res.status(503).json({ error: "Not set up yet.", missing: gaps });
  }

  if (action === "login") {
    const state = random(), nonce = random(), verifier = random();
    res.setHeader("Set-Cookie", cookie(SIGN_IN, seal("signin", { state, nonce, verifier }, SIGN_IN_S, env), SIGN_IN_S));
    return go(res, "https://vercel.com/oauth/authorize?" + new URLSearchParams({
      client_id: env.ADMIN_CLIENT_ID, redirect_uri: `${origin}/api/admin/callback`, response_type: "code", scope: "openid profile",
      state, nonce, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
    }));
  }

  if (action === "callback") {
    const started = open("signin", cookies(req)[SIGN_IN], env);
    const done = cookie(SIGN_IN, "", 0);
    const back = (problem) => {
      res.setHeader("Set-Cookie", done);
      return go(res, `/admin?problem=${problem}`);
    };
    if (!started || !same(started.state, req.query.state || "")) return back("again");
    if (req.query.error) return back(req.query.error === "access_denied" ? "denied" : "vercel");
    let user = null;
    try {
      const r = await fetch("https://api.vercel.com/login/oauth/token", {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "authorization_code", code: String(req.query.code || ""), redirect_uri: `${origin}/api/admin/callback`,
          client_id: env.ADMIN_CLIENT_ID, client_secret: env.ADMIN_CLIENT_SECRET, code_verifier: started.verifier,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const answer = await r.json();
      if (r.ok) user = identity(answer.id_token, started.nonce, env);
      else console.error("admin: Vercel refused the sign-in:", r.status, String(answer.error).slice(0, 60));
    } catch (e) {
      console.error("admin: Vercel did not answer:", e && e.name);
    }
    if (!user) return back("vercel");
    if (!allowed(user, env)) return back("denied");
    res.setHeader("Set-Cookie", [done, cookie(SESSION, seal("session", { user }, SESSION_S, env), SESSION_S)]);
    return go(res, "/admin");
  }

  if (action === "logout") {
    if (req.headers.origin !== origin) return res.status(403).json({ error: "Not from the website." });
    res.setHeader("Set-Cookie", cookie(SESSION, "", 0));
    return res.status(200).json({ ok: true });
  }

  if (action === "usage") {
    const session = open("session", cookies(req)[SESSION], env);
    // asked again each time, so someone taken off the list is out at once
    if (!session || !allowed(session.user, env)) return res.status(401).json({ error: "Sign in first." });
    if (!kept.data || req.query.fresh || Date.now() - kept.at > KEEP_MS) {
      let data = null;
      try {
        const r = await fetch(env.SHEET_URL.trim(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ read: true, token: env.SHEET_READ_TOKEN.trim() }),
          signal: AbortSignal.timeout(25000),
        });
        data = await r.json();
      } catch (e) {
        console.error("admin: the sheet did not answer:", e && e.name);
      }
      if (!data || !data.ok || !Array.isArray(data.phones)) {
        const why = !data ? "The sheet didn't answer. Check SHEET_URL, and that the script's access is Anyone."
          : data.error === "wrong token" ? "The sheet doesn't accept SHEET_READ_TOKEN."
          : "The sheet runs old code, or SHEET_URL is another address. Paste the new Code.gs and deploy a new version.";
        return res.status(502).json({ error: why });
      }
      kept = { at: Date.now(), data };
    }
    return res.status(200).json({ ...kept.data, at: kept.at, user: session.user.username || session.user.id });
  }

  return res.status(404).json({ error: "Nothing here." });
}
