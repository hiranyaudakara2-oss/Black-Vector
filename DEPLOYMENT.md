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

## 2. Deploy to Netlify

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Netlify reads `netlify.toml` automatically:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
   - **SPA fallback:** `/* -> /index.html (200)`
4. Deploy the site.

> Note: Guest mode works out of the box with **zero backend configuration** using IndexedDB (`black_vector_db`) with automatic `localStorage` fallback and migration from legacy `IRON VEIL` saves.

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
