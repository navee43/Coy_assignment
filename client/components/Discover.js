"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, X, RotateCcw, WifiOff } from "lucide-react";
import Logo from "./Logo";
import SwipeCard from "./SwipeCard";
import MatchModal from "./MatchModal";
import MatchesList from "./MatchesList";
import { api } from "@/lib/api";

export default function Discover() {
  const [view, setView] = useState("discover"); // "discover" | "matches"
  const [status, setStatus] = useState("loading"); // "loading" | "ready" | "error"
  const [slow, setSlow] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [leavingId, setLeavingId] = useState(null);
  const [matches, setMatches] = useState([]);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [matchProfile, setMatchProfile] = useState(null);
  const [toast, setToast] = useState(null);

  const topCardRef = useRef(null);
  const toastTimer = useRef(null);
  // For each swipe we wait for BOTH the API reply and the fly-out animation
  // before showing "It's a match!", so the screen appears right as the card leaves.
  const pending = useRef(new Map());

  const showToast = useCallback((text, tone = "default") => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, tone });
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const loadFeed = useCallback(async () => {
    setStatus("loading");
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), 3500);
    try {
      const data = await api.feed();
      setProfiles(data.profiles);
      setStatus("ready");
    } catch {
      setStatus("error");
    } finally {
      clearTimeout(slowTimer);
    }
  }, []);

  const loadMatches = useCallback(async () => {
    setMatchesLoading(true);
    try {
      const data = await api.matches();
      setMatches(data.matches);
    } catch {
      /* the feed error state already tells the user the server is unreachable */
    } finally {
      setMatchesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    loadMatches();
  }, [loadFeed, loadMatches]);

  useEffect(() => {
    if (view === "matches") loadMatches();
  }, [view, loadMatches]);

  // Show the match screen once both the API reply and the animation are done.
  function settle(id) {
    const entry = pending.current.get(id);
    if (!entry || !entry.gone || entry.result === undefined) return;
    pending.current.delete(id);
    if (entry.result === "error") {
      // Swipe didn't save: put the card back on top so nothing is lost.
      setProfiles((list) => (list.some((p) => p.id === id) ? list : [entry.profile, ...list]));
      showToast("Couldn't save that swipe. Check your connection and try again.", "error");
      return;
    }
    if (entry.result?.match) {
      setToast(null);
      const matched = { ...entry.result.profile, matchedAt: entry.result.matchedAt };
      setMatches((list) => [matched, ...list.filter((m) => m.id !== matched.id)]);
      setMatchProfile(matched);
    }
  }

  function handleDecide(profile, dir) {
    setLeavingId(profile.id);
    pending.current.set(profile.id, { profile, gone: false, result: undefined });
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(12);

    if (dir === "right") showToast(`You liked ${profile.name}. They'll only know if it's mutual.`, "like");
    else showToast(`Passed on ${profile.name}. They'll never know.`);

    api
      .swipe(profile.id, dir === "right" ? "like" : "pass")
      .then((res) => {
        const entry = pending.current.get(profile.id);
        if (entry) entry.result = res;
        settle(profile.id);
      })
      .catch((err) => {
        const entry = pending.current.get(profile.id);
        if (entry) entry.result = err.status === 409 ? { match: false } : "error";
        settle(profile.id);
      });
  }

  function handleGone(profile) {
    setProfiles((list) => list.filter((p) => p.id !== profile.id));
    setLeavingId(null);
    const entry = pending.current.get(profile.id);
    if (entry) entry.gone = true;
    settle(profile.id);
  }

  const canSwipe =
    view === "discover" && status === "ready" && profiles.length > 0 && !leavingId && !matchProfile;

  const swipeTop = useCallback(
    (dir) => {
      if (canSwipe) topCardRef.current?.swipe(dir);
    },
    [canSwipe],
  );

  // Arrow keys on desktop.
  useEffect(() => {
    function onKey(e) {
      if (e.key === "ArrowRight") swipeTop("right");
      if (e.key === "ArrowLeft") swipeTop("left");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [swipeTop]);

  async function handleReset() {
    try {
      await api.reset();
      setMatches([]);
      await loadFeed();
      showToast("Demo reset. Everyone's back in your deck.");
    } catch {
      showToast("Couldn't reset right now.", "error");
    }
  }

  const visible = profiles.slice(0, 3);

  return (
    <div className="page discover">
      <header className="top-bar">
        <Logo />
        {status === "ready" && (
          <span className="count-pill" aria-live="polite">
            {profiles.length} left
          </span>
        )}
      </header>

      <h1 className="page-title">Discover</h1>

      <div className="pills" role="tablist" aria-label="Discover views">
        <button
          role="tab"
          aria-selected={view === "discover"}
          className={`pill ${view === "discover" ? "pill-active" : ""}`}
          onClick={() => setView("discover")}
        >
          For you
        </button>
        <button
          role="tab"
          aria-selected={view === "matches"}
          className={`pill ${view === "matches" ? "pill-active" : ""}`}
          onClick={() => setView("matches")}
        >
          Matches
          {matches.length > 0 && <span className="pill-count">{matches.length}</span>}
        </button>
      </div>

      {view === "discover" ? (
        <section className="deck-area">
          <div className="deck">
            {status === "loading" && (
              <div className="card card-skeleton" aria-busy="true">
                <div className="card-photo shimmer" />
                <div className="card-info">
                  <span className="line line-title shimmer" />
                  <span className="line shimmer" />
                  <span className="line line-short shimmer" />
                </div>
                {slow && (
                  <p className="slow-note">Waking up the server… free hosting can take up to a minute.</p>
                )}
              </div>
            )}

            {status === "error" && (
              <div className="empty-card state-card">
                <span className="state-icon">
                  <WifiOff size={26} />
                </span>
                <h3>Couldn&apos;t reach Coy</h3>
                <p>The server didn&apos;t answer. It may be waking up, so give it a moment.</p>
                <button className="btn btn-primary btn-small" onClick={loadFeed}>
                  Try again
                </button>
              </div>
            )}

            {status === "ready" && profiles.length === 0 && (
              <motion.div
                className="empty-card state-card"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <span className="stack-art" aria-hidden="true">
                  <i />
                  <i />
                  <i>
                    <Heart size={22} strokeWidth={2.4} />
                  </i>
                </span>
                <h3>You&apos;re all caught up</h3>
                <p>You&apos;ve seen everyone for now. Nobody you passed on will ever know.</p>
                <button className="btn btn-primary btn-small" onClick={() => setView("matches")}>
                  See your matches
                </button>
                <button className="link-btn" onClick={handleReset}>
                  <RotateCcw size={15} /> Reset demo
                </button>
              </motion.div>
            )}

            {status === "ready" &&
              visible
                .map((p, i) => (
                  <SwipeCard
                    key={p.id}
                    ref={i === 0 ? topCardRef : undefined}
                    profile={p}
                    depth={i}
                    onDecide={(dir) => handleDecide(p, dir)}
                    onGone={() => handleGone(p)}
                  />
                ))
                .reverse()}
          </div>

          {status !== "error" && !(status === "ready" && profiles.length === 0) && (
            <div className="actions">
              <button
                className="action action-pass"
                onClick={() => swipeTop("left")}
                disabled={!canSwipe}
                aria-label="Pass"
              >
                <X size={30} strokeWidth={2.8} />
              </button>
              <button
                className="action action-like"
                onClick={() => swipeTop("right")}
                disabled={!canSwipe}
                aria-label="Like"
              >
                <Heart size={32} strokeWidth={2.6} />
              </button>
            </div>
          )}
          <p className="note">
            Don&apos;t worry, they won&apos;t know unless it&apos;s mutual.
            <span className="kbd-hint"> Tip: use ← → keys.</span>
          </p>
        </section>
      ) : (
        <section className="matches-area">
          <MatchesList matches={matches} loading={matchesLoading} onDiscover={() => setView("discover")} />
        </section>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className={`toast toast-${toast.tone}`}
            role="status"
            initial={{ y: -24, opacity: 0, x: "-50%" }}
            animate={{ y: 0, opacity: 1, x: "-50%" }}
            exit={{ y: -16, opacity: 0, x: "-50%" }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
          >
            {toast.tone === "like" && <Heart size={16} fill="currentColor" strokeWidth={0} />}
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      <MatchModal
        profile={matchProfile}
        onClose={() => setMatchProfile(null)}
        onViewMatches={() => {
          setMatchProfile(null);
          setView("matches");
        }}
      />
    </div>
  );
}
