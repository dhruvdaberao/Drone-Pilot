# Integration Changelog — Multiplayer, Admin Panel & AI Vision

**Date:** 2026-12-08  
**Base Commit:** `dff8490` (`main`)  
**Integration Commit:** `0dbf10f`  
**Source Imported From:** `NavyaBanapuram/DronePilot-Multiplayer` (`feature/platform-enhancements` @ `2268c52`)  

---

## Summary

Imported the **Multiplayer Lobby**, **Admin Panel**, and **AI Vision** features into `dhruvdaberao/Drone-Pilot` (`main`) while preserving all existing improvements in the main project (localized Indian aerospace regions, `/profile` fleet manager, existing 6-DoF physics & digital twin mass calculation, `LeftGlassPanel` / `RightGlassPanel` / `FlightControlsOverlay` UI, `FlightCoachPanel`, `Drone3DViewer`, and `hpc/`).

---

## 1. Multiplayer Lobby & Room-Scoped Airspace

### Added Files
- `src/app/multiplayer/page.tsx` — Host/join multiplayer lobby UI with 6-character room codes, map selection, and vehicle selection.
- `src/components/multiplayer/lobby-view.tsx` — Squadron roster, readiness toggle, host map override, and synchronized flight launch.
- `src/components/multiplayer/drone-selection-view.tsx` — Multirotor vehicle roster selector for multiplayer rooms.
- `src/lib/multiplayer/session-coordinator.ts` — Room lifecycle (`createLobbySession`, `joinLobbySession`, `selectSessionDrone`, `toggleMemberReady`, `selectSessionMap`, `startLobbySession`, `leaveLobbySession`, `processParticipantTelemetry`, `handleParticipantDisconnect`). `MULTIPLAYER_MAPS` uses the main repo's localized Indian aerospace region names (`Yelahanka Flight Academy`, `Konkan Coastal Bluffs`, `Cyberabad Tech Metropolis`, `Nhava Sheva Cargo Port (JNPT)`, `Sahyadri Western Ghats Range`, `Dandeli Reserve Forest`).

### Updated Files
- `src/lib/multiplayer/multiplayer-types.ts` — Added `ownerUid` and `droneQuantity` fields and sanitization while preserving `droneType`, `airframeType`, and `isCrashed`.
- `src/lib/multiplayer/multiplayer-client.ts` — Merged optional `roomCode` scoping (`multiplayer_rooms/<roomCode>/players` in Firestore and `drone_pilot_airspace_<roomCode>` in `BroadcastChannel`) and `droneQuantity` telemetry while keeping open-airspace fallback (`active_airspace`), `airframeType`, and `isCrashed` when launched without `?room=`.
- `src/components/simulator/multiplayer/remote-drone-manager.ts` — Added swarm follower rendering (`followers`, `followerRotors`) for remote pilots and `getRemoteTargets()` for AI Vision forward-cone targeting while retaining `isCrashed` handling.
- `firestore.rules` — Added `multiplayer_rooms/{roomCode}/players/{playerId}` security rules alongside `active_airspace`.

---

## 2. Admin Panel & RBAC Authentication

### Added Files
- `src/app/admin/page.tsx` — User Management & Pilot Registry dashboard with metrics, search, status/verification filters, and inspection modal.
- `src/components/admin/admin-guard.tsx` — Client + server-verified `/api/admin/check` route guard.
- `src/components/admin/admin-user-detail-modal.tsx` — Multi-tab pilot dossier modal (Overview, Drone Configs, Analytics & Progress, Simulations, Activity & Security Logs).
- `src/lib/firebase/admin.ts` — Server-only Firebase Admin SDK singleton (`FIREBASE_SERVICE_ACCOUNT_JSON`).
- `src/lib/firebase/admin-auth.ts` — Server-side `verifyAdminRequest`, `isAdminEmail`, `getAdminEmailList`, `setAdminUserClaim` (supports Firebase ID tokens and local `mock-token-...` fallback). Admin allowlist includes `ADMIN_EMAILS` env var, `GMAIL_USER` / `SMTP_FROM`, `admin@dronepilot.io`, `navyab431@gmail.com`, and `dhruvdaberao@gmail.com`.
- `src/app/api/admin/check/route.ts` — Server-side admin clearance check endpoint.
- `src/app/api/admin/users/route.ts` — Server-side pilot directory & metrics API (Firebase Admin + local mock fallback).
- `src/app/api/admin/users/[uid]/route.ts` — Server-side user dossier endpoint. Queries **both** `droneConfigurations` and `aircraftConfigurations` (plus `flightSessions` and `sessions`) so existing digital twin configs stored by this repo appear properly.
- `src/app/api/users/count/route.ts` & `src/app/api/pilots/count/route.ts` — Pilot count endpoints.

