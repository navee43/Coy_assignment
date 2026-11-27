import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";

// Hand-picked hairstyles so each illustration fits the profile.
const HAIR = {
  f: ["variant63", "variant58", "variant57", "variant48", "variant47", "variant46", "variant45", "variant43",
      "variant41", "variant39", "variant37", "variant36", "variant28", "variant23", "variant10", "variant08",
      "variant04", "variant02", "variant59", "variant62"],
  m: ["variant56", "variant55", "variant54", "variant53", "variant52", "variant49", "variant44", "variant38",
      "variant35", "variant34", "variant33", "variant31", "variant27", "variant25", "variant24", "variant21",
      "variant19", "variant18", "variant17", "variant16", "variant15", "variant06", "variant05", "variant01"],
};

const cache = new Map();

// Illustrated placeholder photo for a profile, on the profile's accent colour.
export function avatarSvg(profile, index) {
  if (cache.has(profile.id)) return cache.get(profile.id);
  const look = profile.look === "m" ? "m" : "f";
  const options = HAIR[look];
  const svg = createAvatar(notionists, {
    seed: `${profile.name}-${profile.id}`,
    hair: [options[index % options.length]],
    beardProbability: look === "m" ? 30 : 0,
    backgroundColor: [profile.accent.replace("#", "")],
    scale: 110,
    translateY: 6,
  }).toString();
  cache.set(profile.id, svg);
  return svg;
}
