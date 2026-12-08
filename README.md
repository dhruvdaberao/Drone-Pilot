# DRONE PILOT

**DRONE PILOT** is a browser-native UAV Digital Twin platform, deterministic 6-DoF flight simulator, persistent multiplayer squadron system, RBAC admin console, and in-browser AI Vision precision landing testbed built with Next.js 15, React 19, Three.js, ONNX Runtime Web, and Firebase.

---

## Core Capabilities

- **Canonical Digital Twin Configurator (`/configure`, `/configure/edit`):** Design and persist Quadcopter, Hexacopter, and Octacopter twins with motor KV, propeller diameter/pitch, ESC ratings, 3S–6S LiPo capacity, and payload mass.
- **Authoritative 6-DoF Flight Simulator (`/fly`):** Runs a fixed-timestep **60 Hz** rigid-body flight dynamics solver in TypeScript, decoupled from the **20 Hz** React Avionics HUD, with PBR procedural terrain/runway textures, ACES Filmic tone mapping, ground effect, LiPo voltage sag, and live fault injection.
- **Localized Indian Aerospace Sectors (`/environment`):** Fly across Yelahanka Flight Academy, Konkan Coastal Bluffs, Cyberabad Tech Metropolis, Nhava Sheva Cargo Port (JNPT), Sahyadri Western Ghats Range, Dandeli Reserve Forest, and Kaveri River & Gorge.
- **Mode Routing & Persistent Multiplayer (`/mode`, `/multiplayer`):** Create or join permanent Public or password-protected Private rooms, select independent aircraft and starting dropzones, share invite links, and fly together via `BroadcastChannel`, LAN HTTP relay (`/api/multiplayer/airspace/[roomCode]`), and Firebase Firestore (`multiplayer_rooms`).
- **In-Browser AI Vision Precision Landing (`/fly`, `/dataset-capture`):** Executes a trained ResNeXt-50 ONNX model (`onnxruntime-web` WASM) at **10 Hz** on an offscreen `224×224` downward nadir camera (`V` HUD, `SCOPE` feed, `K` guarded Landing Assist FSM with instant manual override) plus synthetic dataset capture over all 9 helipads.
- **RBAC Admin Operations Deck & Pilot Profile (`/admin`, `/profile`):** Server-verified admin user management and pilot dossier inspection (`/api/admin/*`) alongside a pilot profile/fleet portal using Firebase `verifyBeforeUpdateEmail`.
- **Commercial Fail-Safes & Post-Flight Analytics:** Low-battery RTL (`R`), 3D geo-fence containment, TCAS proximity warnings, wake downwash turbulence, `FlightCoachPanel`, and `PostFlightReportModal` (SVG telemetry charts, Part 107 audit, CSV export).
- **HPC C++17 & Python Physics Core (`hpc/`):** Standalone C++ and Python Monte Carlo simulation engines.

---

## Technology Stack

- **Framework:** Next.js 15 (`react@19`, TypeScript)
- **3D Rendering:** Three.js (`three`)
- **AI / ML Inference:** ONNX Runtime Web (`onnxruntime-web`)
- **Styling:** Tailwind CSS
- **Auth & Persistence:** Firebase (`firebase`, `firebase-admin@^13.6.1`), Firestore REST (`src/lib/firebase/firestore-rest.ts`), LAN JSON room/pilot registries, and `localStorage` fallback

---

## Setup & Local Development

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables (`.env.local`):**
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - *(Optional, Server Admin SDK)* `FIREBASE_SERVICE_ACCOUNT_JSON`, `ADMIN_EMAILS`
   - *(Optional, External ONNX Model URL)* `NEXT_PUBLIC_MODEL_URL`, `MODEL_SOURCE_URL`

3. **ONNX Vision Model Setup (Optional for AI Landing Assist):**
   Place `precision_landing_resnext50.onnx` in `public/models/` (gitignored due to GitHub's 100 MB limit) and verify its SHA-256 checksum:
   ```bash
   node scripts/setup_model.mjs --verify
   ```
   *(Manual flight, physics, multiplayer, and admin modules work 100% independently without the model binary.)*

4. **Start Development or Production Server:**
   ```bash
   npm run dev
   # or production build + LAN server:
   npm run build
   npx next start -H 0.0.0.0 -p 3000
   ```

5. **Run Automated Test Suites:**
   ```bash
   npx tsc --noEmit
   npx tsx src/__tests__/admin-dashboard.test.ts
   npx tsx src/__tests__/multiplayer-coordinator.test.ts
   npx tsx src/__tests__/dataset-generation.test.ts
   npx tsx src/__tests__/landing-assist.test.ts
   ```

---

## Documentation

- [FINAL_PROJECT_REPORT.md](./FINAL_PROJECT_REPORT.md) — Complete system & feature report
- [PROJECT_STATUS_FINAL.md](./PROJECT_STATUS_FINAL.md) — Current implementation status
- [PROJECT_IMPROVEMENTS_REVIEW.md](./PROJECT_IMPROVEMENTS_REVIEW.md) — UI, Admin, Multiplayer & LAN improvements review
- [INTEGRATION_CHANGELOG.md](./INTEGRATION_CHANGELOG.md) — Detailed integration log for Multiplayer, Admin Deck & AI Vision
- [MID_REVIEW.md](./MID_REVIEW.md) — Mid-review technical guide & viva dossier
- [HPC_INTEGRATION_ARCHITECTURE.md](./HPC_INTEGRATION_ARCHITECTURE.md) — C++ & Python HPC physics architecture
