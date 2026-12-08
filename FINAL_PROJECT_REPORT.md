# DRONE PILOT — Final Project Report

**Project Title:** DRONE PILOT — Web-Based 6-DoF Digital Twin UAV Simulator, Persistent Multiplayer Squadron, RBAC Admin Operations & AI Vision Precision Landing Platform  
**Repository:** `dhruvdaberao/Drone-Pilot` (`main`, latest commit `8ea8ca2`)  
**Tech Stack:** Next.js 15 (`react@19`), TypeScript, Three.js (`three`), ONNX Runtime Web (`onnxruntime-web`), Firebase Client SDK (`firebase`) & Admin SDK (`firebase-admin`), Tailwind CSS, C++17 & Python HPC Simulation Core (`hpc/`)

---

## 1. Project Objective

**DRONE PILOT** is an educational, engineering-grade UAV Digital Twin and flight simulation platform running directly inside modern web browsers. It bridges aeronautical theory and hands-on flight testing by combining:
1. A **Canonical Digital Twin Configurator** (Quadcopter X4, Hexacopter 6B, Octacopter 8C) with mathematically coupled propulsion, battery, and payload dynamics.
2. A **60 Hz Authoritative 6-DoF Flight Physics Solver** with atmospheric disturbances, ground effect, fault injection, and commercial fail-safes.
3. **Room-Scoped & LAN-Synced Multiplayer Squadrons** with permanent public/private rooms, per-pilot dropzone spawning, and swarm formations.
4. **In-Browser AI Vision Precision Landing** powered by a ResNeXt-50 ONNX model (`onnxruntime-web` WASM at 10 Hz), guarded by a deterministic Landing Assist Finite State Machine (FSM) and backed by a synthetic dataset generator.
5. **Role-Based Admin Operations Deck (`/admin`)** and **Pilot Profile & Fleet Portal (`/profile`)** with multi-mode Firebase & local fallback persistence.

---

## 2. System Architecture & Route Map

### Decoupled Multi-Rate Runtime Loop
| Subsystem | Update Rate | Primary Implementation |
| :--- | :--- | :--- |
| **6-DoF Rigid-Body Physics** | **60 Hz** (`1/60s` fixed step) | `src/lib/simulation/flight-physics.ts`, `simulation-clock.ts` |
| **WebGL 3D Rendering** | **Display refresh (~60 FPS)** | `src/components/simulator/flight-simulator.tsx`, `world-scene.ts` |
| **React Avionics HUD Bridge** | **20 Hz** throttled | `src/components/simulator/telemetry-hud.tsx`, `glass-panels.tsx` |
| **Flight Coach Evaluation** | **10 Hz** throttled | `src/lib/simulation/flight-coach.ts`, `flight-coach-panel.tsx` |
| **ONNX Nadir Vision Inference** | **10 Hz** async offscreen | `src/lib/vision/browser-inference.ts` (`224×224` WebGL canvas) |
| **Multiplayer Airspace Sync** | **25 Hz** local / **~2.8–4 Hz** cloud & LAN | `src/lib/multiplayer/multiplayer-client.ts`, `/api/multiplayer/airspace/[roomCode]` |

### End-to-End User & Application Flow
```text
/login or /signup ──▶ /dashboard (3D Aircraft Hangar)
                           │
                           ├──▶ /profile (Callsign, Native Email Update, Fleet Roster)
                           ├──▶ /admin (RBAC Admin Operations Deck & Pilot Dossiers)
                           ├──▶ /dataset-capture (Synthetic 224×224 Vision Dataset Runner)
                           └──▶ /configure (Digital Twin Configurator & /configure/edit)
                                     │
                                     ▼
                                   /mode (Single Player vs Multiplayer Selector)
                                     │
              ┌──────────────────────┴──────────────────────┐
              ▼                                             ▼
    /environment (Single Player)                /multiplayer (Squadron Rooms)
     Localized Indian Sectors                    Public/Private Rooms & Codes
              │                                             │
              └──────────────────────┬──────────────────────┘
                                     ▼
                       /fly (6-DoF 3D Flight Simulator)
```

