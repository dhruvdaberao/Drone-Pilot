import assert from "node:assert";
import {
  createLobbySession,
  joinLobbySession,
  selectSessionDrone,
  toggleMemberReady,
  selectSessionMap,
  startLobbySession,
  leaveLobbySession,
  processParticipantTelemetry,
  handleParticipantDisconnect,
  getSessionByCode,
} from "../lib/multiplayer/session-coordinator";
import { DRONES } from "../lib/drones";

console.log("=== DRONEPILOT: PHASE 5 MULTIPLAYER COORDINATOR TEST SUITE ===");

// Mock storage
const lobbyStore = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (key: string) => lobbyStore.get(key) || null,
  setItem: (key: string, value: string) => lobbyStore.set(key, value),
  removeItem: (key: string) => lobbyStore.delete(key),
};

const hostId = "host_pilot_alpha";
const cadetId = "cadet_pilot_bravo";
const intruderId = "intruder_user_charlie";

// 1. Session Creation & Room Code Generation
console.log("\n[Test 1/7] Creating multiplayer session and room code...");
const createRes = createLobbySession(hostId, "Host Commander", "aero-trainer-x4", "coast", "Squad Alpha Room");
assert.strictEqual(createRes.success, true);
assert.ok(createRes.session);
const session = createRes.session;
assert.strictEqual(session.roomCode.length, 6);
assert.strictEqual(session.hostUserId, hostId);
assert.strictEqual(session.participants.length, 1);
assert.strictEqual(session.participants[0].isHost, true);
assert.strictEqual(session.selectedMap, "coast");
console.log("  ✓ PASS: Room generated with 6-character room code and host registered");

// 2. Joining Session with Room Code
console.log("\n[Test 2/7] Joining session with room code...");
const joinRes = joinLobbySession(session.roomCode, cadetId, "Wingman Bravo", "skymapper-6b");
assert.strictEqual(joinRes.success, true);
assert.ok(joinRes.session);
assert.strictEqual(joinRes.session.participants.length, 2);

const joinedCadet = joinRes.session.participants.find((p) => p.userId === cadetId);
assert.ok(joinedCadet);
assert.strictEqual(joinedCadet.droneModelId, "skymapper-6b");
assert.strictEqual(joinedCadet.droneCategory, "hexacopter");
assert.strictEqual(joinedCadet.isHost, false);
assert.strictEqual(joinedCadet.isReady, false);

// Joining an invalid room code fails gracefully
const badJoin = joinLobbySession("NONEXIST", cadetId, "Wingman");
assert.strictEqual(badJoin.success, false);
assert.ok(badJoin.error && badJoin.error.includes("not found"));
console.log("  ✓ PASS: Second pilot joins session and invalid room codes are rejected");

// 3. Drone selection isolation
console.log("\n[Test 3/7] Drone selection & independent vehicle models...");
// Cadet switches to Titan Octo
const selectRes = selectSessionDrone(session.roomCode, cadetId, "titan-octo-8c");
assert.strictEqual(selectRes.success, true);
const cadetAfterSelect = selectRes.session?.participants.find((p) => p.userId === cadetId);
assert.strictEqual(cadetAfterSelect?.droneModelId, "titan-octo-8c");
assert.strictEqual(cadetAfterSelect?.droneCategory, "octacopter");

// Host's drone MUST remain aero-trainer-x4 (zero cross-contamination)
const hostAfterSelect = selectRes.session?.participants.find((p) => p.userId === hostId);
assert.strictEqual(hostAfterSelect?.droneModelId, "aero-trainer-x4");
assert.strictEqual(hostAfterSelect?.droneCategory, "quadcopter");
console.log("  ✓ PASS: Selected drone models are isolated per participant");

// 4. Map selection permission enforcement
console.log("\n[Test 4/7] Map selection permissions (Host-only)...");
// Cadet attempts to change map -> Must be rejected
const cadetMapChange = selectSessionMap(session.roomCode, cadetId, "city");
assert.strictEqual(cadetMapChange.success, false);
assert.ok(cadetMapChange.error && cadetMapChange.error.includes("Permission denied"));

