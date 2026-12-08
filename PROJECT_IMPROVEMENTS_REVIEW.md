# DRONE PILOT — Complete Project Improvements & Review Guide for Evaluators

**Prepared For:** Project Guide / Mid-Review Evaluation  
**Presenter:** Dhruv Daberao  
**Live LAN Access:** `http://192.168.0.241:3000` (Email/Password) · `http://192-168-0-241.sslip.io:3000` (Google OAuth)

---

## Quick Overview: What We Improved & Why

Throughout development and faculty feedback cycles, we transformed **DRONE PILOT** from a single-user 3D flight prototype into a cohesive, production-ready **6-DoF Digital Twin Simulator, Persistent Multiplayer Squadron Platform, RBAC Admin Operations Deck, and In-Browser AI Vision Precision Landing Testbed**.

Every improvement below was built to solve a specific simulation, architectural, security, or usability issue observed during live testing.

---

## 1. Visual Theme Unification & Simulator UX Overhaul

### Problems Observed Earlier
- Simulator drawer cards (`Aircraft Systems`, `Weather & Radar`) had cramped typography, cluttered interiors, and background toggle buttons showing through open panels.
- High-RPM propeller blades vanished visually in flight (stroboscopic artifact).
- Swarm aircraft spawned too far apart to inspect together.
- Flight Coach popups auto-dismissed before pilots could finish reading instructions.
- On-screen key guides (`WASD`, `SPACE`, `SHIFT`) lacked contrast against bright terrain.

### Improvements Implemented
- **Decluttered Glass Drawers & Typography (`src/components/simulator/glass-panels.tsx`):** Converted side overlays into clean slide-out drawers with larger readable fonts, auto-hiding toggle buttons when a drawer is open, and cleanly populated **Status** and **Motors** tabs.
- **High-Visibility Rotating Propellers (`src/components/simulator/modular-drone.ts`):** Added realistic rotating rotor blur discs and aviation safety-orange blade tips so propeller rotation remains clearly visible at hover and full throttle.
- **Tactical Swarm Grid (`4d2db62`, `3ec1873`):** Grouped swarm followers into a compact, readable grid formation with interactive spread control and hotkey cycling.
- **Flight Coach & Controls Polish (`79ca635`):** Redesigned `FlightCoachPanel` popups with explicit **OK** confirmation (no auto-dismiss) and dark matte control cards for `WASD` and `SPACE`/`SHIFT`.
- **WebGL 60 FPS Optimization (`d4d2007`):** Disabled `preserveDrawingBuffer` in `flight-simulator.tsx` (avoiding per-frame GPU framebuffer copies) and tuned directional shadow maps from `2048×2048` to `1024×1024`, delivering smooth frame rates on standard integrated laptop GPUs.

---

## 2. Localized Indian Aerospace Sectors (`dc35eed`)

Replaced generic placeholder maps with authentic Indian geographic & aerospace dropzones across [`src/lib/world/world-definition.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/world/world-definition.ts), [`world-map-selector.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/flight-prep/world-map-selector.tsx), [`minimap-widget.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/minimap-widget.tsx), and [`base-switcher-hud.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/base-switcher-hud.tsx):
- **Yelahanka Flight Academy (Bengaluru)**
- **Konkan Coastal Bluffs (Ratnagiri)**
- **Cyberabad Tech Metropolis (Hyderabad)**
- **Nhava Sheva Cargo Port SEZ (JNPT Mumbai)**
- **Sahyadri Western Ghats Range**
- **Dandeli Reserve Forest**
- **Kaveri River Gorge (Shivanasamudra)**

---

## 3. Pilot Profile & Fleet Management Portal (`/profile`)

### What Sir / Users Asked For
A responsive user profile page where pilots can view and edit their Callsign and Email, understand email verification security (Firebase vs third-party OTP like Brevo), and inspect/edit/launch every configured drone.

### What We Built & Refined ([`src/app/profile/page.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/profile/page.tsx))
- **Editable Callsign & Email:** Wired `updateProfile()` and `updateEmailAddress()` in [`src/lib/firebase/auth.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/firebase/auth.ts) and [`src/context/auth-context.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/context/auth-context.tsx) using Firebase's native **`verifyBeforeUpdateEmail`** (cryptographic confirmation link sent directly to the new address—no third-party Brevo service required).
- **Configured Fleet Roster:** Displays **Quadcopter X4**, **Hexacopter 6B**, and **Octacopter 8C** specifications (Mass, Propulsion Rotors, LiPo Battery Cells) with direct **Edit Config**, **Fly Aircraft**, and **Set Active** actions.
- **UI Polish:** Redesigned to eliminate neon colors, developer explanation boxes, corner ribbons, nested spec boxes, and oversized full-width buttons—matching the Hangar's matte `#08090a` / `#0d0f13` / `#FF5500` aerospace theme with compact inline controls (`Button` component).