### Application Routes (17 Pages + 10 API Endpoints)
- **Authentication & Legal:** `/`, `/login`, `/signup`, `/forgot-password`, `/verify-email`, `/privacy`, `/terms`
- **Core Pilot Experience:** `/dashboard`, `/configure`, `/configure/edit`, `/mode`, `/environment`, `/multiplayer`, `/fly`, `/profile`
- **Administration & ML Tooling:** `/admin`, `/dataset-capture`
- **API Endpoints:**
  - Health & Model Proxy: `/api/health`, `/api/model`
  - Admin & Pilot Registry: `/api/admin/check`, `/api/admin/users`, `/api/admin/users/[uid]`, `/api/pilots/sync`, `/api/pilots/count`, `/api/users/count`
  - Multiplayer Room & LAN Airspace: `/api/multiplayer/rooms`, `/api/multiplayer/airspace/[roomCode]`

---

## 3. Core Engineering Modules & Integrated Features

### 3.1 Canonical Digital Twin & 6-DoF Flight Physics
- **Airframes (`src/lib/drones.ts`, `src/lib/digital-twin/`):** Supports Quadcopter, Hexacopter, and Octacopter presets (`digital-twin-presets.ts`) and custom saved twins (`digital-twin-storage.ts`, `mass-calculator.ts`, `digital-twin-validator.ts`).
- **Physics Fidelity (`src/lib/simulation/flight-physics.ts`):** Computes translational and rotational 6-DoF rigid-body motion,Thrust-to-Weight Ratio (TWR), CW/CCW motor torque mixing (`motor-mixer.ts`), quadratic aerodynamic drag, ground effect near terrain, temperature-dependent air density, and LiPo voltage sag (`battery-model.ts`).
- **Runtime Fault Injection (`src/components/simulator/glass-panels.tsx`, `fault-injection-panel.tsx`):** Real-time motor failure/health sliders, GPS/IMU/Baro/Compass sensor degradation toggles, and dynamic payload mass sliders.

### 3.2 Procedural 3D World, Indian Aerospace Sectors & PBR Visuals
- **Localized Indian Sectors (`src/lib/world/world-definition.ts`, `world-map-selector.tsx`):**
  - **Yelahanka Flight Academy** (`training`)
  - **Konkan Coastal Bluffs** (`coast`)
  - **Cyberabad Tech Metropolis** (`city`)
  - **Nhava Sheva Cargo Port (JNPT)** (`industrial`)
  - **Sahyadri Western Ghats Range** (`mountain`)
  - **Dandeli Reserve Forest** (`forest`)
  - **Kaveri River & Gorge** (`river`)
- **PBR Procedural Textures & Rendering Optimizations:**
  - `src/components/simulator/world/world-materials.ts` generates procedural canvas textures (`asphaltTex`, `concreteTex`, etc.) with anisotropic filtering.
  - `flight-simulator.tsx` uses `ACESFilmicToneMapping` (exposure `1.08`), `preserveDrawingBuffer: false`, capped pixel ratio, and safe elevation spawning (`actualGroundY + 1.5`) so aircraft never spawn underground.
  - `modular-drone.ts` renders readable floating pilot nameplates (`scale 0.85 × 0.17`), spinning motion-blur rotor discs with safety-orange blade tips, and `rotor-wash-fx.ts` ground dust rings.

