"use client";

import { useImperativeHandle, useState } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { photoUrl } from "@/lib/api";

const SWIPE_DISTANCE = 110; // px the card must travel to count as a swipe
const SWIPE_VELOCITY = 650; // or a quick flick

export const CHIP_COLORS = ["#E6E0FF", "#FFE3D3", "#FFE1EC", "#DDF3E6"];

export function Avatar({ profile, className = "" }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`avatar ${className}`} style={{ background: profile.accent }}>
      {failed ? (
        <span className="avatar-initial">{profile.name[0]}</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl(profile.photo)} alt="" draggable={false} onError={() => setFailed(true)} />
      )}
    </span>
  );
}

/**
 * One profile card. Only the top card (depth 0) can be dragged.
 * - onDecide(dir) fires the moment a swipe is committed (used to call the API right away)
 * - onGone(dir) fires when the fly-out animation finishes (used to remove the card)
 * The parent can also trigger a swipe with ref.current.swipe("left" | "right").
 */
export default function SwipeCard({ ref, profile, depth, onDecide, onGone }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-260, 0, 260], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [20, 110], [0, 1]);
  const passOpacity = useTransform(x, [-110, -20], [1, 0]);
  const likeTint = useTransform(x, [0, 180], [0, 0.28]);
  const passTint = useTransform(x, [-180, 0], [0.32, 0]);
  const [imgFailed, setImgFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const isTop = depth === 0;

  function flyOut(dir, velocity = 0) {
    if (leaving) return;
    setLeaving(true);
    onDecide?.(dir);
    const distance = (typeof window !== "undefined" ? window.innerWidth : 600) + 240;
    animate(x, dir === "right" ? distance : -distance, {
      type: "tween",
      ease: [0.32, 0.72, 0.35, 1],
      duration: Math.max(0.22, 0.42 - Math.min(Math.abs(velocity), 2000) / 10000),
      onComplete: () => onGone?.(dir),
    });
    animate(y, y.get() + 40, { duration: 0.4 });
  }

  useImperativeHandle(ref, () => ({ swipe: (dir) => flyOut(dir) }));

  function handleDragEnd(_e, info) {
    const { offset, velocity } = info;
    if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) return flyOut("right", velocity.x);
    if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) return flyOut("left", velocity.x);
    animate(x, 0, { type: "spring", stiffness: 500, damping: 32 });
    animate(y, 0, { type: "spring", stiffness: 500, damping: 32 });
  }

  return (
    // Outer layer: position in the stack (cards behind are smaller and lower).
    <motion.div
      className="card-slot"
      data-depth={depth}
      style={{ zIndex: 10 - depth }}
      initial={{ scale: 1 - (depth + 1) * 0.045, y: (depth + 1) * 16, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.045, y: depth * 16, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
    >
      {/* Inner layer: the draggable card. */}
      <motion.article
        className={`card ${isTop ? "card-top" : ""}`}
        style={{ x, y, rotate }}
        drag={isTop && !leaving}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        whileDrag={{ cursor: "grabbing" }}
        aria-hidden={!isTop}
        aria-label={isTop ? `${profile.name}, ${profile.age}, ${profile.college}` : undefined}
      >
        <div className="card-photo" style={{ background: profile.accent }}>
          {imgFailed ? (
            <span className="card-initial">{profile.name[0]}</span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl(profile.photo)}
              alt={`${profile.name}'s photo`}
              draggable={false}
              onError={() => setImgFailed(true)}
            />
          )}
          <motion.div className="tint tint-like" style={{ opacity: likeTint }} />
          <motion.div className="tint tint-pass" style={{ opacity: passTint }} />
          <motion.div className="stamp stamp-like" style={{ opacity: likeOpacity }}>
            Like
          </motion.div>
          <motion.div className="stamp stamp-pass" style={{ opacity: passOpacity }}>
            Pass
          </motion.div>
        </div>

        <div className="card-info">
          <h2 className="card-name">
            {profile.name}
            <span className="card-age">{profile.age}</span>
          </h2>
          <p className="card-college">
            <GraduationCap size={17} strokeWidth={2.2} />
            {profile.college}
          </p>
          <p className="card-bio">{profile.bio}</p>
          <ul className="chips">
            {profile.interests.map((tag, i) => (
              <li key={tag} className="chip" style={{ background: CHIP_COLORS[i % CHIP_COLORS.length] }}>
                {tag}
              </li>
            ))}
          </ul>
        </div>
      </motion.article>
    </motion.div>
  );
}
