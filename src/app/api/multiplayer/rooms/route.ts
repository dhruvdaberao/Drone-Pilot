import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { DRONES, getDroneById } from "@/lib/drones";
import { DroneCategory } from "@/types/drone-digital-twin";
import {
  MultiplayerLobbySession,
  MULTIPLAYER_MAPS,
  SessionMember,
} from "@/lib/multiplayer/session-coordinator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DATA_DIR = path.join(process.cwd(), "data");
const ROOMS_FILE = path.join(DATA_DIR, "multiplayer-rooms.json");

// In-memory store stays synchronized with disk so serverless/read-only environments also work seamlessly
let memoryRooms: Record<string, MultiplayerLobbySession> | null = null;

function loadRooms(): Record<string, MultiplayerLobbySession> {
  if (memoryRooms) return memoryRooms;
  try {
    if (fs.existsSync(ROOMS_FILE)) {
      const raw = fs.readFileSync(ROOMS_FILE, "utf8");
      memoryRooms = raw ? JSON.parse(raw) : {};
      return memoryRooms!;
    }
  } catch (err) {
    console.warn("[MultiplayerRooms API] Disk read fallback:", err);
  }
  memoryRooms = {};
  return memoryRooms;
}

function saveRooms(rooms: Record<string, MultiplayerLobbySession>): void {
  memoryRooms = rooms;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(rooms, null, 2), "utf8");
  } catch (err) {
    console.warn("[MultiplayerRooms API] Disk write skipped (memory active):", err);
  }
}

function sanitizePublicSession(session: MultiplayerLobbySession): MultiplayerLobbySession {
  const { password: _omitted, ...rest } = session;
  return {
    ...rest,
    hasPassword: Boolean(session.isPrivate && _omitted),
  };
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
  rooms: Record<string, MultiplayerLobbySession>,
  codeOrName: string
): string | null {
  const raw = (codeOrName || "").trim();
  if (!raw) return null;
  const upper = raw.toUpperCase();
  if (rooms[upper]) return upper;

  const lower = raw.toLowerCase();
  for (const [key, sess] of Object.entries(rooms)) {
    if (sess.sessionName?.trim().toLowerCase() === lower) {
      return key;
    }
  }
  return null;
}

