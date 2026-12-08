# DRONE PILOT — Project Status Report

**Last Updated:** 2026-12-08 (`main` @ `8ea8ca2`)  
**Repository:** `dhruvdaberao/Drone-Pilot`

---

## Implemented & Verified

- **Authentication & LAN Google OAuth Support:** Email/password signup/login, password reset, email verification, `verifyBeforeUpdateEmail` in `/profile`, and `.sslip.io` local domain link helper for Google OAuth on LAN IPs (`src/lib/firebase/auth.ts`, `google-local-link.ts`, `src/context/auth-context.tsx`).
- **Pilot Profile & Fleet Portal (`/profile`):** Editable callsign, email update workflow, and configured Quad/Hexa/Octa fleet launcher (`src/app/profile/page.tsx`).
- **Hangar & Canonical Digital Twin (`/dashboard`, `/configure`, `/configure/edit`):** Full creation, editing, validation, mass/TWR calculation, and Firestore + `localStorage` persistence.
- **6-DoF Flight Simulator (`/fly`):** 60 Hz deterministic rigid-body solver (`flight-physics.ts`), 20 Hz HUD (`telemetry-hud.tsx`, `glass-panels.tsx`), ACES Filmic tone mapping, PBR procedural textures (`world-materials.ts`), safe ground elevation spawning, spinning rotor blur discs, and rotor wash FX.
- **Localized Indian Aerospace Sectors (`/environment`):** Yelahanka Flight Academy, Konkan Coastal Bluffs, Cyberabad Tech Metropolis, Nhava Sheva Cargo Port (JNPT), Sahyadri Western Ghats Range, Dandeli Reserve Forest, and Kaveri River & Gorge (`world-definition.ts`).
- **Commercial Fail-Safes & Post-Flight Analytics:** Low-battery RTL (`R`), 3D geo-fence containment, TCAS proximity alerts, rotor wake downwash, `FlightCoachPanel` (explicit OK dismissal), and `PostFlightReportModal` with SVG charts, Part 107 audit, and CSV export.
- **Mode Routing & Persistent Multiplayer (`/mode`, `/multiplayer`, `/api/multiplayer/*`):** Public and password-protected Private rooms (`data/multiplayer-rooms.json`), per-pilot starting dropzone selection, shareable invite links, triple-transport sync (`BroadcastChannel`, LAN `/api/multiplayer/airspace/[roomCode]`, Firestore `multiplayer_rooms`), `MultiplayerRosterWidget`, `IslandMapModal` teammate targeting, and `RemoteDroneManager` swarm followers.
- **In-Browser AI Vision & Dataset Pipeline (`/fly`, `/dataset-capture`, `/api/model`):** ResNeXt-50 ONNX downward nadir inference at 10 Hz (`browser-inference.ts`), guarded `LandingAssistController` FSM with instant manual stick override (`V` HUD, `K` Assist, `SCOPE`), forward-cone peer target boxes, and synthetic 9-helipad dataset capture.
- **RBAC Admin Operations Deck (`/admin`, `/api/admin/*`, `/api/pilots/sync`):** Server-verified admin access (`AdminGuard`, `admin-auth.ts` via Firebase Admin SDK, Identity Toolkit `accounts:lookup`, or offline mock tokens), `firestore-rest.ts` data retrieval, room overview, and 5-tab `AdminUserDetailModal`.
- **HPC C++ / Python Physics Core (`hpc/cpp/`, `hpc/python/`):** Standalone C++17 6-DoF solver and Python Monte Carlo simulation engine.

---

## Configuration-Dependent / Partial

- **ONNX Model File (`public/models/precision_landing_resnext50.onnx`):** Excluded from Git via `.gitignore` (100.48 MB); requires local placement or `MODEL_SOURCE_URL` / `NEXT_PUBLIC_MODEL_URL` for live AI Vision inference (manual flight remains 100% operational without it).
- **Full Firebase Auth User Enumeration:** Listing legacy Auth users not yet synced via `/api/pilots/sync` requires setting `FIREBASE_SERVICE_ACCOUNT_JSON` on the server; otherwise `/api/admin/users` aggregates synced pilots, Firestore REST documents, and active multiplayer rosters.
- **External Simulator Adapters:** `PX4SimulationAdapter` and `GazeboSimulationAdapter` (`src/lib/simulation/adapters/`) are typed architectural stubs awaiting live MAVLink / ROS bridge connections.

---

## Future Scope

- **MAVLink / PX4 Hardware-in-the-Loop (HITL):** Live `mavlink2rest` integration on `PX4SimulationAdapter`.
- **Physical RC Transmitter Support:** Testing and calibration of `HardwareControllerAdapter` via WebHID / Gamepad API with physical RC radios.
- **Dynamic Heightmap Raycasting & Obstacle Collisions:** Real-time terrain/building collision geometry for all procedural instanced meshes.
- **Fixed-Wing / VTOL Aerodynamics:** Extending the 6-DoF solver beyond multirotors.
