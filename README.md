# Coy · Discover tab

A swipe-based **Discover** tab for [Coy](https://app.getcoy.com), built as a standalone app.
Swipe right to like, left to pass. A match only happens when both people liked each other, and **nobody ever learns who liked them unless it's mutual**, which is Coy's core promise.

| Discover | Swiping | It's a match | Matches |
| --- | --- | --- | --- |
| ![Discover](docs/1_discover.png) | ![Swipe](docs/2_drag_like.png) | ![Match](docs/4_match.png) | ![Matches](docs/6_matches.png) |

**Live demo:** _add your Vercel link here_ · **API:** _add your Render link here_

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

There is no login, as the brief says. Each browser gets a random id (sent as an `X-User-Id` header), so every reviewer gets their own fresh demo while it still behaves as one logged-in user.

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

## Deploy

Deploy the **API first**, because the frontend needs its URL.

### 1. Push to GitHub

1. Create a new **public** repo on GitHub (e.g. `coy-discover`). Don't add a README.
2. In the project folder:
   ```bash
   git init
   git add .
   git commit -m "Coy Discover tab"
   git branch -M main
   git remote add origin https://github.com/<your-username>/coy-discover.git
   git push -u origin main
   ```

### 2. API on Render

1. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service** → connect your GitHub repo.
2. Fill in:
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
3. Under **Environment Variables** add `NODE_VERSION` = `22`. Leave `CLIENT_ORIGIN` empty for now.
4. Click **Create Web Service** and wait for "Live". Open `https://<your-service>.onrender.com/health`. You should see `{"ok":true,...}`.

(Or use **New + → Blueprint** and pick the repo. `render.yaml` fills in all of the above.)

### 3. Frontend on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) → import the same repo.
2. Set **Root Directory** to `client` (click **Edit** next to it). Framework is detected as Next.js.
3. Under **Environment Variables** add
   `NEXT_PUBLIC_API_URL` = `https://<your-service>.onrender.com` (no trailing slash).
4. Click **Deploy**. Open `https://<your-app>.vercel.app/discover`.

### 4. Lock CORS to your site (recommended)

In Render → your service → **Environment**, set `CLIENT_ORIGIN` = `https://<your-app>.vercel.app` and save (Render redeploys automatically).

### Keeping data on Render (important)

Render's free disk is **wiped on every restart or redeploy**, and free services sleep after 15 minutes. With the default JSON store, swipes survive page reloads but reset when the server restarts. To keep them for good, use a free MongoDB Atlas database:

1. [cloud.mongodb.com](https://cloud.mongodb.com) → create a free **M0** cluster.
2. **Database Access** → add a user. **Network Access** → allow `0.0.0.0/0`.
3. **Connect → Drivers** → copy the connection string.
4. In Render → **Environment**, add `MONGODB_URI` = that string. `/health` will then show `"store":"mongodb"`.

> The first request after the server sleeps can take 30 to 60 seconds. The app shows a "Waking up the server…" note while it waits.

## Product decisions

- **Same visual language as Coy** so the tab feels native: black 2.5px outlines, offset shadows, pink primary actions, pill filters, list rows like "Your crushes", modal sheets like "Add a crush".
- **Matches live inside Discover** (as a pill, like Coy's Chats filters), so the tab bar stays Home + Discover as the brief asks.
- **The swipe toast repeats the promise** ("They'll only know if it's mutual") because that reassurance is what makes people comfortable liking someone.
- **Illustrated avatars** instead of stock photos match Coy's playful illustration style and avoid using real people's faces.
- **Optimistic swiping:** the card leaves immediately and the API call runs alongside the animation. The match screen waits for both, and a failed request puts the card back so no swipe is lost.