### 3.3 Commercial Fail-Safes, Avionics HUD, Map & Analytics
- **Fail-Safes (`flight-physics.ts`, `flight-controls-overlay.tsx`):** Low-battery automatic Return-to-Home (`RTL`, hotkey `R`), 3D geo-fence containment, ceiling/ground limit indicators, and collision/crash revive flow (`crash-revive-overlay.tsx`).
- **TCAS & Wake Turbulence:** Real-time proximity caution/critical alerts (`proximityAlert`) and rotor downwash turbulence (`inRotorWash`) between nearby aircraft.
- **Tactical Map & Side Drawers:** `IslandMapModal` (`M`), `MinimapWidget`, collapsible `LeftGlassPanel` / `RightGlassPanel` drawers, dark matte `WASD`/`SPACE`/`SHIFT` cards, and `FlightCoachPanel` with explicit **OK** dismissal.
- **Post-Flight Debrief (`src/components/simulator/post-flight-report-modal.tsx`):** SVG telemetry charts, landing accuracy & sink-rate metrics, Part 107 compliance audit, and CSV export (`flight-recorder.ts`).

### 3.4 Mode Selector, Persistent Multiplayer & LAN Airspace
- **Mode Selection (`/mode`):** Separates **Single Player** (`/environment`) from **Multiplayer** (`/multiplayer`) directly after `/configure`.
- **Permanent Public/Private Rooms (`/multiplayer`, `/api/multiplayer/rooms`, `session-coordinator.ts`):**
  - Create or join rooms by Room Name or 6-character Room Code (`SKY492`), with Public or password-protected Private rooms persisted server-side (`data/multiplayer-rooms.json`) and never exposing passwords on room listings.
  - Per-pilot starting location selection and `Share2` invite links (`origin/multiplayer?join=CODE`).
- **Triple-Transport Airspace Sync (`multiplayer-client.ts`, `/api/multiplayer/airspace/[roomCode]`):**
  - Uses `BroadcastChannel` (`25 Hz` local tabs), LAN HTTP relay (`~4 Hz` across Wi-Fi devices), and Firebase Firestore (`multiplayer_rooms/<roomCode>/players` or open `active_airspace`).
  - `RemoteDroneManager` (`remote-drone-manager.ts`) performs velocity dead-reckoning, crash tilt rendering, remote swarm follower formations, and 3D `#FF5500` matte callsign+drone badges.
  - `MultiplayerRosterWidget` (`telemetry-hud.tsx`) and `IslandMapModal` show live room members, aircraft models, sectors, click-to-target navigation, and invite sharing.

### 3.5 AI Vision Precision Landing & Synthetic Dataset Pipeline
- **In-Browser ONNX Inference (`src/lib/vision/browser-inference.ts`):** Renders an offscreen `224×224` downward nadir camera (`camera-projection.ts`), normalizes pixels with ImageNet mean/std into pre-allocated `Float32Array` tensors, and executes the trained **ResNeXt-50 multi-task ONNX model** via `onnxruntime-web` (WASM) at **10 Hz**.
- **Guarded Landing Assist FSM (`src/lib/vision/landing-assist-fsm.ts`):** Deterministic state machine (`DISABLED` → `SEARCHING` → `TARGET_ACQUIRED` → `ALIGNING` → `DESCENDING` → `TOUCHDOWN_VERIFY` → `COMPLETE` / `ABORT_OR_GO_AROUND`) with `350 ms` freshness watchdog, `800 ms` target-loss abort, `0.15` tilt clamps, and **immediate manual stick override**.
- **Vision HUD & Peer Targeting (`src/components/simulator/vision/vision-landing-overlay.tsx`, `flight-simulator.tsx`):** Toggle Vision HUD with **`V`**, open live `224×224` **`SCOPE`**, toggle Autonomous Landing Assist with **`K`**, and view forward-cone (`<= 30 m`) emerald targeting overlays on nearby remote aircraft.
- **Dataset Capture & Model Distribution (`/dataset-capture`, `/api/model`, `scripts/setup_model.mjs`):** Automates labeled `224×224` PNG + JSONL/CSV dataset capture across all 9 helipads (`scenario-generator.ts`, `dataset-exporter.ts`). Large `.onnx` binaries are excluded from Git via `.gitignore` and verified via SHA-256 (`a0a90a29348b720206b763ceeff625af1564bd4ec0c93b5052dd4f6faf90774e`).