---

## 4. Admin Operations Deck & Pilot Registry (`/admin`)

### Initial Bugs Diagnosed & Fixed
1. **`401 Invalid authentication credentials.` & `0 / 0 / 0 / 0` Metrics:**
   - **Root Cause:** Client Firebase Auth was active (`NEXT_PUBLIC_FIREBASE_*`), so logged-in admins sent real Firebase JWT ID tokens, while `FIREBASE_SERVICE_ACCOUNT_JSON` was not configured on the server. [`admin-auth.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/firebase/admin-auth.ts) only checked `FIREBASE_SERVICE_ACCOUNT_JSON` or `mock-token-`, rejecting real Firebase JWTs with HTTP `401`.
   - **Fix:** Updated [`admin-auth.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/firebase/admin-auth.ts) to cryptographically verify real Firebase ID tokens via Firebase Identity Toolkit (`accounts:lookup`) even when no Service Account JSON is set, while preserving full Firebase Admin SDK support when `FIREBASE_SERVICE_ACCOUNT_JSON` is provided.
2. **Real Database Pilot & Telemetry Retrieval:**
   - Added [`firestore-rest.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/firebase/firestore-rest.ts) so [`/api/admin/users`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/api/admin/users/route.ts) and [`/api/admin/users/[uid]`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/api/admin/users/%5Buid%5D/route.ts) fetch the pilot's real Firestore `users`, `aircraftConfigurations`, `droneConfigurations`, `sessions`, and `flightHistory` data.
   - Added [`pilot-registry.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/firebase/pilot-registry.ts) + [`/api/pilots/sync`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/api/pilots/sync/route.ts) (triggered automatically on auth state sync in [`auth-context.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/context/auth-context.tsx)) and merged active airspace + multiplayer room participants so every pilot signing in or flying on the server appears in the Admin Deck.
   - *(Note: Google restricts listing older Firebase Auth accounts registered elsewhere unless a Firebase Service Account Private Key is added to `.env.local`.)*
3. **Admin UI & Operational Metrics Upgrade ([`src/app/admin/page.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/admin/page.tsx)):**
   - Replaced the duplicate custom header with shared [`DashboardHeader`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/dashboard/dashboard-header.tsx) and removed the stray orange underline beneath `ADMIN DECK`.
   - Replaced neon green/cyan/amber KPI cards with matte cards showing **Registered Pilots**, **Verified Accounts**, **Configured Twins** (+ logged flights), and **Multiplayer Rooms**.
   - Enriched the table with **Auth Provider** (`Google`/`Email`), **Aircraft & Flights** (`drone` / config count / flights), **Last Active & Joined**, **Verification**, **Status**, **Inspect** (5-tab Pilot Dossier modal), and a **Persistent Multiplayer Rooms** overview panel.

---

## 5. Redesigned Navigation Flow & Multiplayer Squadron (`/mode`, `/multiplayer`, Map & HUD)

