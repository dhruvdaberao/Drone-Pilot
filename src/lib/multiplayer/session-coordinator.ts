// ==========================================================
// DRONE PILOT — MULTIPLAYER SESSION COORDINATOR (PHASE 5)
// PUBG-inspired server-authoritative / room-coordinated sessions:
// Room creation, 6-char codes, drone & map selection,
// readiness tracking, isolated aircraft state, and anti-cross-control.
// ==========================================================

import { DRONES, getDroneById } from "@/lib/drones";
import { DroneCategory } from "@/types/drone-digital-twin";
import {
  RemotePlayerState,
  sanitizeRemotePlayerState,
} from "./multiplayer-types";

export type SessionStateStatus =
  | "LOBBY"
  | "BRIEFING"
  | "AIRBORNE"
  | "COMPLETED"
  | "CANCELLED";

export interface SessionMember {
  userId: string;
  callsign: string;
  droneModelId: string;
  droneCategory: DroneCategory;
  isReady: boolean;
  isHost: boolean;
  connectionStatus: "CONNECTED" | "DISCONNECTED";
  lastPing: number;
}

export interface MultiplayerLobbySession {
  roomCode: string;
  sessionId: string;
  hostUserId: string;
  sessionName: string;
  selectedMap: string;
  status: SessionStateStatus;
  createdAt: number;
  maxParticipants: number;
  participants: SessionMember[];
  telemetryFeed: Record<string, RemotePlayerState>;
}

export const MULTIPLAYER_MAPS = [
  { id: "training", name: "Yelahanka Flight Academy", category: "Academy / Flat" },
  { id: "coast", name: "Konkan Coastal Bluffs", category: "Maritime" },
  { id: "city", name: "Cyberabad Tech Metropolis", category: "Urban" },
  { id: "industrial", name: "Nhava Sheva Cargo Port (JNPT)", category: "Industrial" },
  { id: "mountain", name: "Sahyadri Western Ghats Range", category: "Highlands" },
  { id: "forest", name: "Dandeli Reserve Forest", category: "Nature" },
];

function getStorage(): Storage | null {
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  if (typeof globalThis !== "undefined" && (globalThis as any).localStorage) {
    return (globalThis as any).localStorage;
  }
  return null;
}

const STORAGE_PREFIX = "drone_pilot:multiplayer:sessions";

function getActiveSessions(): Record<string, MultiplayerLobbySession> {
  const storage = getStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_PREFIX);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveActiveSessions(sessions: Record<string, MultiplayerLobbySession>): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_PREFIX, JSON.stringify(sessions));
  } catch (err) {
    console.warn("[SessionCoordinator] Storage write failed:", err);
  }
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Creates a new multiplayer session lobby.
 */
export function createLobbySession(
  hostUserId: string,
  hostCallsign: string,
  droneModelId = "aero-trainer-x4",
  selectedMap = "coast",
  sessionName?: string
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  if (!hostUserId) {
    return { success: false, error: "Authenticated pilot ID required." };
  }

  const droneDef = getDroneById(droneModelId) || DRONES[0];
  const roomCode = generateRoomCode();
  const sessionId = "sess_" + Math.random().toString(36).substring(2, 9) + "_" + Date.now().toString(36);

  const hostMember: SessionMember = {
    userId: hostUserId,
    callsign: hostCallsign || "COMMANDER-" + Math.floor(10 + Math.random() * 90),
    droneModelId: droneDef.id,
    droneCategory: droneDef.platformId as DroneCategory,
    isReady: true,
    isHost: true,
    connectionStatus: "CONNECTED",
    lastPing: Date.now(),
  };

  const newSession: MultiplayerLobbySession = {
    roomCode,
    sessionId,
    hostUserId,
    sessionName: sessionName || `Airspace Room ${roomCode}`,
    selectedMap,
    status: "LOBBY",
    createdAt: Date.now(),
    maxParticipants: 8,
    participants: [hostMember],
    telemetryFeed: {},
  };

  const all = getActiveSessions();
  all[roomCode] = newSession;
  saveActiveSessions(all);

  return { success: true, session: newSession };
}

/**
 * Retrieves a session by room code.
 */
export function getSessionByCode(roomCode: string): MultiplayerLobbySession | null {
  const all = getActiveSessions();
  const cleanCode = roomCode.trim().toUpperCase();
  return all[cleanCode] || null;
}

/**
 * Joins an existing multiplayer lobby using a room code.
 */
export function joinLobbySession(
  roomCode: string,
  userId: string,
  callsign: string,
  droneModelId = "aero-trainer-x4"
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];

  if (!session) {
    return { success: false, error: `Flight session room code '${cleanCode}' was not found.` };
  }

  // 1. If user is an existing registered member of this room, handle reconnection immediately
  const existingIdx = session.participants.findIndex((p) => p.userId === userId);
  if (existingIdx !== -1) {
    session.participants[existingIdx].connectionStatus = "CONNECTED";
    session.participants[existingIdx].lastPing = Date.now();
    saveActiveSessions(all);
    return { success: true, session };
  }

  // 2. New pilot entry checks
  if (session.status !== "LOBBY" && session.status !== "BRIEFING") {
    return { success: false, error: "Cannot join: Flight session is already airborne or completed." };
  }

  if (session.participants.length >= session.maxParticipants) {
    return { success: false, error: "Flight session airspace is full (maximum capacity reached)." };
  }

  const droneDef = getDroneById(droneModelId) || DRONES[0];

  const newMember: SessionMember = {
    userId,
    callsign: callsign || "PILOT-" + Math.floor(10 + Math.random() * 90),
    droneModelId: droneDef.id,
    droneCategory: droneDef.platformId as DroneCategory,
    isReady: false,
    isHost: false,
    connectionStatus: "CONNECTED",
    lastPing: Date.now(),
  };

  session.participants.push(newMember);
  saveActiveSessions(all);

  return { success: true, session };
}