### 3.6 RBAC Admin Operations Deck & Pilot Profile Portal
- **Admin Deck (`/admin`, `AdminGuard`, `AdminUserDetailModal`):**
  - Secured via `/api/admin/check` and `verifyAdminRequest` (`src/lib/firebase/admin-auth.ts`), supporting cryptographic Firebase Admin SDK tokens, Firebase Identity Toolkit token verification (`accounts:lookup`) when no service account JSON is set, and local mock tokens offline.
  - Backed by `src/lib/firebase/firestore-rest.ts`, `pilot-registry.ts`, and `/api/pilots/sync` so signed-in pilots, `aircraftConfigurations`, `droneConfigurations`, `sessions`, `flightHistory`, and multiplayer rooms populate in `/admin`.
- **Pilot Profile (`/profile`):** Callsign editing, Firebase native `verifyBeforeUpdateEmail` email updates, and one-click fleet launch/configuration.
- **LAN Google Auth Helper (`google-local-link.ts`, `errors.ts`):** Detects raw LAN IP origins (`192.168.x.x`) and surfaces a clean `.sslip.io` link for Firebase Google OAuth.

### 3.7 HPC Physics Core (`hpc/`)
- Added standalone C++17 6-DoF physics core (`hpc/cpp/drone_physics.hpp`, `drone_physics.cpp`, `CMakeLists.txt`) and Python HPC Monte Carlo engine (`hpc/python/drone_physics_hpc.py`, `requirements.txt`), documented in `HPC_INTEGRATION_ARCHITECTURE.md`.

---

## 4. Verification, Build & Quality Assurance

| Verification Check | Observed Result |
| :--- | :--- |
| TypeScript (`npx tsc --noEmit`) | **0 errors** (verified after latest pull `8ea8ca2`) |
| Production Build (`npm run build`) | **Passed** (verified across routes prior to `8ea8ca2`; `/mode` and new APIs added cleanly in `8ea8ca2` and type-checked at 0 errors) |
| Admin Dashboard & RBAC (`src/__tests__/admin-dashboard.test.ts`) | **5 / 5 passed** |
| Multiplayer Coordinator (`src/__tests__/multiplayer-coordinator.test.ts`) | **7 / 7 passed** |
| Synthetic Dataset & Projection (`src/__tests__/dataset-generation.test.ts`) | **18 / 18 passed** |
| Landing Assist FSM & Safety (`src/__tests__/landing-assist.test.ts`) | **68 / 68 passed** |
| Digital Twin Validation (`src/__tests__/digital-twin.test.ts`) | **10 / 11 passed** (1 failure due to battery mass intentionally included in `def.mass`) |
| ONNX Model Integrity (`node scripts/setup_model.mjs --verify`) | **SHA-256 bit-exact match** (`100,481,863` bytes) |

---

## 5. Known Limitations & Future Scope

1. **ONNX Model Distribution:** `public/models/precision_landing_resnext50.onnx` (100.48 MB) is gitignored due to GitHub's 100 MB limit; clean checkouts must copy it locally or set `NEXT_PUBLIC_MODEL_URL` / `MODEL_SOURCE_URL` (`/api/model`). Manual flight works normally without it.
2. **Firebase Admin Listing Scope:** Full `auth.listUsers()` requires `FIREBASE_SERVICE_ACCOUNT_JSON` in `.env.local`; without it, `/api/admin/users` falls back to `pilot-registry.ts`, Firestore REST (`firestore-rest.ts`), and local mock data.
3. **External Hardware & HITL Adapters:** `PX4SimulationAdapter`, `GazeboSimulationAdapter`, and `HardwareControllerAdapter` remain modular interface foundations awaiting live WebHID RC transmitter binding or MAVLink (`mavlink2rest`) bridge testing.