### User Flow Improvement (`Single Player` vs `Multiplayer` Before Environment)
- Removed `MULTIPLAYER` from the top navbar ([`dashboard-header.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/dashboard/dashboard-header.tsx)).
- Created [`/mode`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/mode/page.tsx) right between **Aircraft Configuration** and **Environment Selection**:
  - **Single Player** → `/environment?drone=...` → `/fly` (standard solo simulation).
  - **Multiplayer** → `/multiplayer?drone=...` (permanent rooms, public/private access, per-pilot spawn selection).

### Permanent Rooms, Privacy & Sharing (`session-coordinator.ts`, `/api/multiplayer/rooms`, `/multiplayer`)
- **Two Clean Cards (`Create Room` & `Join Room`):**
  - **Create Room:** Set a **Room Name**, toggle **Public Room** or **Private Room** (displays a **Password** field when Private), select your **Aircraft** and **Starting Location**.
  - **Join Room:** Enter **Room Name or Room Code**, toggle **Public Room** or **Private Room** (prompts for password when Private), and select **your own starting location**.
- **Permanent Room Persistence:** Updated [`session-coordinator.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/multiplayer/session-coordinator.ts) and added [`/api/multiplayer/rooms`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/api/multiplayer/rooms/route.ts) (`data/multiplayer-rooms.json` + in-memory cache) so rooms remain saved permanently even when empty, and never leak passwords on room list fetches.
- **Available Rooms List:** Displays all Public and Private rooms below the cards with **Lock** (`Private`) and **Globe** (`Public`) indicators; clicking a Private room opens an inline password modal, while Public rooms join directly.
- **Share Invite Link (`Share2`):** Added Share buttons on room cards, in the Lobby header, in the Simulator HUD side panel, and on the Tactical Map (`origin/multiplayer?join=CODE`, supporting native Web Share + clipboard copy).

### In-Flight Multiplayer World, Map & Side Roster
- **Per-Pilot Starting Location:** Each pilot spawns at **their own selected dropzone/location** (`?region=...` via `SpawnSystem`) inside the unified 3D world so teammates can spawn in the same or different sectors and still see each other.
- **Cross-Device LAN Airspace Relay:** Added [`/api/multiplayer/airspace/[roomCode]`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/api/multiplayer/airspace/%5BroomCode%5D/route.ts) in [`multiplayer-client.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/multiplayer/multiplayer-client.ts) alongside `BroadcastChannel` and Firestore so laptops/phones on the same Wi-Fi sync live at ~4 Hz.
- **Tactical Map (`M`) & Circular Minimap:** Updated [`IslandMapModal`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/island-map-modal.tsx) and [`MinimapWidget`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/minimap-widget.tsx) to display every pilot's **Callsign, Drone Name, and Sector Location**, plus a **Room Members** sidebar on the map (clicking any teammate sets them as a navigation target).
- **In-Flight Room Members Panel & 3D Labels:** Wired [`MultiplayerRosterWidget`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/multiplayer/multiplayer-roster-widget.tsx) into [`TelemetryHUD`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/telemetry-hud.tsx) showing all room members' names, drone names, locations, and a **Share** button; updated 3D aircraft tags in [`remote-drone-manager.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/multiplayer/remote-drone-manager.ts) to display Callsign + Drone Name in the `#FF5500` matte theme.
- **Multiplayer Physics & TCAS:** Rotor wash downwash turbulence and TCAS mid-air proximity warnings active between nearby drones.

---

## 6. AI Vision Precision Landing & Synthetic Dataset Pipeline (`0dbf10f`)

- **Browser ONNX Neural Network Inference (`src/lib/vision/browser-inference.ts`):** Runs a trained **ResNeXt-50 ONNX** model at **10 Hz** via `onnxruntime-web` (WASM) on an offscreen `224×224` downward nadir camera using pre-allocated buffers.
- **Guarded Precision Landing FSM (`src/lib/vision/landing-assist-fsm.ts`):** Deterministic state machine (`DISABLED` → `SEARCHING` → `TARGET_ACQUIRED` → `ALIGNING` → `DESCENDING` → `TOUCHDOWN_VERIFY` / `ABORT_OR_GO_AROUND`) with `350 ms` frame staleness checks, `800 ms` target-loss abort, tilt clamps, and **immediate manual stick override**.
- **Vision HUD & Dataset Generator:** [`vision-landing-overlay.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/simulator/vision/vision-landing-overlay.tsx) (`V` toggle HUD, `K` landing assist, `SCOPE` live nadir camera) and [`/dataset-capture`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/app/dataset-capture/page.tsx) exporting labeled JSONL/CSV datasets across 9 helipads. *(Requires `public/models/precision_landing_resnext50.onnx` locally; manual flight remains 100% operational without it.)*

---

## 7. Local Network Hosting & Clean Google Login Handling

- **Zero-Install LAN Demo:** Built in Next.js production mode and served on `0.0.0.0:3000` (`http://192.168.0.241:3000`), verified through Windows Firewall (`node.exe` Inbound TCP Allow).
- **Clean Local Google Sign-In Helper ([`errors.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/firebase/errors.ts), [`google-local-link.ts`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/lib/firebase/google-local-link.ts), [`login-form.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/auth/login-form.tsx), [`signup-form.tsx`](file:///c:/Users/wbl/Desktop/Drone-Pilot/src/components/auth/signup-form.tsx)):** Because Firebase OAuth requires domain names rather than raw IP addresses, clicking **Continue with Google** on `192.168.0.241` no longer displays a red technical error—instead, it presents a clean clickable local domain link (`http://192-168-0-241.sslip.io:3000/...`), while **Email & Password** login works on both URLs.

---

## 8. Verification Summary (Observed Results)

| Check / Suite | Result |
| :--- | :--- |
| TypeScript (`tsc --noEmit`) | **0 errors** |
| Admin Dashboard & RBAC (`src/__tests__/admin-dashboard.test.ts`) | **5 / 5 passed** |
| Multiplayer Coordinator (`src/__tests__/multiplayer-coordinator.test.ts`) | **7 / 7 passed** |
| Dataset Generation (`src/__tests__/dataset-generation.test.ts`) | **18 / 18 passed** |
| Landing Assist FSM (`src/__tests__/landing-assist.test.ts`) | **68 / 68 passed** |
| Production Build (`next build`) | **23 / 23 routes compiled** |
| Live LAN Endpoints (`http://192.168.0.241:3000`) | `/api/health`, `/admin`, `/login` all **HTTP 200** |
