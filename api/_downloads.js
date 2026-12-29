// The website's own count of downloads started from its buttons: one small JSON file in the private Blob store the feedback goes to,
// { "2026-12-29": { "android": 3, "iphone": 1 } }. Only numbers. The files are on GitHub, whose count has these downloads too.
const APPS = ["android", "iphone"];
/** Writes a day at most: the store's free allowance is shared with the feedback form. */
const DAY_MAX = 50;

const file = () => `downloads/${process.env.VERCEL_ENV || "development"}.json`;

async function stored(blob) {
  const found = await blob.get(file(), { access: "private", useCache: false });
  return found ? JSON.parse(await new Response(found.stream).text()) : {};
}

/** The stored file's version, null without one. From head(), as get()'s may be a weak one, which a write doesn't take. */
async function version(blob) {
  try {
    return (await blob.head(file())).etag;
  } catch (e) {
    if (e instanceof blob.BlobNotFoundError) return null;
    throw e;
  }
}

/** The days counted so far. */
export async function counted(blob) {
  return stored(blob || await import("@vercel/blob"));
}

/** One more for an app; false when the day is full. Two at the same moment: the later one reads again and adds to it. */
export async function count(app, now = new Date(), blob) {
  if (!APPS.includes(app)) throw new TypeError("Unknown app");
  const store = blob || await import("@vercel/blob");
  const day = now.toISOString().slice(0, 10);
  for (let left = 3; ; left--) {
    // the version before the contents: a change in between makes the write fail, never lose a count
    const etag = await version(store), days = await stored(store);
    const today = { ...days[day] };
    if (APPS.reduce((n, a) => n + (today[a] || 0), 0) >= DAY_MAX) return false;
    today[app] = (today[app] || 0) + 1;
    try {
      await store.put(file(), JSON.stringify({ ...days, [day]: today }), { access: "private", contentType: "application/json", ...(etag ? { ifMatch: etag } : { allowOverwrite: false }) });
      return true;
    } catch (e) {
      if (!left) throw e;
      await new Promise((done) => setTimeout(done, 100 + Math.random() * 300));
    }
  }
}
