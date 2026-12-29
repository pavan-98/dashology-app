// The website's own download count, with a stand-in for the Blob store: node --test test/downloads.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { count, counted } from "../api/_downloads.js";
import handler from "../api/downloads.js";

function store() {
  let body = null, etag = 0;
  class BlobNotFoundError extends Error {}
  return {
    puts: 0, BlobNotFoundError,
    async head(path) {
      assert.equal(path, "downloads/development.json");
      if (body === null) throw new BlobNotFoundError();
      return { etag: `"${etag}"` };
    },
    async get(path, o) {
      assert.deepEqual([path, o], ["downloads/development.json", { access: "private", useCache: false }]);
      return body === null ? null : { statusCode: 200, stream: new Response(body).body, blob: { etag: `W/"${etag}"` } };
    },
    async put(path, text, o) {
      await new Promise((r) => setTimeout(r, 5));
      if (o.ifMatch ? o.ifMatch !== `"${etag}"` : body !== null) throw new Error("changed meanwhile");
      this.puts++; etag++; body = text;
    },
  };
}

test("each download adds one to its day and app, also at the same moment", async () => {
  const s = store(), a = new Date("2026-12-29T10:00:00Z"), b = new Date("2026-12-30T10:00:00Z");
  assert.deepEqual(await counted(s), {});
  await count("android", a, s);
  await Promise.all([count("android", a, s), count("iphone", a, s)]);
  await count("iphone", b, s);
  assert.deepEqual(await counted(s), { "2026-12-29": { android: 2, iphone: 1 }, "2026-12-30": { iphone: 1 } });
  await assert.rejects(count("windows", a, s), TypeError);
});

test("a day stops at its limit", async () => {
  const s = store(), a = new Date("2026-12-29T10:00:00Z");
  for (let i = 0; i < 50; i++) assert.equal(await count("android", a, s), true);
  assert.equal(await count("iphone", a, s), false);
  assert.equal(s.puts, 50);
});

test("only the website's own buttons are taken", async () => {
  const call = async (method, origin, body) => {
    const res = { setHeader() {}, status(n) { this.code = n; return this; }, json() { return this; }, end() { return this; } };
    await handler({ method, headers: { origin }, body }, res);
    return res.code;
  };
  assert.equal(await call("GET", "https://dashology.vercel.app"), 405);
  assert.equal(await call("POST", "https://evil.example", '{"app":"android"}'), 403);
  assert.equal(await call("POST", "https://dashology.vercel.app", '{"app":"windows"}'), 400);
  assert.equal(await call("POST", "https://dashology.vercel.app", "nonsense"), 400);
});