### Updated Files
- `src/lib/firebase/auth.ts` — Added `getAuthIdToken()` while preserving `updatePilotProfile()` and `updatePilotEmail()`.
- `src/context/auth-context.tsx` — Added `isAdmin` and `getIdToken` while preserving `updateProfile` and `updateEmailAddress` required by `src/app/profile/page.tsx`.
- `src/components/dashboard/dashboard-header.tsx` — Added responsive `MULTIPLAYER` and conditional `ADMIN DECK` links with active orange bottom indicator (`usePathname()`) while keeping `CALL SIGN` (`/profile`) and `SIGN OUT`.

---

## 3. AI Vision, Precision Landing & Dataset Capture

### Added Files
- `src/lib/vision/browser-inference.ts` — `BrowserInferenceEngine` running ResNeXt-50 ONNX inference via `onnxruntime-web` (WASM) on an offscreen 224x224 downward nadir WebGL renderer at 10 Hz.
- `src/lib/vision/landing-assist-fsm.ts` — `LandingAssistController` deterministic state machine (`DISABLED`, `SEARCHING`, `TARGET_ACQUIRED`, `ALIGNING`, `DESCENDING`, `TOUCHDOWN_VERIFY`, `ABORT_OR_GO_AROUND`, `COMPLETE`) with freshness watchdog and immediate manual stick override.
- `src/lib/vision/camera-projection.ts` — Downward camera geometry and 3D-to-2D helipad projection.
- `src/lib/vision/dataset-schema.ts`, `dataset-exporter.ts`, `scenario-generator.ts` — Synthetic precision landing dataset pipeline.
- `src/components/simulator/vision/vision-landing-overlay.tsx` — Aerospace glassmorphism HUD pill (`V` to toggle HUD, `K` to engage/disengage Autonomous Landing Assist, `SCOPE` expandable 224x224 nadir camera view). Positioned at `top-[128px] md:top-[76px]` centered so it never overlaps `DashboardHeader` or the `Aircraft Systems` / `Weather & Radar` drawer toggles.
- `src/app/dataset-capture/page.tsx` — Synthetic dataset capture runner page.
- `src/app/api/model/route.ts` — Server-side model proxy endpoint when `MODEL_SOURCE_URL` / `NEXT_PUBLIC_MODEL_URL` is configured.
- `scripts/setup_model.mjs` & `models/*.json` — ONNX model setup/checksum verification script and validation reports.

### Updated Files
- `src/components/simulator/flight-simulator.tsx` — Integrated `BrowserInferenceEngine`, `LandingAssistController`, `VisionLandingOverlay`, `KeyK` assist toggle, `room` URL param support for `MultiplayerClient`, and forward-cone (`<= 30m`) peer drone targeting boxes using `remoteDroneMgr.getRemoteTargets()`.
- `src/app/fly/page.tsx` — Added `if (authLoading) return;` guard before loading user digital twin configuration.

---

## 4. Dependencies, Build Fixes & Gitignore

- **Packages Added:**
  - `firebase-admin@^13.6.1` (pinned to `13.x` instead of `14.5.1` because `14.5.1` pulls `jwks-rsa@4.1.0`, which uses `require(esm)` on `jose` and failed `next build` on Node `v22.5.1`).
  - `onnxruntime-web@^1.31.1`
  - `tsx@^4.23.15` (devDependency)
- **`next.config.ts`:** Added `serverExternalPackages: ["firebase-admin"]`.
- **`.gitignore`:** Excluded `*.onnx`, `*.onnx.bak`, `*.pt`, `models/*.onnx`, `public/models/*.onnx` so large ML binaries are not committed to Git. `public/models/precision_landing_resnext50.onnx` (100,481,863 bytes, SHA-256 `a0a90a29348b720206b763ceeff625af1564bd4ec0c93b5052dd4f6faf90774e`) was staged locally and verified with `node scripts/setup_model.mjs --verify`.

---

## 5. Verification Results (Post-Integration)

- `npx tsc --noEmit` — Passed (exit code 0).
- `npm run build` — Passed across all 22 App Router routes (exit code 0).
- `npx tsx src/__tests__/admin-dashboard.test.ts` — 5/5 passed.
- `npx tsx src/__tests__/multiplayer-coordinator.test.ts` — 7/7 passed.
- `npx tsx src/__tests__/dataset-generation.test.ts` — 18/18 passed.
- `npx tsx src/__tests__/landing-assist.test.ts` — 68/68 passed.
- Note: Pre-existing `src/__tests__/digital-twin.test.ts` (not modified) has 10/11 passing (`digitalTwinToDroneDefinition` in this repo intentionally includes battery mass in `def.mass`, unlike the preset dry-mass assertion in that test).