export async function GET() {
  const rooms = loadRooms();
  const list = Object.values(rooms)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .map(sanitizePublicSession);

  return NextResponse.json(
    { rooms: list },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action;
    const rooms = loadRooms();

    if (action === "create") {
      const hostUserId = String(body.hostUserId || "").trim();
      const hostCallsign = String(body.hostCallsign || "Pilot").trim();
      const droneModelId = String(body.droneModelId || "aero-trainer-x4");
      const selectedMap = String(body.selectedMap || "coast");
      const sessionName = String(body.sessionName || "").trim();
      const isPrivate = Boolean(body.isPrivate);
      const password = String(body.password || "").trim();

      if (!hostUserId) {
        return NextResponse.json(
          { success: false, error: "Authenticated pilot ID required." },
          { status: 400 }
        );
      }

      if (isPrivate && !password) {
        return NextResponse.json(
          { success: false, error: "Please enter a password for a private room." },
          { status: 400 }
        );
      }

      let roomCode = generateRoomCode();
      while (rooms[roomCode]) {
        roomCode = generateRoomCode();
      }

      const cleanName = sessionName || `Airspace Room ${roomCode}`;
      const dup = Object.values(rooms).find(
        (r) => r.sessionName?.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (dup) {
        return NextResponse.json(
          {
            success: false,
            error: `A room named "${cleanName}" already exists. Choose another name or join it directly.`,
          },
          { status: 409 }
        );
      }

      const droneDef = getDroneById(droneModelId) || DRONES[0];
      const hostMember: SessionMember = {
        userId: hostUserId,
        callsign: hostCallsign,
        droneModelId: droneDef.id,
        droneCategory: droneDef.platformId as DroneCategory,
        selectedRegion: selectedMap,
        isReady: true,
        isHost: true,
        connectionStatus: "CONNECTED",
        lastPing: Date.now(),
      };

      const session: MultiplayerLobbySession = {
        roomCode,
        sessionId:
          "sess_" + Math.random().toString(36).substring(2, 9) + "_" + Date.now().toString(36),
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

      rooms[roomCode] = session;
      saveRooms(rooms);

      return NextResponse.json({
        success: true,
        session: sanitizePublicSession(session),
      });
    }

    if (action === "join") {
      const codeOrName = String(body.roomCodeOrName || body.roomCode || "").trim();
      const userId = String(body.userId || "").trim();
      const callsign = String(body.callsign || "Pilot").trim();
      const droneModelId = String(body.droneModelId || "aero-trainer-x4");
      const password = String(body.password || "").trim();
      const selectedRegion = body.selectedRegion ? String(body.selectedRegion) : undefined;

      const key = findRoomKey(rooms, codeOrName);
      if (!key) {
        return NextResponse.json(
          {
            success: false,
            error: `Flight room '${codeOrName}' was not found.`,
          },
          { status: 404 }
        );
      }

      const session = rooms[key];
      const existingIdx = session.participants.findIndex((p) => p.userId === userId);

      if (session.isPrivate && existingIdx === -1) {
        if (password !== (session.password || "").trim()) {
          return NextResponse.json(
            { success: false, error: "Incorrect password for this private room." },
            { status: 403 }
          );
        }
      }

      const droneDef = getDroneById(droneModelId) || DRONES[0];

      if (existingIdx !== -1) {
        session.participants[existingIdx].connectionStatus = "CONNECTED";
        session.participants[existingIdx].lastPing = Date.now();
        session.participants[existingIdx].callsign = callsign || session.participants[existingIdx].callsign;
        if (selectedRegion) {
          session.participants[existingIdx].selectedRegion = selectedRegion;
        }
        if (body.droneModelId) {
          session.participants[existingIdx].droneModelId = droneDef.id;
          session.participants[existingIdx].droneCategory = droneDef.platformId as DroneCategory;
        }
        saveRooms(rooms);
        return NextResponse.json({ success: true, session: sanitizePublicSession(session) });
      }

      if (session.participants.length >= session.maxParticipants) {
        return NextResponse.json(
          { success: false, error: "Room is full (maximum capacity reached)." },
          { status: 409 }
        );
      }

      const member: SessionMember = {
        userId,
        callsign,
        droneModelId: droneDef.id,
        droneCategory: droneDef.platformId as DroneCategory,
        selectedRegion: selectedRegion || session.selectedMap,
        isReady: true,
        isHost: session.participants.length === 0,
        connectionStatus: "CONNECTED",
        lastPing: Date.now(),
      };

      if (session.participants.length === 0) {
        session.hostUserId = userId;
      }

      session.participants.push(member);
      saveRooms(rooms);

      return NextResponse.json({ success: true, session: sanitizePublicSession(session) });
    }

    if (action === "update_member") {
      const key = findRoomKey(rooms, String(body.roomCode || ""));
      if (!key) {
        return NextResponse.json({ success: false, error: "Room not found." }, { status: 404 });
      }
      const session = rooms[key];
      const userId = String(body.userId || "");
      const member = session.participants.find((p) => p.userId === userId);
      if (!member) {
        return NextResponse.json({ success: false, error: "Participant not found." }, { status: 404 });
      }

      if (body.droneModelId) {
        const droneDef = getDroneById(String(body.droneModelId));
        if (droneDef) {
          member.droneModelId = droneDef.id;
          member.droneCategory = droneDef.platformId as DroneCategory;
        }
      }
      if (body.selectedRegion) {
        const validMap = MULTIPLAYER_MAPS.find((m) => m.id === body.selectedRegion);
        if (validMap) member.selectedRegion = validMap.id;
      }
      if (typeof body.isReady === "boolean") {
        member.isReady = body.isReady;
      }
      member.lastPing = Date.now();
      saveRooms(rooms);

      return NextResponse.json({ success: true, session: sanitizePublicSession(session) });
    }

    if (action === "update_map") {
      const key = findRoomKey(rooms, String(body.roomCode || ""));
      if (!key) {
        return NextResponse.json({ success: false, error: "Room not found." }, { status: 404 });
      }
      const session = rooms[key];
      if (session.hostUserId !== body.userId) {
        return NextResponse.json(
          { success: false, error: "Only the room host can change the default room sector." },
          { status: 403 }
        );
      }
      const validMap = MULTIPLAYER_MAPS.find((m) => m.id === body.mapId);
      if (!validMap) {
        return NextResponse.json({ success: false, error: "Invalid sector." }, { status: 400 });
      }
      session.selectedMap = validMap.id;
      saveRooms(rooms);
      return NextResponse.json({ success: true, session: sanitizePublicSession(session) });
    }

    if (action === "start") {
      const key = findRoomKey(rooms, String(body.roomCode || ""));
      if (!key) {
        return NextResponse.json({ success: false, error: "Room not found." }, { status: 404 });
      }
      const session = rooms[key];
      session.status = "AIRBORNE";
      saveRooms(rooms);
      return NextResponse.json({ success: true, session: sanitizePublicSession(session) });
    }

    if (action === "leave") {
      const key = findRoomKey(rooms, String(body.roomCode || ""));
      if (!key) return NextResponse.json({ success: true });
      const session = rooms[key];
      const userId = String(body.userId || "");
      session.participants = session.participants.filter((p) => p.userId !== userId);
      delete session.telemetryFeed[userId];

      if (session.participants.length === 0) {
        session.status = "LOBBY";
      } else if (session.hostUserId === userId) {
        session.hostUserId = session.participants[0].userId;
        session.participants[0].isHost = true;
        session.participants[0].isReady = true;
      }

      saveRooms(rooms);
      return NextResponse.json({ success: true, session: sanitizePublicSession(session) });
    }

    return NextResponse.json({ success: false, error: "Unknown action." }, { status: 400 });
  } catch (err: any) {
    console.error("[MultiplayerRooms API] Error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to process multiplayer room request." },
      { status: 500 }
    );
  }
}
