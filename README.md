# Coy · Discover tab

A swipe-based **Discover** tab for [Coy](https://app.getcoy.com), built as a standalone app.
Swipe right to like, left to pass. A match only happens when both people liked each other, and **nobody ever learns who liked them unless it's mutual**, which is Coy's core promise.

| Discover | Swiping | It's a match | Matches |
| --- | --- | --- | --- |
| ![Discover](docs/1_discover.png) | ![Swipe](docs/2_drag_like.png) | ![Match](docs/4_match.png) | ![Matches](docs/6_matches.png) |

**Live demo:** [https://client-gray-delta-56.vercel.app/·](https://client-gray-delta-56.vercel.app/) **API:** https://coy-assignment-tacw.onrender.com/

---

## Features

- **Coy look and feel:** bold black outlines, offset shadows, hot pink and soft lavender/peach, the same pill filters, list rows, modals and bottom tab bar as the Coy app.
- **Tab bar** with a blank placeholder **Home** tab and the **Discover** tab.
- **Swipe deck:** one card at a time with the next ones stacked behind.
  - Drag with a finger or mouse (the card tilts and a LIKE/PASS stamp fades in), or use the ✕ / ♥ buttons, or the ← / → keys on desktop.
  - Smooth spring animations, a short vibration on phones, and a toast after every swipe ("You liked Aanya. They'll only know if it's mutual.").
- **"It's a match!" screen** the moment a mutual like happens.
- **Matches view** listing every mutual match, with a profile sheet on tap.
- **Clear states:** loading skeleton, "waking up the server" note for Render's free tier, offline/error card with retry, and an "all caught up" empty state with a **Reset demo** link.
- **32 seeded profiles** (name, age, illustrated placeholder photo, bio, college, interests). 12 of them have already liked you, so matches happen during a demo.
- **Persistence:** swipes and matches survive page reloads (JSON file by default, MongoDB optional).
- **Mobile-first:** fits from small phones (iPhone SE) up to desktop, and respects phone safe areas (notch / home bar).

## How privacy is protected

- Which seeded profiles like you (`likesUser`) lives **only on the server** and is never sent to the browser.
- `POST /swipe` returns **exactly the same body** (`{ "match": false }`) for every pass (even on someone who liked you) and for a like on someone who hasn't liked you. The only different answer is a real match.
- The feed order is shuffled per user, so people who like you are not grouped together (the order itself can't give them away).
- A profile you swiped on is filtered out on the server and can never be swiped twice (the API returns `409`).

## Tech stack

| Part | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, Framer Motion (gestures and animations), Lucide icons |
| Backend | Node.js + Express 5 |
| Data | JSON file (`server/data/db.json`) by default, **or MongoDB** when `MONGODB_URI` is set |
| Hosting | Frontend on **Vercel**, API on **Render** |


## API

Base URL: `http://localhost:4000` locally, your Render URL in production.

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/feed` | Profiles you haven't swiped on yet → `{ profiles, total, remaining }` |
| `POST` | `/swipe` | Body `{ "profileId": "p01", "action": "like" \| "pass" }` → `{ "match": false }` or `{ "match": true, "matchedAt", "profile" }` |
| `GET` | `/matches` | Your mutual matches, newest first → `{ matches }` |
| `POST` | `/reset` | Clears your swipes and matches (demo helper) |
| `GET` | `/health` | `{ ok, store }`, used by Render's health check |
| `GET` | `/avatars/:id.svg` | Illustrated placeholder photo for a profile |

Errors: `400` bad action, `404` unknown profile, `409` already swiped.

## Project structure

```
coy-discover/
├── client/                 # Next.js app → deploy to Vercel
│   ├── app/                # layout, Home (blank), /discover
│   ├── components/         # Discover, SwipeCard, MatchModal, MatchesList, TabBar, Logo
│   └── lib/api.js          # API client
├── server/                 # Express API → deploy to Render
│   ├── data/profiles.json  # 32 seeded profiles
│   └── src/                # index.js (routes), store.js (JSON/Mongo), profiles.js, avatars.js
├── docs/                   # screenshots
└── render.yaml             # Render blueprint
```

## Run it locally

Needs Node.js 20.9 or newer.

```bash
# 1. API
cd server
npm install
npm run dev            # http://localhost:4000

# 2. Frontend (new terminal)
cd client
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000
npm run dev            # http://localhost:3000/discover
```


## Product decisions

- **Same visual language as Coy** so the tab feels native: black 2.5px outlines, offset shadows, pink primary actions, pill filters, list rows like "Your crushes", modal sheets like "Add a crush".
- **Matches live inside Discover** (as a pill, like Coy's Chats filters), so the tab bar stays Home + Discover as the brief asks.
- **The swipe toast repeats the promise** ("They'll only know if it's mutual") because that reassurance is what makes people comfortable liking someone.
- **Illustrated avatars** instead of stock photos match Coy's playful illustration style and avoid using real people's faces.
- **Optimistic swiping:** the card leaves immediately and the API call runs alongside the animation. The match screen waits for both, and a failed request puts the card back so no swipe is lost.
