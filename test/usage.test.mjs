// The usage page's password and data, without the internet: node --test test/usage.test.mjs
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/usage/[action].js";

const HOST = "dashology.vercel.app";
const PASSWORD = "a long enough one";
beforeEach(() => Object.assign(process.env, { USAGE_PASSWORD: PASSWORD, SHEET_URL: "https://script.example/exec", SHEET_READ_TOKEN: "r".repeat(64) }));

async function call(action, { method = action === "data" ? "GET" : "POST", query = {}, headers = {}, cookie, body, ip = "1.1.1.1" } = {}) {
  const out = { status: 200, headers: {}, body: null };
  const res = { setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; }, status: (s) => { out.status = s; return res; }, json: (b) => { out.body = b; return res; } };
  await handler({ method, body, query: { action, ...query }, headers: { host: HOST, origin: `https://${HOST}`, "x-real-ip": ip, ...(cookie && { cookie }), ...headers } }, res);
  return out;
}
const login = (password, more) => call("login", { body: { password }, ...more });
const session = async () => (await login(PASSWORD)).headers["set-cookie"].split(";")[0];

test("only the password opens a session", async () => {
  const ok = await login(PASSWORD);
  assert.equal(ok.status, 200);
  assert.match(ok.headers["set-cookie"], /^__Host-usage=\d+\.[\w-]+; Path=\/; Max-Age=\d+; HttpOnly; Secure; SameSite=Strict$/);
  for (const [i, bad] of ["", "wrong", PASSWORD + "x", undefined, { a: 1 }].entries()) {
    const no = await login(bad, { ip: `2.0.0.${i}` });
    assert.deepEqual([no.status, no.headers["set-cookie"]], [401, undefined]);
  }
  assert.equal((await call("login", { body: "not json", ip: "2.0.0.9" })).status, 401);
  assert.equal((await login(PASSWORD, { headers: { origin: "https://evil.example" } })).status, 403);
});

test("guessing is stopped after five wrong ones, for that address only", async () => {
  await Promise.all([1, 2, 3, 4, 5].map((n) => login("guess" + n, { ip: "3.3.3.3" })));
  assert.equal((await login(PASSWORD, { ip: "3.3.3.3" })).status, 429);
  assert.equal((await login(PASSWORD, { ip: "4.4.4.4" })).status, 200);
});

test("the website's own count needs a session too", async () => {
  assert.equal((await call("downloads", { method: "GET" })).status, 401);
});

test("the data needs a session, and a new password ends it", async () => {
  const cookie = await session();
  const real = globalThis.fetch;
  let asked = 0;
  globalThis.fetch = async (url, o) => {
    asked++;
    assert.deepEqual(JSON.parse(o.body), { read: true, token: "r".repeat(64) });
    return Response.json({ ok: true, phones: [], days: [], features: [], settings: [] });
  };
  try {
    const mac = cookie.split(".")[1];
    for (const no of [undefined, "__Host-usage=", "__Host-usage=9999999999999.x", `__Host-usage=9999999999999.${mac}`, cookie.slice(0, -2)]) {
      assert.equal((await call("data", { cookie: no })).status, 401);
    }
    assert.equal(asked, 0);
    const got = await call("data", { cookie });
    assert.deepEqual([got.status, got.headers["cache-control"]], [200, "no-store"]);
    await call("data", { cookie });
    assert.equal(asked, 1); // kept for a minute
    await call("data", { cookie, query: { fresh: "1" } });
    assert.equal(asked, 2);
    globalThis.fetch = async () => Response.json({ ok: false, error: "TypeError" });
    assert.match((await call("data", { cookie, query: { fresh: "1" } })).body.error, /old version/);
    process.env.USAGE_PASSWORD = "another long one";
    assert.equal((await call("data", { cookie })).status, 401);
  } finally {
    globalThis.fetch = real;
  }
});

test("without its settings, with a short password, elsewhere or the wrong way nothing opens", async () => {
  assert.equal((await call("data", { headers: { host: "evil.example" } })).status, 403);
  assert.equal((await call("login", { method: "GET" })).status, 405);
  assert.equal((await call("constructor")).status, 404);
  assert.match((await call("logout")).headers["set-cookie"], /Max-Age=0/);
  process.env.USAGE_PASSWORD = "short";
  assert.equal((await login("short")).status, 503);
  delete process.env.USAGE_PASSWORD;
  const no = await login("");
  assert.equal(no.status, 503);
  assert.match(no.body.error, /USAGE_PASSWORD/);
});