// Host changes map -> Must succeed
const hostMapChange = selectSessionMap(session.roomCode, hostId, "city");
assert.strictEqual(hostMapChange.success, true);
assert.strictEqual(hostMapChange.session?.selectedMap, "city");
console.log("  ✓ PASS: Only session host can change flight map");

// 5. Readiness and Session Launch
console.log("\n[Test 5/7] Readiness tracking and flight launch...");
// Host attempts to launch while cadet is not ready -> Must fail
const prematureStart = startLobbySession(session.roomCode, hostId);
assert.strictEqual(prematureStart.success, false);
assert.ok(prematureStart.error && prematureStart.error.includes("Waiting for"));

// Cadet marks ready
const readyRes = toggleMemberReady(session.roomCode, cadetId, true);
assert.strictEqual(readyRes.success, true);
assert.strictEqual(readyRes.session?.participants.find((p) => p.userId === cadetId)?.isReady, true);

// Host launches session -> Must succeed
const startRes = startLobbySession(session.roomCode, hostId);
assert.strictEqual(startRes.success, true);
assert.strictEqual(startRes.session?.status, "AIRBORNE");
console.log("  ✓ PASS: Host launches flight session only when all squadron pilots are ready");

// 6. Telemetry Safety, Coordinate Sanitization, and Ownership Enforcement
console.log("\n[Test 6/7] Strict telemetry ownership & anti-cross-control...");
// Legitimate packet from Cadet
const validCadetPacket = {
  playerId: cadetId,
  position: { x: 120.5, y: 45.0, z: -80.2 },
  rotation: { pitch: 0.1, roll: 0.0, yaw: 1.57 },
  velocity: { x: 5.0, y: -0.5, z: 2.0 },
};
const teleCadetRes = processParticipantTelemetry(session.roomCode, cadetId, validCadetPacket);
assert.strictEqual(teleCadetRes.success, true);
assert.strictEqual(teleCadetRes.sanitized?.playerId, cadetId);
assert.strictEqual(teleCadetRes.sanitized?.position.y, 45.0);

// Attack vector: Cadet attempts to send packet commanding Host's aircraft
const spoofPacket = {
  playerId: hostId, // Attempting to spoof host!
  position: { x: 0, y: 0, z: 0 },
};
const spoofRes = processParticipantTelemetry(session.roomCode, cadetId, spoofPacket);
assert.strictEqual(spoofRes.success, false);
assert.ok(spoofRes.error && spoofRes.error.includes("Security violation"));

// Non-member (intruder) telemetry is rejected
const intruderRes = processParticipantTelemetry(session.roomCode, intruderId, { playerId: intruderId });
assert.strictEqual(intruderRes.success, false);
assert.ok(intruderRes.error && intruderRes.error.includes("Unauthorized"));
console.log("  ✓ PASS: Anti-cross-control and ownership validation strictly enforced");

// 7. Disconnection and Reconnection safety
console.log("\n[Test 7/7] Graceful disconnect & remaining session integrity...");
handleParticipantDisconnect(session.roomCode, cadetId);
const sessionAfterDisconnect = getSessionByCode(session.roomCode);
assert.ok(sessionAfterDisconnect);
// Cadet's telemetry feed is cleanly pruned so ghost drones do not linger
assert.strictEqual(sessionAfterDisconnect.telemetryFeed[cadetId], undefined);
// Host aircraft remains completely intact
assert.strictEqual(sessionAfterDisconnect.participants.length, 2);

// Reconnection
const reconRes = joinLobbySession(session.roomCode, cadetId, "Wingman Bravo");
assert.strictEqual(reconRes.success, true);
assert.strictEqual(reconRes.session?.participants.find((p) => p.userId === cadetId)?.connectionStatus, "CONNECTED");

// Host leaves room -> Host authority safely transfers to cadet without corrupting session
const leaveRes = leaveLobbySession(session.roomCode, hostId);
assert.strictEqual(leaveRes.success, true);
assert.strictEqual(leaveRes.remainingCount, 1);
assert.strictEqual(leaveRes.session?.hostUserId, cadetId);
assert.strictEqual(leaveRes.session?.participants[0].isHost, true);

console.log("  ✓ PASS: Disconnect, reconnect, and host transfer execute without corrupting airspace");

console.log("\nPHASE 5 MULTIPLAYER COORDINATOR TEST SUITE PASSED (7/7)!\n");
