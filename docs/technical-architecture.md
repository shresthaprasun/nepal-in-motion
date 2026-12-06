# Technical & Data Architecture Spec

Designed for near-zero hosting costs (~$0–$5/month), fast 4G loading, and effortless multi-site scaling.

---

## 1. Recommended Tech Stack

- **Frontend Framework:** Next.js (Static Export / App Router) or Vite + React + TypeScript.
- **Map Engine:** Leaflet or MapLibre GL using custom `CRS.Simple` / georeferenced 2.5D illustrated image tiles.
- **Audio & Lock-Screen:** HTML5 `<audio>` paired with the browser Media Session API for native iOS/Android lock-screen play/pause and track metadata.
- **Offline Engine:** Vite PWA Plugin / Workbox Service Worker caching static assets, JSON, and unlocked MP3s.
- **Payments & Entitlements:** Stripe Checkout (Apple Pay / Google Pay enabled) + lightweight serverless webhook (Cloudflare Workers or Vercel Functions) that issues a signed unlock token stored in `localStorage` and emailed to the buyer.
- **Hosting & CDN:** Cloudflare Pages or Vercel (global edge caching for fast load times in Nepal).

---

## 2. Config-Driven Multi-Site Folder Structure

Keep the application code 100% generic. Every heritage site lives as an isolated data pack so adding Boudhanath or Patan requires zero code changes:

```text
/public/sites/pashupati/
├── site.config.json       # Site metadata, bounds, pricing, default center
├── map-tiles/             # Pyramid tiles (z/x/y.webp) of the 2.5D illustrated map
├── stops.json             # Ordered audio stops, coordinates, transcripts, MP3 paths
├── routes.json            # Worship vs. Sightseeing stop IDs and walking estimates
├── amenities.json         # Restrooms, shoe stands, gates, partner cafes
└── audio/                 # 64kbps mono MP3s (~1 MB per 2-minute stop)
```

---

## 3. Core Data Schema (`stops.json` example)

```json
{
  "siteId": "pashupati",
  "stops": [
    {
      "id": "stop-01",
      "order": 1,
      "title": "West Gate & The Sacred Threshold",
      "modes": ["sightseeing", "worship"],
      "isFree": true,
      "coords": [27.7104, 85.3487],
      "durationSec": 135,
      "audioUrl": "/sites/pashupati/audio/01-west-gate.mp3",
      "etiquetteNote": "Leather belts and shoes are not permitted inside the main inner courtyard.",
      "restrictedForNonHindus": false,
      "transcript": "..."
    }
  ]
}
```
