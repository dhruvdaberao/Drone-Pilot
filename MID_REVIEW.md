# DRONE PILOT: Comprehensive Mid-Review Technical Guide & Presentation Dossier

**Project Title:** DRONE PILOT — Web-Based High-Fidelity 6-DoF Digital Twin UAV Simulation, Multiplayer Squadron & AI Vision Precision Landing Platform  
**Developer/Presenter:** Dhruv Daberao (Callsign: DHRUV DABERAO)  
**Academic Milestone:** Mid-Project Review & Technical Evaluation  
**Local Live Demonstration Link:** `http://192.168.0.241:3000`  
**Repository Branch:** `main` (Verified Production Build)

---

## Table of Contents
1. [Executive Summary & Elevator Pitch](#1-executive-summary--elevator-pitch)
2. [Problem Statement & Academic Motivation](#2-problem-statement--academic-motivation)
3. [System Architecture & Engineering Design](#3-system-architecture--engineering-design)
4. [Detailed Module Breakdown (From Scratch)](#4-detailed-module-breakdown-from-scratch)
5. [Technical Innovations & Optimization Highlights](#5-technical-innovations--optimization-highlights)
6. [Step-by-Step Local Demonstration Guide for Evaluators](#6-step-by-step-local-demonstration-guide-for-evaluators)
7. [Word-for-Word 5-Minute Live Presentation Script](#7-word-for-word-5-minute-live-presentation-script)
8. [Comprehensive Viva / Oral Defense Q&A (Top 18 Questions)](#8-comprehensive-viva--oral-defense-qa-top-18-questions)
9. [Milestone Checklist & Future Roadmap](#9-milestone-checklist--future-roadmap)

---

## 1. Executive Summary & Elevator Pitch

### What is DRONE PILOT?
**DRONE PILOT** is an educational, cloud-integrated **Digital Twin**, **high-fidelity 6 Degrees-of-Freedom (6-DoF) flight simulator**, **multiplayer squadron platform**, and **AI computer-vision precision landing testbed** running entirely inside modern web browsers via WebGL (Three.js), WebAssembly (ONNX Runtime Web), and Next.js 15.

It bridges the divide between **aeronautical theory**, **autonomous perception**, and **practical field piloting**:
- **Canonical Digital Twin Configurator**: Configure mathematically accurate UAV twins (Quadcopter X4, Hexacopter 6B, Octacopter 8C) by specifying motor KV, propeller pitch/diameter, ESC refresh rate, battery chemistry (3S/4S/6S), and payload mass.
- **60 Hz Authoritative 6-DoF Physics**: Simulates realistic aerodynamic forces in real time—including Thrust-to-Weight Ratio (TWR), quadratic air drag, dynamic wind turbulence, temperature-dependent air density, ground effect, rotor wash downwash, and mid-air proximity hazards (TCAS).
- **Room-Scoped Multiplayer Squadron (`/multiplayer`)**: Pilots create or join 6-character squadron rooms, synchronize readiness and localized Indian airspace maps, and fly together in isolated multiplayer airspace with swarm followers and live peer target tracking.
- **AI Vision Precision Landing & Dataset Pipeline (`/dataset-capture`)**: Runs a trained **ResNeXt-50 ONNX** vision model in-browser at **10 Hz** on an offscreen 224×224 downward nadir camera, driving a deterministic **Landing Assist Finite State Machine (FSM)** with instant manual stick override, plus a built-in synthetic dataset generator.
- **RBAC Admin Operations Deck (`/admin`)**: Server-verified administrative dashboard via Firebase Admin SDK for monitoring pilot rosters, digital twin configs, flight sessions, and security activity.

### The 30-Second Elevator Pitch
> *"Sir, physical drone testing is expensive, hazardous, and heavily restricted by weather and aviation rules. Existing tools like Gazebo or AirSim require dedicated Linux workstations and GPUs. DRONE PILOT solves this by delivering a browser-native 6-DoF Digital Twin flight simulator, room-based multiplayer squadron, and real-time AI vision precision landing system with zero client installation. On any laptop over local Wi-Fi, we can design custom multirotors, inject wind or motor faults, fly in synchronized multiplayer rooms, and watch an in-browser ResNeXt-50 neural network autonomously align and land the drone."*

---

## 2. Problem Statement & Academic Motivation

### Practical Challenges in UAV Engineering, Autonomy & Training
1. **High Crash Costs & Hardware Damage**: Novice pilots and unvalidated autonomous landing controllers frequently crash, damaging carbon frames, brushless motors, and LiPo batteries.
2. **Safety Hazards**: High-speed propellers and lithium batteries create physical safety risks during indoor or campus testing.
3. **Regulatory Barriers (DGCA / FAA)**: Outdoor multirotor testing requires airspace clearances, NPNT/geo-fence compliance, and certified training zones.
4. **Disconnected Simulation & ML Pipelines**: Training computer vision models for autonomous helipad landing usually requires exporting synthetic images from offline tools (Blender/AirSim), training in PyTorch, and separately deploying on C++/ROS rigs—with no lightweight browser testbed.
5. **The "Arcade vs. Engineering" Simulator Gap**: Consumer games lack real aerodynamics (motor torque, battery voltage sag, air density), while research simulators are difficult to deploy for classroom or remote evaluation.

### Our Solution
DRONE PILOT unifies **aerodynamic simulation**, **collaborative multiplayer training**, **administrative fleet governance**, and **browser-native deep learning inference** into one instant-access web platform.

---

## 3. System Architecture & Engineering Design

```mermaid
flowchart TD
    subgraph UI_Layer["Frontend & UI Layer (React 19 / Next.js 15)"]
        UI_Dash["Hangar & Fleet Dashboard (/dashboard)"]
        UI_Config["Digital Twin Configurator (/configure)"]
        UI_Mode["Flight Mode Selector (/mode)"]
        UI_Multi["Multiplayer Squadron Lobby (/multiplayer)"]
        UI_Admin["Admin Operations Deck (/admin)"]
        UI_Profile["Pilot Profile & Fleet Manager (/profile)"]
        UI_HUD["Aviation HUD & Vision Overlay (V / K)"]
        UI_Data["Synthetic Dataset Runner (/dataset-capture)"]
    end

    subgraph State_Auth["Auth, RBAC & Sync Layer"]
        Sync_Auth["Firebase Auth & Admin RBAC (/api/admin/*)"]
        Sync_Store["Firestore Twin Registry & LocalStorage Cache"]
        Sync_Room["Room Coordinator & BroadcastChannel / Firestore"]
        Sync_Loop["20 Hz Throttled Telemetry Bridge"]
    end

    subgraph Simulation_AI["Simulation & AI Core"]
        Physics_6DoF["6-DoF Rigid Body Solver (60 Hz)"]
        Atmo_Model["Atmospheric Twin (Wind/Turbulence/Density)"]
        Safety_TCAS["Multi-Drone TCAS & Rotor Wash Deflection"]
        AI_Infer["BrowserInferenceEngine (ResNeXt-50 ONNX @ 10 Hz)"]
        AI_FSM["LandingAssistController FSM (Manual Override)"]
    end

    subgraph Render_Pipeline["WebGL Render Pipeline (Three.js)"]
        WebGL_Scene["Indian Aerospace Sectors & Helipads"]
        WebGL_Aircraft["Multirotor Geometry & High-RPM Propeller Blurs"]
        WebGL_Nadir["Offscreen 224x224 Downward Nadir Renderer"]
    end

    UI_Config -->|Saves Twin| Sync_Store
    Sync_Store -->|Loads Specs| Physics_6DoF
    UI_Multi -->|Creates/Joins Room| Sync_Room
    Sync_Room -->|Syncs Remote Drones| Physics_6DoF
    Physics_6DoF -->|60 Hz State| WebGL_Aircraft
    Physics_6DoF -->|20 Hz Telemetry| Sync_Loop
    Sync_Loop -->|Updates| UI_HUD
    WebGL_Nadir -->|224x224 RGB Tensor| AI_Infer
    AI_Infer -->|Target Coords & Confidence| AI_FSM
    AI_FSM -->|Autopilot Commands| Physics_6DoF
    Atmo_Model -->|Perturbs Forces| Physics_6DoF
    Safety_TCAS -->|Proximity Alerts| UI_HUD
    Sync_Auth --> UI_Admin
    Sync_Auth --> UI_Profile
```

### Key Architectural Pillars
1. **Decoupled 60 Hz Physics / 20 Hz UI / 10 Hz AI Inference**:
   - The rigid-body 6-DoF solver runs deterministically at **60 Hz** using mutable Three.js vectors.
   - React HUD updates are throttled to **20 Hz** so DOM reconciliation never stalls WebGL frames.
   - The ResNeXt-50 ONNX model runs asynchronously at **10 Hz** on pre-allocated `Float32Array` buffers inside `onnxruntime-web` (WASM), avoiding garbage-collection spikes.
2. **Server-Verified RBAC & Multi-Mode Persistence**:
   - Firebase Client Auth handles pilot login and native email verification (`verifyBeforeUpdateEmail`), while Firebase Admin SDK (`firebase-admin`) verifies server-side `/api/admin/*` endpoints with clean local mock-token fallback when offline.
3. **Room-Scoped Multiplayer Isolation**:
   - Supports both open airspace (`active_airspace`) and isolated 6-character rooms (`multiplayer_rooms/<roomCode>/players`) via Firestore + `BroadcastChannel` for instant cross-tab and cross-device flight.

---

## 4. Detailed Module Breakdown (From Scratch)

### Module 1: Fleet Hangar & Canonical Digital Twin Configurator
- **Location**: `src/app/configure/page.tsx` & `src/lib/drones/`
- **Supported Multi-Rotor Airframes**:
  - **Quadcopter X4**: Agile freestyle and reconnaissance platform (4 motors, symmetric X-frame).
  - **Hexacopter 6B**: High-redundancy industrial inspection platform (6 motors; maintains controlled descent on single motor loss).
  - **Octacopter 8C**: Heavy-lift cinema and logistics rig (8 motors, maximum payload capacity).
- **Tunable Engineering Parameters**:
  - Motor KV rating, propeller diameter/pitch, 3S/4S/6S LiPo cell counts with voltage sag, and additive payload mass.
  - **Thrust-to-Weight Ratio (TWR)**:
    $$\text{TWR} = \frac{\text{Total Maximum Thrust (gf)}}{\text{Total Aircraft Mass + Payload (g)}}$$
    *(TWR > 2.0 = Agile, TWR 1.5–2.0 = Stable Trainer, TWR < 1.0 = Cannot Lift Off)*.

---

### Module 2: High-Fidelity 6-DoF Physics Engine
- **Location**: `src/lib/simulation/flight-physics.ts`
- **Translational ($X, Y, Z$) & Rotational ($\phi, \theta, \psi$) Dynamics**:
  - Computes net gravity, motor thrust vectors, quadratic aerodynamic drag ($F_{\text{drag}} = \frac{1}{2} \rho v^2 C_d A$), wind force, differential roll/pitch moments, and CW/CCW counter-torque yaw.
- **Ground Effect ($h < 1.5D$)** & **PID Stabilization Loop**:
  - Simulates cushion lift near the ground and onboard PID auto-leveling when control sticks center.

---

### Module 3: Dynamic Atmospheric Twin & Localized Indian Sectors
- **Location**: `src/lib/simulation/environmental-engine.ts` & `src/lib/world/world-definition.ts`
- **Localized Indian Aerospace Regions**:
  - Includes **Yelahanka Flight Academy**, **Konkan Coastal Bluffs**, **Cyberabad Tech Metropolis**, **Nhava Sheva Cargo Port (JNPT)**, **Sahyadri Western Ghats Range**, and **Dandeli Reserve Forest**.
- **Atmospheric Perturbations**: Wind speed/direction, multi-octave turbulence noise, temperature-adjusted air density ($\rho = \frac{P}{R \cdot T}$), and monsoon rainfall intensity.

---

### Module 4: Tactical Telemetry HUD, Flight Coach & Safety Systems
- **Location**: `src/components/simulator/telemetry-hud.tsx`, `glass-panels.tsx`, `src/lib/simulation/scenario-engine.ts`
- **Instruments**: Artificial horizon, altitude/airspeed/vertical-speed tapes, LiPo voltage/current/mAh telemetry, and per-motor RPM status bars.
- **TCAS & Rotor Wash**: Detects mid-air proximity (<15 m Caution, <5 m Warning) and Vortex Ring State / downwash wake turbulence from nearby aircraft.
- **Flight Coach**: Evaluates Hover Stability, Waypoint Navigation, Crosswind Landing, and Motor Failure Recovery with persistent guidance dialogs (`OK` acknowledgment) and post-flight debriefs.

---

### Module 5: Mode Selection, Persistent Multiplayer & LAN Airspace
- **Location**: `src/app/mode/page.tsx`, `src/app/multiplayer/page.tsx`, `src/app/api/multiplayer/`, `src/components/multiplayer/`, `src/lib/multiplayer/session-coordinator.ts`, `src/components/simulator/multiplayer/remote-drone-manager.ts`
- **Capabilities**:
  - Dedicated **`/mode`** flow separating **Single Player** (`/environment`) and **Multiplayer** (`/multiplayer`) right after aircraft configuration.
  - Create or join **permanent Public or password-protected Private rooms** (`/api/multiplayer/rooms` + `data/multiplayer-rooms.json`), select independent aircraft and per-pilot starting dropzones, and share invite links (`Share2`).
  - Triple transport via **Firestore** (`multiplayer_rooms/{roomCode}/players`), **LAN Airspace Relay** (`/api/multiplayer/airspace/[roomCode]`), and **`BroadcastChannel`** (`drone_pilot_airspace_<roomCode>`) for cross-tab and cross-Wi-Fi flight.
  - Renders remote aircraft, optional swarm followers (`droneQuantity`), crash states (`isCrashed`), teammate targeting on `IslandMapModal`, and forward-cone (`<= 30m`) peer targets for HUD tracking.

---

### Module 6: AI Vision Precision Landing & Synthetic Dataset Pipeline
- **Location**: `src/lib/vision/browser-inference.ts`, `landing-assist-fsm.ts`, `camera-projection.ts`, `src/components/simulator/vision/vision-landing-overlay.tsx`, `src/app/dataset-capture/page.tsx`, `src/app/api/model/route.ts`
- **Browser ONNX Inference Engine (`BrowserInferenceEngine`)**:
  - Renders a genuine **224×224 downward nadir camera** feed onto an offscreen WebGL canvas.
  - Applies ImageNet normalization (`mean = [0.485, 0.456, 0.406]`, `std = [0.229, 0.224, 0.225]`) into pre-allocated tensors and executes a **ResNeXt-50 multi-task ONNX model** via `onnxruntime-web` (WASM) at **10 Hz**.
  - Outputs helipad center coordinates $(u, v)$, bounding box, detection confidence, scene classification, and inference latency (`ms`).
- **Guarded Landing Assist FSM (`LandingAssistController`)**:
  - Deterministic state machine: `DISABLED` → `SEARCHING` → `TARGET_ACQUIRED` → `ALIGNING` → `DESCENDING` → `TOUCHDOWN_VERIFY` → `COMPLETE` (or `ABORT_OR_GO_AROUND`).
  - **Safety Watchdogs**: Rejects stale frames older than `350 ms`, aborts after `800 ms` of target loss, clamps max tilt authority to `0.15` (~5–6°), targets gentle `-0.55 m/s` descent, and guarantees **immediate manual pilot override** whenever the user touches flight sticks.
  - **Vision HUD Controls**: Press **`V`** to toggle the Vision HUD pill, click **`SCOPE`** for the live 224×224 nadir camera view, and press **`K`** to engage/disengage Autonomous Landing Assist.
- **Synthetic Dataset Capture (`/dataset-capture`)**:
  - Automates multi-run camera sweeps over all 9 helipads with exact 3D-to-2D projection labels, exporting train/val/test split manifests in **JSONL** and **CSV** formats for PyTorch → ONNX training.

---

### Module 7: Admin Operations Deck & Pilot Profile Portal
- **Locations**: `src/app/admin/page.tsx`, `src/components/admin/`, `src/app/api/admin/*`, `src/app/profile/page.tsx`
- **Admin Deck (`/admin`)**:
  - Protected by `AdminGuard` and server-side `/api/admin/check` verification (`firebase-admin` token check + allowlist).
  - Displays live fleet KPIs (Total Pilots, Active, Verified, Unverified, Disabled), search/filter controls, and a multi-tab **Pilot Dossier Modal** (Overview, Drone Configs across `droneConfigurations` & `aircraftConfigurations`, Analytics, Simulations, and Security Logs).
- **Pilot Profile (`/profile`)**:
  - Editable tactical Callsign, native Firebase `verifyBeforeUpdateEmail` security updates, and one-click **[Configure Twin]** / **[Fly Aircraft]** fleet links.

---

## 5. Technical Innovations & Optimization Highlights

| Challenge Encountered | Root Cause | Solution Implemented |
| :--- | :--- | :--- |
| **Simulator Stutter on Laptop GPUs** | `preserveDrawingBuffer: true` forced GPU framebuffer copies every frame. | Disabled buffer preservation (`preserveDrawingBuffer: false`) for native swap-chain **60 FPS**. |
| **Shadow Rasterization Bottleneck** | 2048×2048 directional shadow maps overtaxed integrated GPUs. | Tuned shadow cascades to **1024×1024** with depth bias, cutting GPU fill overhead by **400%**. |
| **In-Browser ML Garbage Collection Spikes** | Allocating 224×224 RGB tensors 10 times/sec caused frame hitches. | Pre-allocated static `Float32Array` (`1×3×224×224`) and `Uint8Array` buffers inside `BrowserInferenceEngine`. |
| **Autonomous Landing Safety & Override** | Stale neural network predictions could crash a descending UAV. | Built `LandingAssistController` FSM with `350 ms` frame freshness check, `800 ms` loss abort, tilt clamp, and instant stick override. |
| **Propeller Visibility & HUD Clutter** | Blades disappeared at >12k RPM; open drawers bled background buttons. | Added safety-orange tipped motion blur discs, enlarged card typography, and positioned Vision HUD cleanly below header nav. |
| **100 MB+ GitHub Model Size Limit** | ResNeXt-50 ONNX weighs `100.48 MB` (>100 MB GitHub limit). | Excluded `*.onnx` in `.gitignore`, added SHA-256 verification tool (`scripts/setup_model.mjs`), and added `/api/model` streaming proxy. |

---

## 6. Step-by-Step Local Demonstration Guide for Evaluators

When presenting to your professor ("Sir"), run the pre-compiled production build bound to your network interface:

### Preparation on Your PC:
1. Open Windows PowerShell or Command Prompt in the project folder:
   ```powershell
   cd C:\Users\wbl\Desktop\Drone-Pilot
   ```
2. Start the production server bound to all local network interfaces:
   ```powershell
   npx next start -H 0.0.0.0 -p 3000
   ```
   *(Local: `http://localhost:3000` — Network: `http://192.168.0.241:3000`)*

### Giving the Link to Sir:
- Sir connects their laptop, tablet, or phone to the **same Wi-Fi / LAN network** and opens:
  ```
  http://192.168.0.241:3000
  ```
- **Multi-User Live Demo**: You can open `/multiplayer` on your PC to **Create a Room**, give the 6-character code to Sir on their device, have Sir join on `http://192.168.0.241:3000/multiplayer`, and fly together in the same 3D airspace!
- *(Note on AI Vision Model)*: Ensure `public/models/precision_landing_resnext50.onnx` is present locally (or `MODEL_SOURCE_URL` is set) to activate the live ResNeXt-50 neural network; manual flight, physics, multiplayer, and admin modules operate 100% independently even without the ONNX binary.

---

## 7. Word-for-Word 5-Minute Live Presentation Script

### Minute 0:00 – 0:50: Introduction & Problem Context
> *"Good morning, Sir. Today I am presenting **DRONE PILOT**, a browser-based Digital Twin UAV simulator, multiplayer squadron platform, and AI vision precision landing testbed. Physical drone testing risks costly crashes and faces strict aviation rules, while simulators like Gazebo require heavy Linux setups. Our platform runs hardware-accelerated 6-DoF aerodynamics, multiplayer rooms, and neural-network landing directly inside any modern browser with zero installation."*

### Minute 0:50 – 1:45: Digital Twin Configurator (`/configure`)
> *"Here in the Hangar, Sir, we don't fly fixed arcade presets—we configure an engineering Digital Twin: Quadcopter X4, Hexacopter 6B, or Octacopter 8C. Adjusting motor KV, propeller size, 3S–6S battery cells, and payload mass recalculates the live **Thrust-to-Weight Ratio (TWR)** and battery discharge profile before entering flight."*

### Minute 1:45 – 2:50: 6-DoF Simulator, Weather & TCAS (`/fly`)
> *"Launching the simulator, our deterministic 60 Hz solver computes lift, quadratic drag, ground effect, and PID attitude control while React HUD updates are throttled to 20 Hz for locked 60 FPS rendering. We can inject monsoon rain, crosswinds, and turbulence across localized Indian sectors like Konkan Coastal Bluffs or Sahyadri Western Ghats, and trigger TCAS proximity alerts."*

### Minute 2:50 – 3:55: AI Vision Precision Landing & Dataset Pipeline (`V` / `K` & `/dataset-capture`)
> *"For autonomous perception, pressing `V` opens our Vision HUD and `SCOPE` shows the live 224×224 downward nadir camera. A ResNeXt-50 ONNX model runs in-browser via WebAssembly at 10 Hz to detect helipads and drive our deterministic Landing Assist Finite State Machine (`K`), complete with staleness checks and instant manual pilot override. We also built `/dataset-capture` to synthetically generate labeled JSONL/CSV datasets across all 9 helipads."*

### Minute 3:55 – 5:00: Multiplayer Squadron, Admin Deck & Conclusion (`/multiplayer`, `/admin`, `/profile`)
> *"Finally, pilots can host 6-character rooms in `/multiplayer`—Sir, you can even join my room right now from your browser at `192.168.0.241:3000`—while administrators monitor registered pilots, twin configs, and session telemetry in the RBAC-protected `/admin` Operations Deck. Thank you, Sir; I am ready for questions."*

---

## 8. Comprehensive Viva / Oral Defense Q&A (Top 18 Questions)

### Q1: What makes this a "Digital Twin" rather than just a 3D drone game?
**Answer:** Games apply simplified velocity offsets. DRONE PILOT models motor KV, battery discharge curves, propeller swept area, quadratic aerodynamic drag ($F = \frac{1}{2}\rho v^2 C_d A$), and rotational inertia. Adding 500 g of payload lowers TWR, increases hover throttle, and drains the LiPo faster.

### Q2: How does the physics engine calculate lift and thrust?
**Answer:** Each motor's thrust is derived from rotational velocity, propeller diameter $D$, pitch $P$, and air density $\rho$ ($T = C_T \cdot \rho \cdot n^2 \cdot D^4$). Differential thrust creates roll/pitch moments, while CW/CCW rotor drag creates yaw torque.

### Q3: Why Three.js + Next.js instead of Unity or Unreal WebGL?
**Answer:** Unity/Unreal WebGL exports create massive 50–200 MB payloads with slow startup and high RAM pressure. Three.js + Next.js delivers fast modular page loads, native TypeScript integration, and smooth browser WebGL acceleration.

### Q4: How did you optimize simulator performance to 60 FPS on standard laptops?
**Answer:** We disabled `preserveDrawingBuffer` (enabling fast GPU swap-chains instead of per-frame buffer copies), lowered directional shadow maps from 2048×2048 to 1024×1024 with depth bias, and decoupled the 60 Hz physics loop from 20 Hz React HUD updates.

### Q5: How does wind, turbulence, and Ground Effect work?
**Answer:** Wind shifts relative air velocity, altering quadratic drag. Turbulence injects multi-octave pseudo-random vector oscillations that the PID controller resists. Within $h < 1.5D$ of the ground, Ground Effect boosts effective thrust via trapped downwash cushion pressure.

### Q6: What happens during a motor failure scenario?
**Answer:** Losing one motor on a Quadcopter X4 causes uncontrolled yaw/roll spin, whereas Hexacopter 6B and Octacopter 8C redistribute power across healthy arms so a trained pilot can execute an emergency descent.

### Q7: How does the AI Vision Precision Landing pipeline work inside the browser?
**Answer:** `BrowserInferenceEngine` renders an offscreen 224×224 downward WebGL view, applies ImageNet normalization into a pre-allocated tensor, and executes a **ResNeXt-50 ONNX** model at 10 Hz via `onnxruntime-web` (WebAssembly). Predictions feed `LandingAssistController`.

### Q8: How do you ensure the AI Landing Assist cannot crash the drone if predictions fail?
**Answer:** `LandingAssistController` is a guarded Finite State Machine (`SEARCHING` → `TARGET_ACQUIRED` → `ALIGNING` → `DESCENDING` → `TOUCHDOWN_VERIFY`). It rejects detections older than `350 ms`, transitions to `ABORT_OR_GO_AROUND` if the target is lost for `800 ms`, caps pitch/roll commands at `0.15`, and gives immediate priority to manual stick input.

### Q9: Why is the ONNX model file not committed directly to GitHub?
**Answer:** The exported ResNeXt-50 ONNX weights are `100,481,863` bytes (~100.48 MB), exceeding GitHub's 100 MB file limit. We excluded `*.onnx` via `.gitignore`, added SHA-256 integrity verification in `scripts/setup_model.mjs`, and built `/api/model` to stream from external storage/CDNs.

### Q10: How did you generate training data for the vision model?
**Answer:** Through `/dataset-capture`, which sweeps a downward nadir camera across all 9 helipads in varying viewpoints/conditions, projects exact 3D helipad bounds into 2D image coordinates (`camera-projection.ts`), splits by flight run to prevent data leakage, and exports JSONL/CSV manifests.

### Q11: How does room-scoped Multiplayer prevent players from controlling or colliding across separate rooms?
**Answer:** `session-coordinator.ts` isolates sessions via unique 6-character room codes (`multiplayer_rooms/<roomCode>/players` in Firestore and `drone_pilot_airspace_<roomCode>` in `BroadcastChannel`). Telemetry sanitization strips unauthorized control fields and keeps each room's aircraft isolated.

### Q12: How do TCAS and Rotor Wash interact in multiplayer airspace?
**Answer:** The HUD computes 3D separation to nearby room pilots (triggering Caution at <15 m and Warning at <5 m), while `flight-physics.ts` applies wake downwash turbulence when flying beneath another rotorcraft.

### Q13: How is the Admin Operations Deck secured?
**Answer:** `/admin` uses both client guards (`AdminGuard`) and server-side verification (`/api/admin/check`) backed by `firebase-admin`. Every request validates the Firebase ID token and checks the email/admin-claim allowlist before exposing user dossiers or fleet configurations.

### Q14: Can Firebase handle email updates directly without Brevo?
**Answer:** Yes. `auth.ts` uses Firebase's native `verifyBeforeUpdateEmail`, which emails a cryptographic confirmation link to the new address before committing the change—requiring no external email/OTP vendor.

### Q15: How does the battery discharge model work?
**Answer:** We sum motor current draws ($I = P / V$) and electronics overhead, integrate over time to deduct consumed mAh from battery capacity, and apply internal-resistance voltage sag under heavy throttle.

### Q16: Why localize dropzones to Indian aerospace sectors?
**Answer:** Sectors like Yelahanka Flight Academy, Konkan Coastal Bluffs, Cyberabad Metropolis, JNPT Cargo Port, Sahyadri Western Ghats, and Dandeli Forest model authentic variations in elevation, temperature, air density, urban obstacles, and monsoon wind relevant to Indian DGCA operations.

### Q17: How does the local network link (`http://192.168.0.241:3000`) work for evaluators?
**Answer:** Running `next start -H 0.0.0.0 -p 3000` binds the server to the local Ethernet/Wi-Fi network interface so any browser on the same LAN can load the pre-compiled app and join multiplayer sessions with zero installation.

### Q18: What is your future roadmap after the Mid-Review?
**Answer:** Integrating WebHID/Gamepad API for physical RC transmitters (Radiomaster/FrSky), connecting `PX4SimulationAdapter` / `GazeboSimulationAdapter` via MAVLink (`mavlink2rest`), and adding autonomous GPS waypoint mission planning.

---

## 9. Milestone Checklist & Future Roadmap

```mermaid
flowchart LR
    subgraph Done["Milestones Achieved (Mid-Review)"]
        D1["6-DoF Deterministic Physics & Atmospheric Twin"]
        D2["Hangar Digital Twin Configurator & Pilot Profile"]
        D3["Aviation HUD, TCAS Radar & Flight Coach"]
        D4["Room-Scoped Multiplayer Lobby & Swarm Sync"]
        D5["ResNeXt-50 ONNX AI Vision & Guarded Landing FSM"]
        D6["Synthetic Dataset Capture Pipeline"]
        D7["RBAC Admin Operations Deck (/admin)"]
    end

    subgraph Roadmap["Future Scope (Final Review)"]
        R1["WebHID Physical RC Transmitter Control"]
        R2["MAVLink / PX4 Hardware-in-the-Loop Adapter"]
        R3["Autonomous GPS Waypoint Mission Planner"]
        R4["Dynamic Heightmap Terrain Raycasting"]
    end

    Done --> Roadmap
```

### Current Verification & Health Summary
- **Next.js App Router Routes**: 27 route entrypoints (17 pages + 10 API endpoints).
- **Automated Test Suites**: Admin Dashboard (`5/5`), Multiplayer Coordinator (`7/7`), Dataset Generation (`18/18`), and Landing Assist FSM (`68/68`) all passing; `tsc --noEmit` exits with `0` errors.
- **Physics & AI Frequencies**: 60 Hz Physics Solver / 20 Hz Telemetry HUD / 10 Hz In-Browser ONNX Inference.
- **Visual & Terrain Polish (`8ea8ca2`)**: Procedural PBR asphalt/concrete textures (`world-materials.ts`), ACES Filmic tone mapping, safe terrain spawn elevation (`actualGroundY + 1.5`), and scaled pilot nameplates.
- **Deployment Mode**: Production server bound to `0.0.0.0:3000` for instant LAN access.
