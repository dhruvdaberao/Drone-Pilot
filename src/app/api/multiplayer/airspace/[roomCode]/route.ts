import { NextRequest, NextResponse } from "next/server";
import {
  RemotePlayerState,
  sanitizeRemotePlayerState,
} from "@/lib/multiplayer/multiplayer-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STALE_PLAYER_MS = 4500;
const roomAirspaces = new Map<string, Map<string, RemotePlayerState>>();

function getRoomMap(roomCode: string): Map<string, RemotePlayerState> {
  const key = (roomCode || "GLOBAL").trim().toUpperCase();
  let map = roomAirspaces.get(key);
  if (!map) {
    map = new Map();
    roomAirspaces.set(key, map);
  }
  const now = Date.now();
  for (const [pid, state] of map.entries()) {
    if (now - state.lastUpdate > STALE_PLAYER_MS) {
      map.delete(pid);
    }
  }
  return map;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ roomCode: string }> }
) {
  const { roomCode } = await context.params;
  const map = getRoomMap(roomCode);
  return NextResponse.json(
    { players: Array.from(map.values()) },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ roomCode: string }> }
) {
  const { roomCode } = await context.params;
  const map = getRoomMap(roomCode);

  const body = await req.json().catch(() => null);
  const sanitized = sanitizeRemotePlayerState(body);
  if (sanitized) {
    sanitized.lastUpdate = Date.now();
    // Deduplicate same authenticated account across multiple devices/tabs
    if (sanitized.ownerUid) {
      for (const [existingId, existingState] of map.entries()) {
        if (existingId !== sanitized.playerId && existingState.ownerUid === sanitized.ownerUid) {
          map.delete(existingId);
        }
      }
    }
    map.set(sanitized.playerId, sanitized);
  }

  return NextResponse.json(
    { players: Array.from(map.values()) },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ roomCode: string }> }
) {
  const { roomCode } = await context.params;
  const map = getRoomMap(roomCode);
  const { searchParams } = new URL(req.url);
  const playerId = searchParams.get("playerId");
  if (playerId) {
    map.delete(playerId);
  }
  return NextResponse.json({ success: true });
}
