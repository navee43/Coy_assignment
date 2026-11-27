"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, X } from "lucide-react";
import { Avatar } from "./SwipeCard";

const BURST = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 120 + (i % 3) * 34;
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist * 0.8,
    color: ["#FF3D7F", "#B9A8FF", "#FFB38A", "#17141F"][i % 4],
    heart: i % 2 === 0,
    delay: (i % 4) * 0.03,
  };
});

export default function MatchModal({ profile, onClose, onViewMatches }) {
  useEffect(() => {
    if (!profile) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [profile, onClose]);

  return (
    <AnimatePresence>
      {profile && (
        <motion.div
          className="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="sheet match-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="match-title"
            initial={{ y: 60, scale: 0.92, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 40, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="icon-btn sheet-close" onClick={onClose} aria-label="Close">
              <X size={22} />
            </button>

            <div className="match-hero">
              {BURST.map((b, i) => (
                <motion.span
                  key={i}
                  className="burst"
                  style={{ color: b.color }}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                  animate={{ x: b.x, y: b.y, scale: 1, opacity: 0 }}
                  transition={{ duration: 1.1, delay: 0.15 + b.delay, ease: "easeOut" }}
                >
                  {b.heart ? <Heart size={14} fill="currentColor" strokeWidth={0} /> : <i />}
                </motion.span>
              ))}

              <motion.div
                className="match-avatar match-avatar-you"
                initial={{ x: -50, rotate: -18, opacity: 0 }}
                animate={{ x: 0, rotate: -8, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.05 }}
              >
                <span className="you-face">You</span>
              </motion.div>
              <motion.div
                className="match-avatar match-avatar-them"
                initial={{ x: 50, rotate: 18, opacity: 0 }}
                animate={{ x: 0, rotate: 8, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.05 }}
              >
                <Avatar profile={profile} className="avatar-fill" />
              </motion.div>
              <motion.span
                className="match-heart"
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.35, 1] }}
                transition={{ duration: 0.55, delay: 0.3 }}
              >
                <Heart size={26} fill="currentColor" strokeWidth={0} />
              </motion.span>
            </div>

            <h2 id="match-title" className="match-title">
              It&apos;s a match!
            </h2>
            <p className="match-text">
              You and <strong>{profile.name}</strong> both liked each other. Only you two can see this.
            </p>

            <div className="sheet-actions">
              <button className="btn btn-primary" onClick={onViewMatches}>
                Say hi to {profile.name}
              </button>
              <button className="btn btn-ghost" onClick={onClose}>
                Keep swiping
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
