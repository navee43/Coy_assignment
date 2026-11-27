import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Soft colours from Coy's palette, used as card backgrounds.
const ACCENTS = ["#E6E0FF", "#FFE3D3", "#FFE1EC", "#DDF3E6", "#DCEBFF", "#FFF1BF"];

export const profiles = JSON.parse(
  readFileSync(path.join(__dirname, "..", "data", "profiles.json"), "utf8")
).map((p, i, all) => ({
  ...p,
  accent: ACCENTS[i % ACCENTS.length],
  // nth profile with the same look, so every avatar gets a different hairstyle
  index: all.slice(0, i).filter((q) => q.look === p.look).length,
}));

export const profileById = new Map(profiles.map((p) => [p.id, p]));

// What the client is allowed to see. `likesUser` is NEVER sent to the client.
export function toPublic(p) {
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    college: p.college,
    bio: p.bio,
    interests: p.interests,
    photo: `/avatars/${p.id}.svg`,
    accent: p.accent,
  };
}

// Stable shuffle per user (same order on every reload, different for each user).
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledFor(userId) {
  const rand = mulberry32(hash(userId));
  const list = [...profiles];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
