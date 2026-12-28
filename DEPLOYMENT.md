# BLACK VECTOR — Production Deployment Guide

**Studio:** TEAM HIRUSA  
**Creator:** HIRANYA UDAKARA

---

## 1. Local Production Build

```bash
npm install
npm run build
```

This compiles the Vite + React + Three.js + Rapier WASM client into `dist/` and copies all assets, `manifest.json`, `sw.js`, and PWA icons into `dist/`.

---

## 2. Deploy to Netlify, Vercel, or Cloudflare Pages

- **Netlify**: Push the repo and import it (or drag-and-drop the built `dist/` folder). `netlify.toml` sets `NODE_VERSION = "22"`, `command = "npm run build"`, `publish = "dist"`, and SPA fallback routing.
- **Vercel**: Push the repo (including `src/missions/mission04/` and `src/missions/mission05/`) and import it. `vercel.json` configures the Vite build (`npm run build` -> `dist`) and SPA rewrites automatically.
- **Cloudflare Pages / Render Static / GitHub Pages**: Set build command `npm run build` and output directory `dist`. `public/_redirects` handles SPA routing automatically.
- **Node Preview / PaaS (`npm start`)**: Run `npm install && npm run build && npm start` to serve `dist/` on port `3000`.
- **itch.io (HTML5 Game Upload)**: Run `npm run build:itch`, zip the **contents** of `dist/` (so `index.html` sits at the root of the `.zip`), upload as **Kind of project: HTML**, check **"This file will be played in the browser"**, set viewport `1280x720`, and enable **"Fullscreen button"** and **"Mobile friendly"**.

> Note: Guest mode works out of the box on **any** host with **zero backend configuration** using IndexedDB (`black_vector_db`) with automatic `localStorage` fallback.

---

## 3. Optional PostgreSQL Cloud Saves (Netlify Functions)

The included serverless endpoints (`/.netlify/functions/campaign-save` and `/.netlify/functions/campaign-load`) gracefully return `503` if no database is configured. To enable cloud saves:

1. Provision a PostgreSQL 14+ database (Neon, Supabase, or RDS).
2. Run `database/schema.sql` against your database.
3. Install the PostgreSQL driver in your deployment repo: `npm install pg`.
4. Add environment variables in **Netlify Site Settings → Environment Variables** (see `.env.example`):
   - `DATABASE_URL` — PostgreSQL connection string
   - `CLOUD_SAVE_API_TOKEN` — optional bearer token protecting the endpoints

Never commit real secrets or connection strings to source control.

---

## 4. Browser & Device Compatibility Matrix

| Platform | Browser | Controls | Notes |
| --- | --- | --- | --- |
| Windows / macOS / Linux | Chrome, Edge, Firefox, Safari | Keyboard + Mouse (Pointer Lock + Drag Fallback) | Hardware-accelerated WebGL recommended |
| Android | Chrome, Edge, Firefox | Multi-touch Joystick + Look Pad + Action Buttons | Auto-selects balanced quality preset |
| iOS / iPadOS | Safari | Multi-touch Joystick + Look Pad + Action Buttons | Safe-area inset support + Add to Home Screen guide |

### Physics & Recovery Notes
- Uses a fixed `1/60s` simulation accumulator (max 4 substeps per frame) with interpolated dynamic bodies, sloped terrain ray-marching, crouch stand-up headroom checks, ceiling collision stops, and 2-substep swept grenade physics.
- Automatically detects WebGL context loss and offers in-place recovery or reload without losing local campaign progress.
