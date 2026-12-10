# Product Requirements Document (PRD)

- **Product Name:** nepal-invites/walks
- **Tagline:** Self-guided maps & audio stories for living heritage sites
- **Pilot Site:** Pashupatinath Temple Complex (`/pashupati`)
- **Platform:** Mobile-first Progressive Web App (PWA)
- **Status:** v1.0 Ready for Build

---

## 1. Problem Statement

Independent travelers and first-time visitors exploring dense UNESCO heritage complexes like Pashupatinath face three core issues:

- **Incomplete Maps:** Standard mapping apps miss minor shrines, practical amenities (shoe stands, restrooms, rest zones), and cultural boundaries (non-Hindu restricted inner sanctum).
- **High Friction & Pushy Alternatives:** Hiring a gate guide costs $10–$15 and can feel rushed or awkward, while downloading heavy native apps on roaming data causes immediate drop-off.
- **Context Gap:** Walking through a living spiritual site without stories or etiquette guidance turns a deeply meaningful experience into a confusing stroll.

---

## 2. Product Vision & Goals

Deliver an instant, eyes-up, audio-first mobile web guide anchored by a respectful 2.5D illustrated map (stylized like National Geographic). Visitors open a link or scan a QR code, pick **Worship** or **Sightseeing**, and explore at their own pace—either on-site or remotely from home.

### Success Metrics (First 30–60 Days)

- **Activation:** ≥ 50% of map visitors play the free Stop #1 audio preview.
- **Conversion (Validation Gate):** ≥ 5% of active on-site visitors purchase the $4–$5 Audio Pass.
- **Performance:** First meaningful paint and interactive map load in under 3 seconds on 4G.
- **Offline Reliability:** Full audio + map bundle caches in under 15 MB and plays seamlessly in Airplane Mode.

---

## 3. Non-Goals (Out of Scope for v1)

- No native iOS or Android app builds (Web/PWA only).
- No heavy 3D WebGL rendering or multi-agent AI chatbots.
- No user accounts, logins, or self-serve merchant dashboards.
- No live ticketing, donations, or real-time crowd sensors.

---

## 4. Target Users

- **Independent Tourists (Primary Monetization):** Solo travelers and couples staying in Thamel/Patan/Boudha who want deep cultural stories and clear etiquette rules without a human guide.
- **Pilgrims & Devotees:** Visitors needing clear darshan routes, queue paths, shoe storage, and Sandhya Aarati timing.
- **Remote Explorers & Diaspora:** Users browsing the interactive map and stories from home on desktop or mobile.

---

## 5. Functional Requirements

| Priority | Feature | Requirement & Acceptance Criteria |
| :--- | :--- | :--- |
| **P0** | **2.5D Illustrated Map** | High-resolution, respectful illustrated map based on official Pashupati Area Development Trust (PADT) boundaries. Supports smooth pan, zoom, and tap-to-inspect pins. |
| **P0** | **Worship vs. Sightseeing Toggle** | One-tap filter switching highlighted routes and POIs between devotional workflows and cultural sightseeing. Non-Hindu restricted zones display clear, respectful boundary badges. |
| **P0** | **Eyes-Up Audio Player** | Persistent bottom audio bar supporting Play, Pause, Skip 15s, Next/Prev Stop, and lock-screen media controls (Media Session API) so users can pocket their phone while walking. |
| **P0** | **Freemium Paywall** | Full map, etiquette rules, amenity pins, and Stop #1 audio are free. Stops #2–#12 unlock via a one-time $4–$5 pass (Stripe Apple Pay / Google Pay). Access persists via local storage + email receipt magic link. |
| **P0** | **Offline PWA Caching** | One-tap "Save for Offline Walk" button caches map tiles, route JSON, and MP3 files via Service Worker (< 15 MB) so the tour works without cellular signal. |
| **P1** | **Browser Geolocation** | Displays a live blue location dot on the illustrated map using standard browser Geolocation API; gracefully falls back to manual "Away Mode" if denied or outside Pashupati. |
| **P1** | **Amenities & Partner Layer** | Toggleable pins for restrooms, shoe stands, drinking water, Aarati viewpoints, and free "Recommended Local Spots" (barter partner cafes/shops). |
| **P2** | **Next-Site Hub & Voting** | Root homepage (`walk.nepalinvites.com`) features Pashupati live and lists upcoming sites (Boudhanath, Swayambhunath, Patan, Bhaktapur) with a 1-click "Vote / Notify Me" capture. |
