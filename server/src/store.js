// Persistence layer.
// - If MONGODB_URI is set, swipes and matches are stored in MongoDB (recommended on Render,
//   because Render's free disk is wiped on every restart/redeploy).
// - Otherwise they are stored in a JSON file (data/db.json). Good for local dev and demos.
//
// Each user's state looks like:
// { swipes: { [profileId]: { action: "like" | "pass", at: ISOString } },
//   matches: [ { profileId, matchedAt: ISOString } ] }

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const emptyState = () => ({ swipes: {}, matches: [] });

// ---------- JSON file store ----------
function createJsonStore(filePath) {
  let cache = null;
  let writeChain = Promise.resolve();

  async function load() {
    if (cache) return cache;
    try {
      cache = JSON.parse(await fs.readFile(filePath, "utf8"));
    } catch {
      cache = { users: {} };
    }
    if (!cache.users) cache.users = {};
    return cache;
  }

  // Writes are queued so two swipes at the same time can't corrupt the file.
  function persist() {
    writeChain = writeChain.then(async () => {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      const tmp = `${filePath}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(cache, null, 2));
      await fs.rename(tmp, filePath);
    });
    return writeChain;
  }

  return {
    kind: "json",
    async getState(userId) {
      const db = await load();
      return db.users[userId] ?? emptyState();
    },
    async recordSwipe(userId, profileId, action, isMatch) {
      const db = await load();
      const state = (db.users[userId] ??= emptyState());
      if (state.swipes[profileId]) return { created: false };
      const now = new Date().toISOString();
      state.swipes[profileId] = { action, at: now };
      if (isMatch) state.matches.push({ profileId, matchedAt: now });
      await persist();
      return { created: true, matchedAt: isMatch ? now : null };
    },
    async reset(userId) {
      const db = await load();
      delete db.users[userId];
      await persist();
    },
  };
}

// ---------- MongoDB store ----------
async function createMongoStore(uri) {
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(uri);
  await client.connect();
  const users = client.db(process.env.MONGODB_DB || "coy_discover").collection("users");

  return {
    kind: "mongodb",
    async getState(userId) {
      const doc = await users.findOne({ _id: userId });
      return doc ? { swipes: doc.swipes ?? {}, matches: doc.matches ?? [] } : emptyState();
    },
    async recordSwipe(userId, profileId, action, isMatch) {
      const now = new Date().toISOString();
      const update = { $set: { [`swipes.${profileId}`]: { action, at: now } } };
      if (isMatch) update.$push = { matches: { profileId, matchedAt: now } };
      try {
        // The filter only matches if this profile was never swiped, so a swipe can't be recorded twice.
        const res = await users.updateOne(
          { _id: userId, [`swipes.${profileId}`]: { $exists: false } },
          update,
          { upsert: true }
        );
        const created = res.modifiedCount === 1 || res.upsertedCount === 1;
        return { created, matchedAt: created && isMatch ? now : null };
      } catch (err) {
        if (err?.code === 11000) return { created: false }; // already swiped
        throw err;
      }
    },
    async reset(userId) {
      await users.deleteOne({ _id: userId });
    },
  };
}

export async function createStore() {
  if (process.env.MONGODB_URI) {
    try {
      return await createMongoStore(process.env.MONGODB_URI);
    } catch (err) {
      console.error("Could not connect to MongoDB, falling back to JSON file:", err.message);
    }
  }
  const file = process.env.DATA_FILE || path.join(__dirname, "..", "data", "db.json");
  return createJsonStore(file);
}
