// The admin page's sign-in and data, without the internet: node --test test/
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import handler, { allowed, identity, open, seal } from "../api/admin/[action].js";

const ENV = { ADMIN_CLIENT_ID: "cl_1", ADMIN_CLIENT_SECRET: "s3cret", ADMIN_USERS: "owner, id_2", SHEET_URL: "https://script.example/exec", SHEET_READ_TOKEN: "read" };
const HOST = "dashology.vercel.app";
beforeEach(() => Object.assign(process.env, ENV));

async function call(action, { method = "GET", query = {}, headers = {}, cookie } = {}) {
  const out = { status: 200, headers: {}, body: null };
  const res = {
    setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; }, status: (s) => { out.status = s; return res; },
    json: (b) => { out.body = b; return res; }, end: () => res,
  };
  await handler({ method, query: { action, ...query }, headers: { host: HOST, ...(cookie && { cookie }), ...headers } }, res);
  return out;
}
const pair = (c) => c.split(";")[0];

async function signIn(claims = {}, { state, token = 200 } = {}) {
  const login = await call("login");
  const to = new URL(login.headers.location);
  const real = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    assert.equal(url, "https://api.vercel.com/login/oauth/token");
    assert.equal(o.body.get("client_secret"), "s3cret");
    const c = { iss: "https://vercel.com", aud: "cl_1", sub: "id_1", preferred_username: "owner", nonce: to.searchParams.get("nonce"), exp: Date.now() / 1000 + 60, ...claims };
    return Response.json({ id_token: `h.${Buffer.from(JSON.stringify(c)).toString("base64url")}.s` }, { status: token });
  };
  try {
    return await call("callback", { cookie: pair(login.headers["set-cookie"]), query: { code: "c", state: state ?? to.searchParams.get("state") } });
  } finally {
    globalThis.fetch = real;
  }
}

test("signing in: Vercel's page with PKCE, then a session for the owner only", async () => {
  const login = await call("login");
  const to = new URL(login.headers.location);
  assert.equal(to.origin + to.pathname, "https://vercel.com/oauth/authorize");
  assert.equal(to.searchParams.get("redirect_uri"), `https://${HOST}/api/admin/callback`);
  assert.equal(to.searchParams.get("code_challenge_method"), "S256");
  assert.match(login.headers["set-cookie"], /^__Host-.*HttpOnly; Secure; SameSite=Lax$/);

  const ok = await signIn();
  assert.equal(ok.headers.location, "/admin");
  assert.equal(ok.headers["set-cookie"].length, 2);
  const quiet = console.error;
  console.error = () => {};
  try {
    for (const [claims, how, problem] of [
      [{ sub: "id_9", preferred_username: "someone" }, {}, "denied"],
      [{ nonce: "other" }, {}, "vercel"], [{ aud: "cl_2" }, {}, "vercel"], [{ iss: "https://evil.example" }, {}, "vercel"], [{ exp: 1 }, {}, "vercel"],
      [{}, { state: "x" }, "again"], [{}, { token: 400 }, "vercel"],
    ]) {
      const no = await signIn(claims, how);
      assert.equal(no.headers.location, `/admin?problem=${problem}`);
      assert.match(no.headers["set-cookie"], /^__Host-admin-signin=;/); // and no session
    }
  } finally {
    console.error = quiet;
  }
  assert.equal((await call("callback", { query: { code: "c", state: "" } })).headers.location, "/admin?problem=again");
});

test("the usage log needs a session, checked against the list each time", async () => {
  const session = pair((await signIn()).headers["set-cookie"][1]);
  const real = globalThis.fetch;
  let asked = 0;
  globalThis.fetch = async (url, o) => {
    asked++;
    assert.equal(url, ENV.SHEET_URL);
    assert.deepEqual(JSON.parse(o.body), { read: true, token: "read" });
    return Response.json({ ok: true, phones: [], days: [], features: [], settings: [], sheet: "https://docs.google.com/x" });
  };
  try {
    const started = pair((await call("login")).headers["set-cookie"]).split("=")[1];
    for (const cookie of [undefined, "__Host-admin=x.y", `__Host-admin=${started}`, session.slice(0, -2)]) {
      assert.equal((await call("usage", { cookie })).status, 401);
    }
    assert.equal(asked, 0);
    const got = await call("usage", { cookie: session });
    assert.deepEqual([got.status, got.body.user, got.headers["cache-control"]], [200, "owner", "no-store"]);
    await call("usage", { cookie: session });
    assert.equal(asked, 1); // kept for a minute
    await call("usage", { cookie: session, query: { fresh: "1" } });
    assert.equal(asked, 2);
    process.env.ADMIN_USERS = "another";
    assert.equal((await call("usage", { cookie: session })).status, 401);
  } finally {
    globalThis.fetch = real;
  }
});

test("without its settings, on another host or with the wrong method nothing opens", async () => {
  assert.equal((await call("login", { headers: { host: "evil.example" } })).status, 403);
  assert.equal((await call("logout")).status, 405);
  assert.equal((await call("logout", { method: "POST", headers: { origin: "https://evil.example" } })).status, 403);
  assert.match((await call("logout", { method: "POST", headers: { origin: `https://${HOST}` } })).headers["set-cookie"], /Max-Age=0/);
  delete process.env.ADMIN_USERS;
  assert.deepEqual((await call("usage")).body.missing, ["ADMIN_USERS"]);
  assert.equal((await call("login")).headers.location, "/admin?problem=setup");
  assert.equal(allowed({ id: "", username: "" }, { ADMIN_USERS: "" }), false);
});

test("a cookie is only good for its purpose and its time", () => {
  const c = seal("session", { user: { id: "id_2" } }, 10, ENV, 1000);
  assert.equal(open("session", c, ENV, 2000).user.id, "id_2");
  assert.equal(open("session", c, ENV, 12000), null);
  assert.equal(open("signin", c, ENV, 2000), null);
  assert.equal(open("session", c, { ...ENV, ADMIN_CLIENT_SECRET: "new" }, 2000), null);
  assert.equal(identity("nonsense", "n", ENV), null);
});
