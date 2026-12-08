// ==========================================================
// DRONE PILOT — MULTIPLAYER SESSION COORDINATOR (PHASE 5)
// Persistent public & password-protected private rooms:
// Room creation by name/code, per-pilot location & drone selection,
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
  selectedRegion?: string;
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
  isPrivate?: boolean;
  password?: string;
  hasPassword?: boolean;
  isPersistent?: boolean;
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
  { id: "river", name: "Kaveri River Gorge", category: "Canyon" },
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

function findRoomKey(
  sessions: Record<string, MultiplayerLobbySession>,
  codeOrName: string
): string | null {
  const raw = (codeOrName || "").trim();
  if (!raw) return null;

  const upper = raw.toUpperCase();
  if (sessions[upper]) return upper;

  const lower = raw.toLowerCase();
  for (const [key, sess] of Object.entries(sessions)) {
    if (sess.sessionName?.trim().toLowerCase() === lower) {
      return key;
    }
  }
  return null;
}

export function listAllLobbySessions(): MultiplayerLobbySession[] {
  const all = getActiveSessions();
  return Object.values(all).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function upsertLocalCachedSession(session: MultiplayerLobbySession): void {
  const all = getActiveSessions();
  all[session.roomCode] = session;
  saveActiveSessions(all);
}

/**
 * Creates a new persistent multiplayer room (Public or Password-Protected Private).
 */
export function createLobbySession(
  hostUserId: string,
  hostCallsign: string,
  droneModelId = "aero-trainer-x4",
  selectedMap = "coast",
  sessionName?: string,
  options?: { isPrivate?: boolean; password?: string }
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  if (!hostUserId) {
    return { success: false, error: "Authenticated pilot ID required." };
  }

  const isPrivate = Boolean(options?.isPrivate);
  const password = (options?.password || "").trim();
  if (isPrivate && !password) {
    return { success: false, error: "Please provide a password for your private room." };
  }

  const droneDef = getDroneById(droneModelId) || DRONES[0];
  const roomCode = generateRoomCode();
  const sessionId =
    "sess_" + Math.random().toString(36).substring(2, 9) + "_" + Date.now().toString(36);

  const cleanName = (sessionName || "").trim() || `Airspace Room ${roomCode}`;
  const all = getActiveSessions();

  // Prevent duplicate room names when creating by name
  const duplicate = Object.values(all).find(
    (s) => s.sessionName?.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (duplicate) {
    return {
      success: false,
      error: `A room named "${cleanName}" already exists. Choose another name or join it directly.`,
    };
  }

  const hostMember: SessionMember = {
    userId: hostUserId,
    callsign: hostCallsign || "COMMANDER-" + Math.floor(10 + Math.random() * 90),
    droneModelId: droneDef.id,
    droneCategory: droneDef.platformId as DroneCategory,
    selectedRegion: selectedMap,
    isReady: true,
    isHost: true,
    connectionStatus: "CONNECTED",
    lastPing: Date.now(),
  };

  const newSession: MultiplayerLobbySession = {
    roomCode,
    sessionId,
    hostUserId,
    sessionName: cleanName,
    selectedMap,
    isPrivate,
    ...(isPrivate ? { password, hasPassword: true } : { hasPassword: false }),
    isPersistent: true,
    status: "LOBBY",
    createdAt: Date.now(),
    maxParticipants: 8,
    participants: [hostMember],
    telemetryFeed: {},
  };

  all[roomCode] = newSession;
  saveActiveSessions(all);

  return { success: true, session: newSession };
}

/**
 * Retrieves a session by room code or room name.
 */
export function getSessionByCode(roomCodeOrName: string): MultiplayerLobbySession | null {
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCodeOrName);
  return key ? all[key] : null;
}

/**
 * Joins an existing persistent multiplayer room using Room Code or Room Name (plus password if private).
 */
export function joinLobbySession(
  roomCodeOrName: string,
  userId: string,
  callsign: string,
  droneModelId = "aero-trainer-x4",
  password?: string,
  selectedRegion?: string
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCodeOrName);

  if (!key) {
    return {
      success: false,
      error: `Flight session room code '${roomCodeOrName.trim().toUpperCase()}' was not found.`,
    };
  }

  const session = all[key];
  const existingIdx = session.participants.findIndex((p) => p.userId === userId);

  // Enforce private room password for new entrants
  if (session.isPrivate && existingIdx === -1) {
    if ((password || "").trim() !== (session.password || "").trim()) {
      return { success: false, error: "Incorrect password for this private room." };
    }
  }

  if (existingIdx !== -1) {
    session.participants[existingIdx].connectionStatus = "CONNECTED";
    session.participants[existingIdx].lastPing = Date.now();
    if (selectedRegion) {
      session.participants[existingIdx].selectedRegion = selectedRegion;
    }
    saveActiveSessions(all);
    return { success: true, session };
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
    selectedRegion: selectedRegion || session.selectedMap,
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
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return { success: false, error: "Session not found." };
  const session = all[key];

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
 * Updates a participant's personal starting dropzone/location inside the room.
 */
export function selectSessionMemberRegion(
  roomCode: string,
  userId: string,
  regionId: string
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return { success: false, error: "Session not found." };
  const session = all[key];

  const member = session.participants.find((p) => p.userId === userId);
  if (!member) return { success: false, error: "Participant not found." };

  const mapDef = MULTIPLAYER_MAPS.find((m) => m.id === regionId);
  if (!mapDef) return { success: false, error: "Invalid region identifier." };

  member.selectedRegion = regionId;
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
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return { success: false, error: "Session not found." };
  const session = all[key];

  const member = session.participants.find((p) => p.userId === userId);
  if (!member) return { success: false, error: "Participant not found." };

  member.isReady = isReady !== undefined ? isReady : !member.isReady;
  member.lastPing = Date.now();
  saveActiveSessions(all);

  return { success: true, session };
}

/**
 * Selects a default simulation map for the session (Host-only permission).
 */
export function selectSessionMap(
  roomCode: string,
  hostUserId: string,
  mapId: string
): { success: boolean; session?: MultiplayerLobbySession; error?: string } {
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return { success: false, error: "Session not found." };
  const session = all[key];

  if (session.hostUserId !== hostUserId) {
    return {
      success: false,
      error: "Permission denied: Only the room host can select the flight map.",
    };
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
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return { success: false, error: "Session not found." };
  const session = all[key];

  if (session.hostUserId !== hostUserId) {
    return { success: false, error: "Only the session host can launch the flight session." };
  }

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
 * Leaves a session. Rooms remain permanently registered even when empty.
 * If the host leaves while other pilots remain, host transfers to next pilot.
 */
export function leaveLobbySession(
  roomCode: string,
  userId: string
): { success: boolean; remainingCount: number; session?: MultiplayerLobbySession } {
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return { success: true, remainingCount: 0 };
  const session = all[key];

  session.participants = session.participants.filter((p) => p.userId !== userId);
  delete session.telemetryFeed[userId];

  if (session.participants.length === 0) {
    session.status = "LOBBY";
    saveActiveSessions(all);
    return { success: true, remainingCount: 0, session };
  }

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
export function handleParticipantDisconnect(roomCode: string, userId: string): void {
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return;
  const session = all[key];

  const member = session.participants.find((p) => p.userId === userId);
  if (member) {
    member.connectionStatus = "DISCONNECTED";
  }
  delete session.telemetryFeed[userId];
  saveActiveSessions(all);
}

/**
 * Processes incoming participant telemetry packet with strict ownership enforcement.
 */
export function processParticipantTelemetry(
  roomCode: string,
  userId: string,
  rawState: any
): { success: boolean; sanitized?: RemotePlayerState; error?: string } {
  const all = getActiveSessions();
  const key = findRoomKey(all, roomCode);
  if (!key) return { success: false, error: "Session not found." };
  const session = all[key];

  const member = session.participants.find((p) => p.userId === userId);
  if (!member) {
    return { success: false, error: "Unauthorized: Sender is not a participant in this room." };
  }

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

// ==========================================================
// SERVER-SYNCED PERSISTENT ROOM API HELPERS (Cross-Device)
// ==========================================================

export async function fetchServerRooms(): Promise<MultiplayerLobbySession[]> {
  if (typeof window === "undefined") return listAllLobbySessions();
  try {
    const res = await fetch("/api/multiplayer/rooms", { cache: "no-store" });
    if (!res.ok) return listAllLobbySessions();
    const data = await res.json();
    const rooms: MultiplayerLobbySession[] = Array.isArray(data?.rooms) ? data.rooms : [];
    const all = getActiveSessions();
    for (const r of rooms) {
      all[r.roomCode] = { ...all[r.roomCode], ...r };
    }
    saveActiveSessions(all);
    return rooms;
  } catch {
    return listAllLobbySessions();
  }
}

export async function dispatchRoomActionToServer(
  action: "create" | "join" | "leave" | "update_member" | "update_map" | "start",
  payload: Record<string, any>
): Promise<{ success: boolean; session?: MultiplayerLobbySession; error?: string }> {
  try {
    const res = await fetch("/api/multiplayer/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return { success: false, error: data?.error || "Room request failed." };
    }
    if (data.session) {
      upsertLocalCachedSession(data.session);
    }
    return { success: true, session: data.session };
  } catch {
    return { success: false, error: "Network error communicating with room server." };
  }
}
