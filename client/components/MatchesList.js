"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, GraduationCap, MessageCircle, X } from "lucide-react";
import { Avatar, CHIP_COLORS } from "./SwipeCard";

function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function MatchesList({ matches, loading, onDiscover }) {
  const [open, setOpen] = useState(null);

  if (loading && matches.length === 0) {
    return (
      <div className="list">
        {[0, 1, 2].map((i) => (
          <div key={i} className="row row-skeleton">
            <span className="avatar shimmer" />
            <span className="row-lines">
              <span className="line shimmer" />
              <span className="line line-short shimmer" />
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="empty-card">
        <h3>No matches yet</h3>
        <p>When someone you liked has liked you too, they show up here. Nobody else ever finds out.</p>
        <button className="btn btn-primary btn-small" onClick={onDiscover}>
          Keep discovering
        </button>
      </div>
    );
  }

  return (
    <>
      <p className="list-caption">
        {matches.length} mutual {matches.length === 1 ? "match" : "matches"}
      </p>
      <ul className="list">
        {matches.map((m, i) => (
          <motion.li
            key={m.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 8) * 0.04 }}
          >
            <button className="row" onClick={() => setOpen(m)}>
              <Avatar profile={m} />
              <span className="row-text">
                <span className="row-title">
                  {m.name}, {m.age}
                </span>
                <span className="row-sub">{m.college}</span>
              </span>
              <span className="row-meta">
                {Date.now() - new Date(m.matchedAt).getTime() < 3600_000 && <span className="new-dot" />}
                <span className="row-time">{timeAgo(m.matchedAt)}</span>
              </span>
              <ChevronRight size={20} className="row-chevron" />
            </button>
          </motion.li>
        ))}
      </ul>

      <AnimatePresence>
        {open && (
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <motion.div
              className="sheet profile-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={`${open.name}'s profile`}
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="icon-btn sheet-close" onClick={() => setOpen(null)} aria-label="Close">
                <X size={22} />
              </button>
              <div className="profile-sheet-head">
                <Avatar profile={open} className="avatar-lg" />
                <div>
                  <h3 className="sheet-title">
                    {open.name}, {open.age}
                  </h3>
                  <p className="card-college">
                    <GraduationCap size={17} strokeWidth={2.2} />
                    {open.college}
                  </p>
                </div>
              </div>
              <p className="card-bio card-bio-full">{open.bio}</p>
              <ul className="chips">
                {open.interests.map((tag, i) => (
                  <li key={tag} className="chip" style={{ background: CHIP_COLORS[i % CHIP_COLORS.length] }}>
                    {tag}
                  </li>
                ))}
              </ul>
              <div className="sheet-actions">
                <button className="btn btn-primary" disabled title="Chat lives in Coy's Chats tab">
                  <MessageCircle size={18} /> Chat (coming soon)
                </button>
              </div>
              <p className="fine-print">You matched {timeAgo(open.matchedAt)}.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
