# 🎬 CineMate — Setup Guide

A dark, cinematic movie & TV PWA. Installable on Android and iPhone. No login required.

**Your TMDB API key is never in your code** — it lives in Netlify's environment variables and is called server-side via a serverless function.

---

## Stack

| Layer        | Tool                          |
|--------------|-------------------------------|
| Frontend     | HTML + CSS + JS (ES Modules)  |
| Movie Data   | TMDB API (via Netlify proxy)  |
| Database     | Firebase Firestore            |
| Hosting      | Netlify                       |
| Source       | GitHub                        |

---

## Step 1 — Get your TMDB API Key

1. Go to [themoviedb.org](https://www.themoviedb.org/) → create a free account
2. Profile icon → **Settings → API** → request a Developer key
3. Copy the **API Key (v3 auth)** — keep it somewhere safe, you'll paste it into Netlify

**Do NOT put it in any file.** It goes into Netlify's dashboard only (Step 4).

---

## Step 2 — Firebase (Firestore only)

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. **Add project** → name it `cinemate`
3. Sidebar: **Firestore Database → Create database → test mode**
4. Click **</>** web icon → register app → copy config
5. Open `js/firebase-config.js` → paste your config values

### Firestore Security Rules
Firebase Console → Firestore → **Rules**:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{deviceId} {
      allow read, write: if true;
    }
  }
}
```

---

## Step 3 — Push to GitHub (key-free)

Your code has no API keys in it, so it's safe to push publicly.

```bash
git init
git add .
git commit -m "initial commit: cinemate"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/cinemate.git
git push -u origin main
```

---

## Step 4 — Deploy to Netlify + add the secret key

1. [netlify.com](https://netlify.com) → **Add new site → Import from Git**
2. Connect GitHub → select `cinemate`
3. Build settings: **Build command** *(leave empty)*, **Publish directory** `.`
4. Before deploying, go to: **Site configuration → Environment variables → Add variable**
   - Key: `TMDB_API_KEY`
   - Value: *(paste your TMDB key here)*
5. **Deploy site** — live in ~30 seconds

The serverless function at `netlify/functions/tmdb.js` reads `TMDB_API_KEY` server-side. Your browser never sees the key.

---

## Local Development

Install Netlify CLI so the proxy function works locally:

```bash
npm install -g netlify-cli
```

Create a `.env` file (already in `.gitignore`, safe):
```
TMDB_API_KEY=your_actual_key_here
```

Then run:
```bash
netlify dev
```

This starts a local server at `http://localhost:8888` with the function running. **Don't use Live Server** for this project anymore — it won't run the proxy.

---

## Install as an App

**Android (Chrome):** Open site → 3-dot menu → "Add to Home screen"
**iPhone (Safari):** Open site → Share button → "Add to Home Screen"

---

## File Structure

```
cinemate/
├── index.html
├── manifest.json           ← PWA manifest
├── service-worker.js       ← Offline caching
├── netlify.toml            ← Tells Netlify where functions live
├── .env.example            ← Template — copy to .env for local dev
├── .gitignore              ← Keeps .env out of Git
├── netlify/
│   └── functions/
│       └── tmdb.js         ← Serverless proxy (key lives here, server-side)
├── css/style.css
├── js/
│   ├── firebase-config.js  ← 🔑 Firebase config here
│   ├── db.js               ← Data layer (Firestore + localStorage fallback)
│   ├── tmdb.js             ← TMDB helpers — NO KEY, calls proxy
│   ├── ui.js
│   ├── main.js
│   ├── browse.js
│   ├── watchlist.js
│   ├── search-page.js
│   └── mobile-search.js
├── pages/
│   ├── movies.html
│   ├── tv.html
│   ├── watchlist.html
│   └── search.html
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| No movies loading | Check `TMDB_API_KEY` is set in Netlify environment variables |
| Works on Netlify but not locally | Run `netlify dev`, not Live Server. Make sure `.env` exists |
| Watchlist not saving | Check Firebase config in `js/firebase-config.js` and Firestore rules |
| App won't install as PWA | Must be served over HTTPS — Netlify handles this automatically |