/**
 * Updates a participant's selected drone model.
 */
export function selectSessionDrone(
  roomCode: string,
  userId: string,
  droneModelId: string
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];
  if (!session) return { success: false, error: "Session not found." };

  const member = session.participants.find((p) => p.userId === userId);
  if (!member) return { success: false, error: "Pilot is not a participant in this session." };

  const droneDef = getDroneById(droneModelId);
  if (!droneDef) return { success: false, error: `Invalid drone model '${droneModelId}'.` };

  member.droneModelId = droneDef.id;
  member.droneCategory = droneDef.platformId as DroneCategory;
  member.lastPing = Date.now();
  saveActiveSessions(all);

  return { success: true, session };
}

/**
 * Toggles a participant's ready state.
 */
export function toggleMemberReady(
  roomCode: string,
  userId: string,
  isReady?: boolean
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];
  if (!session) return { success: false, error: "Session not found." };

  const member = session.participants.find((p) => p.userId === userId);
  if (!member) return { success: false, error: "Participant not found." };

  member.isReady = isReady !== undefined ? isReady : !member.isReady;
  member.lastPing = Date.now();
  saveActiveSessions(all);

  return { success: true, session };
}

/**
 * Selects a simulation map for the session (Host-only permission).
 */
export function selectSessionMap(
  roomCode: string,
  hostUserId: string,
  mapId: string
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];
  if (!session) return { success: false, error: "Session not found." };

  if (session.hostUserId !== hostUserId) {
    return { success: false, error: "Permission denied: Only the room host can select the flight map." };
  }

  const mapDef = MULTIPLAYER_MAPS.find((m) => m.id === mapId);
  if (!mapDef) return { success: false, error: "Invalid map identifier." };

  session.selectedMap = mapId;
  saveActiveSessions(all);

  return { success: true, session };
}

/**
 * Launches the flight session into active simulation (Host-only).
 */
export function startLobbySession(
  roomCode: string,
  hostUserId: string
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];
  if (!session) return { success: false, error: "Session not found." };

  if (session.hostUserId !== hostUserId) {
    return { success: false, error: "Only the session host can launch the flight session." };
  }

  // Verify all non-host pilots are ready
  const unready = session.participants.filter((p) => !p.isReady);
  if (unready.length > 0) {
    return {
      success: false,
      error: `Cannot launch: Waiting for ${unready.map((u) => u.callsign).join(", ")} to ready up.`,
    };
  }

  session.status = "AIRBORNE";
  saveActiveSessions(all);

  return { success: true, session };
}

/**
 * Leaves a session. If the host leaves, transfers host authority or closes empty room.
 */
export function leaveLobbySession(
  roomCode: string,
  userId: string
): { success: boolean; remainingCount: number; session?: MultiplayerLobbySession } {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];
  if (!session) return { success: true, remainingCount: 0 };

  session.participants = session.participants.filter((p) => p.userId !== userId);
  delete session.telemetryFeed[userId];

  if (session.participants.length === 0) {
    delete all[cleanCode];
    saveActiveSessions(all);
    return { success: true, remainingCount: 0 };
  }

  // If host left, assign host to first remaining participant
  if (session.hostUserId === userId) {
    session.hostUserId = session.participants[0].userId;
    session.participants[0].isHost = true;
    session.participants[0].isReady = true;
  }

  saveActiveSessions(all);
  return { success: true, remainingCount: session.participants.length, session };
}

/**
 * Disconnects a user gracefully from active telemetry without corrupting the remaining session.
 */
export function handleParticipantDisconnect(
  roomCode: string,
  userId: string
): void {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];
  if (!session) return;

  const member = session.participants.find((p) => p.userId === userId);
  if (member) {
    member.connectionStatus = "DISCONNECTED";
  }
  delete session.telemetryFeed[userId];
  saveActiveSessions(all);
}

/**
 * Processes incoming participant telemetry packet with strict ownership enforcement:
 * Player A cannot update or control Player B's aircraft.
 */
export function processParticipantTelemetry(
  roomCode: string,
  userId: string,
  rawState: any
): { success: boolean; sanitized?: RemotePlayerState; error?: string } {
  const cleanCode = roomCode.trim().toUpperCase();
  const all = getActiveSessions();
  const session = all[cleanCode];
  if (!session) return { success: false, error: "Session not found." };

  // Validate room membership
  const member = session.participants.find((p) => p.userId === userId);
  if (!member) {
    return { success: false, error: "Unauthorized: Sender is not a participant in this room." };
  }

  // Validate ownership: rawState.playerId must match calling userId
  if (rawState?.playerId && rawState.playerId !== userId) {
    return {
      success: false,
      error: `Security violation: Pilot '${userId}' attempted to control aircraft owned by '${rawState.playerId}'.`,
    };
  }

  const sanitized = sanitizeRemotePlayerState({
    ...rawState,
    playerId: userId,
    callsign: member.callsign,
    droneType: member.droneCategory,
  });

  if (!sanitized) {
    return { success: false, error: "Invalid telemetry packet coordinates." };
  }

  session.telemetryFeed[userId] = sanitized;
  member.lastPing = Date.now();
  member.connectionStatus = "CONNECTED";
  saveActiveSessions(all);

  return { success: true, sanitized };
}
