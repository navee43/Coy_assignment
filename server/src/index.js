import express from "express";
import cors from "cors";
import { createStore } from "./store.js";
import { profiles, profileById, toPublic, shuffledFor } from "./profiles.js";
import { avatarSvg } from "./avatars.js";

const PORT = process.env.PORT || 4000;

// Comma-separated list of allowed frontend origins, e.g.
// CLIENT_ORIGIN=https://coy-discover.vercel.app,http://localhost:3000
// Leave empty to allow any origin (fine for a demo).
const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

const app = express();
app.disable("x-powered-by");
app.use(
  cors({
    origin: allowedOrigins.length === 0 ? true : allowedOrigins,
    allowedHeaders: ["Content-Type", "X-User-Id"],
  })
);
app.use(express.json({ limit: "10kb" }));

// No real auth: there is one logged-in user per browser.
// The frontend sends a random id in X-User-Id so every reviewer gets their own fresh demo.
app.use((req, _res, next) => {
  const raw = req.get("x-user-id") || "";
  req.userId = /^[A-Za-z0-9_-]{1,64}$/.test(raw) ? raw : "me";
  next();
});

const store = await createStore();

app.get("/", (_req, res) => {
  res.json({ name: "Coy Discover API", endpoints: ["GET /feed", "POST /swipe", "GET /matches"] });
});

app.get("/health", (_req, res) => res.json({ ok: true, store: store.kind }));

// GET /feed -> profiles the user has not swiped on yet.
// The order is shuffled per user so people who already liked you are not grouped together
// (otherwise the order itself would leak who likes you).
app.get("/feed", async (req, res, next) => {
  try {
    const { swipes } = await store.getState(req.userId);
    const feed = shuffledFor(req.userId)
      .filter((p) => !swipes[p.id])
      .map(toPublic);
    res.json({ profiles: feed, total: profiles.length, remaining: feed.length });
  } catch (err) {
    next(err);
  }
});

// POST /swipe { profileId, action: "like" | "pass" } -> { match, matchedAt?, profile? }
app.post("/swipe", async (req, res, next) => {
  try {
    const { profileId, action } = req.body ?? {};
    if (action !== "like" && action !== "pass") {
      return res.status(400).json({ error: "action must be 'like' or 'pass'" });
    }
    const profile = profileById.get(profileId);
    if (!profile) return res.status(404).json({ error: "Profile not found" });

    // A match only happens when the user likes someone who has already liked them.
    const isMatch = action === "like" && profile.likesUser === true;
    const result = await store.recordSwipe(req.userId, profile.id, action, isMatch);

    if (!result.created) {
      return res.status(409).json({ error: "You already swiped on this profile" });
    }

    // Privacy: likes and passes on non-likers return exactly the same body,
    // so the API never reveals whether someone liked you unless it is mutual.
    if (isMatch) {
      return res.json({ match: true, matchedAt: result.matchedAt, profile: toPublic(profile) });
    }
    return res.json({ match: false });
  } catch (err) {
    next(err);
  }
});

// GET /matches -> mutual matches only, newest first.
app.get("/matches", async (req, res, next) => {
  try {
    const { matches } = await store.getState(req.userId);
    const list = matches
      .map((m) => {
        const p = profileById.get(m.profileId);
        return p ? { ...toPublic(p), matchedAt: m.matchedAt } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.matchedAt.localeCompare(a.matchedAt));
    res.json({ matches: list });
  } catch (err) {
    next(err);
  }
});

// POST /reset -> clears this user's swipes and matches (handy for demos).
app.post("/reset", async (req, res, next) => {
  try {
    await store.reset(req.userId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Placeholder profile photos, generated locally so there is no dependency on outside image hosts.
app.get("/avatars/:id.svg", (req, res) => {
  const profile = profileById.get(req.params.id);
  if (!profile) return res.status(404).end();
  res.set("Content-Type", "image/svg+xml");
  res.set("Cache-Control", "public, max-age=604800, immutable");
  res.send(avatarSvg(profile, profile.index));
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

app.listen(PORT, () => {
  console.log(`Coy Discover API on http://localhost:${PORT} (store: ${store.kind})`);
});
