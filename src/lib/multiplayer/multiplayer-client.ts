// ==========================================================
// DRONE PILOT — REAL-TIME GLOBAL MULTIPLAYER CLIENT
// Supports state synchronization across different computers/devices via:
// 1. Local BroadcastChannel (same browser tabs, ~25Hz)
// 2. Next.js LAN Airspace Relay (/api/multiplayer/airspace/[room], ~4Hz cross-device)
// 3. Firebase Firestore (cloud cross-device when authenticated)
// ==========================================================

import { RemotePlayerState, MultiplayerPacket, ConnectionStatus, sanitizeRemotePlayerState } from "./multiplayer-types";
import { TelemetryState } from "../simulation/types";
import { auth, db, isFirebaseConfigured } from "../firebase/client";
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  type Unsubscribe,
  type CollectionReference,
  type DocumentReference,
} from "firebase/firestore";

export class MultiplayerClient {
  public localPlayerId: string;
  public callsign: string;
  public isConnected = false;
  public regionId = "training";
  public helipadId = "training-alpha";
  public status: ConnectionStatus = "LOCAL";
  public airframeType = "quadcopter";
  public droneName = "AeroTrainer X4";
  public roomCode: string | null = null;

  private channel: BroadcastChannel | null = null;
  private firestoreUnsubscribe: Unsubscribe | null = null;
  private remotePlayers: Map<string, RemotePlayerState> = new Map();
  private onPlayersUpdated?: (players: RemotePlayerState[]) => void;
  private onStatusChanged?: (status: ConnectionStatus) => void;

  private broadcastTimer = 0;
  private broadcastInterval = 0.04; // 25Hz local broadcast
  private cloudSyncTimer = 0;
  private cloudSyncInterval = 0.35; // ~2.8Hz cloud broadcast
  private lanSyncTimer = 0;
  private lanSyncInterval = 0.25; // 4Hz LAN relay sync
  private lanSyncInFlight = false;
  private unloadListener: (() => void) | null = null;
  private localSequence = 0;

  constructor(
    callsign?: string,
    regionId = "training",
    onUpdate?: (players: RemotePlayerState[]) => void,
    onStatus?: (status: ConnectionStatus) => void,
    roomCode?: string
  ) {
    this.localPlayerId = "pilot_" + Math.random().toString(36).substring(2, 8);
    this.callsign = callsign || "EAGLE-" + Math.floor(10 + Math.random() * 90);
    this.regionId = regionId;
    this.onPlayersUpdated = onUpdate;
    this.onStatusChanged = onStatus;

    if (roomCode) {
      this.roomCode = roomCode.toUpperCase();
    } else if (typeof window !== "undefined") {
      const urlRoom = new URLSearchParams(window.location.search).get("room");
      if (urlRoom) {
        this.roomCode = urlRoom.toUpperCase();
      }
    }
  }

  public getAirspaceChannelName(): string {
    return this.roomCode ? `drone_pilot_airspace_${this.roomCode}` : "drone_pilot_airspace";
  }

  public getAirspaceCollectionName(): string {
    return this.roomCode ? `multiplayer_rooms/${this.roomCode}/players` : "active_airspace";
  }

  private getAirspaceCollectionRef(): CollectionReference | null {
    if (!db) return null;
    if (this.roomCode) {
      return collection(db, "multiplayer_rooms", this.roomCode, "players");
    }
    return collection(db, "active_airspace");
  }

  private getAirspaceDocRef(): DocumentReference | null {
    if (!db || !this.localPlayerId) return null;
    if (this.roomCode) {
      return doc(db, "multiplayer_rooms", this.roomCode, "players", this.localPlayerId);
    }
    return doc(db, "active_airspace", this.localPlayerId);
  }

  public setStatus(newStatus: ConnectionStatus): void {
    if (this.status !== newStatus) {
      this.status = newStatus;
      if (this.onStatusChanged) {
        this.onStatusChanged(newStatus);
      }
    }
  }

  public setAirframeType(type: string, droneName?: string): void {
    if (type) {
      this.airframeType = type;
    }
    if (droneName) {
      this.droneName = droneName;
    }
  }

  public connect(
    regionId?: string,
    helipadId?: string,
    onUpdate?: (players: RemotePlayerState[]) => void,
    onStatus?: (status: ConnectionStatus) => void
  ) {
    if (regionId) this.regionId = regionId;
    if (helipadId) this.helipadId = helipadId;
    if (onUpdate) this.onPlayersUpdated = onUpdate;
    if (onStatus) this.onStatusChanged = onStatus;

    // 1. Local BroadcastChannel for instant local inter-tab communication
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        this.channel = new BroadcastChannel(this.getAirspaceChannelName());
        this.channel.onmessage = (event) => {
          this.handlePacket(event.data);
        };
        this.isConnected = true;
        this.setStatus("LOCAL");

        this.sendPacket("JOIN", {
          regionId: this.regionId,
          helipadId: this.helipadId,
        });
      } catch (e) {
        console.warn("Local broadcast channel unavailable:", e);
      }
    }

    // 2. Global Cloud Airspace via Firebase Firestore
    if (db && isFirebaseConfigured()) {
      try {
        const airspaceCol = this.getAirspaceCollectionRef();
        if (airspaceCol) {
          this.firestoreUnsubscribe = onSnapshot(
            airspaceCol,
            (snapshot) => {
              const now = Date.now();
              let changed = false;

              snapshot.docChanges().forEach((change) => {
                const id = change.doc.id;
                if (id === this.localPlayerId) return;

                if (change.type === "removed") {
                  if (this.remotePlayers.delete(id)) {
                    changed = true;
                  }
                } else {
                  const raw = change.doc.data();
                  const sanitized = sanitizeRemotePlayerState(raw);
                  if (
                    sanitized &&
                    (this.roomCode || sanitized.regionId === this.regionId) &&
                    now - sanitized.lastUpdate < 8000
                  ) {
                    const existing = this.remotePlayers.get(id);
                    if (!existing || sanitized.sequenceNumber >= existing.sequenceNumber) {
                      this.remotePlayers.set(id, sanitized);
                      changed = true;
                    }
                  }
                }
              });

              if (changed) {
                this.notifyUpdate();
              }
              this.setStatus("CONNECTED");
            },
            (err) => {
              console.warn("Firestore airspace subscription fallback:", err);
              this.setStatus(this.roomCode ? "CONNECTED" : "LOCAL");
            }
          );
          this.isConnected = true;
          this.setStatus("CONNECTED");
        }
      } catch (err) {
        console.warn("Failed to subscribe to cloud airspace:", err);
      }
    }

    // Ensure LAN relay is enabled for room sessions
    if (this.roomCode) {
      this.isConnected = true;
      this.setStatus("CONNECTED");
    }

    // 3. Auto-cleanup on window unload
    if (typeof window !== "undefined") {
      this.unloadListener = () => {
        this.disconnect();
      };
      window.addEventListener("beforeunload", this.unloadListener);
    }
  }

  public sendTelemetry(telemetry: TelemetryState, dt = 0.016, droneQuantity = 1) {
    this.updateLocalState(telemetry, this.airframeType, this.regionId, this.helipadId, dt, droneQuantity);
  }

  public disconnect() {
    if (this.channel) {
      this.sendPacket("LEAVE", {});
      this.channel.close();
      this.channel = null;
    }

    if (typeof window !== "undefined" && this.roomCode && this.localPlayerId) {
      try {
        fetch(
          `/api/multiplayer/airspace/${encodeURIComponent(this.roomCode)}?playerId=${encodeURIComponent(
            this.localPlayerId
          )}`,
          { method: "DELETE", keepalive: true }
        ).catch(() => {});
      } catch {}
    }

    if (db && isFirebaseConfigured() && this.localPlayerId) {
      try {
        const docRef = this.getAirspaceDocRef();
        if (docRef) deleteDoc(docRef).catch(() => {});
      } catch {}
    }

    if (this.firestoreUnsubscribe) {
      this.firestoreUnsubscribe();
      this.firestoreUnsubscribe = null;
    }

    if (this.unloadListener && typeof window !== "undefined") {
      window.removeEventListener("beforeunload", this.unloadListener);
      this.unloadListener = null;
    }

    this.isConnected = false;
    this.setStatus("OFFLINE");
    this.remotePlayers.clear();
    this.notifyUpdate();
  }

  private async syncWithLanRelay(state: RemotePlayerState): Promise<void> {
    if (typeof window === "undefined" || !this.roomCode || this.lanSyncInFlight) return;
    this.lanSyncInFlight = true;
    try {
      const res = await fetch(`/api/multiplayer/airspace/${encodeURIComponent(this.roomCode)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state),
      });
      if (!res.ok) return;
      const data = await res.json();
      const players: any[] = Array.isArray(data?.players) ? data.players : [];
      let changed = false;
      const activeIds = new Set<string>();

      for (const raw of players) {
        const sanitized = sanitizeRemotePlayerState(raw);
        if (!sanitized || sanitized.playerId === this.localPlayerId) continue;
        activeIds.add(sanitized.playerId);
        const existing = this.remotePlayers.get(sanitized.playerId);
        if (!existing || sanitized.lastUpdate >= existing.lastUpdate) {
          this.remotePlayers.set(sanitized.playerId, sanitized);
          changed = true;
        }
      }

      // Immediately remove pilots who left or went offline
      for (const id of Array.from(this.remotePlayers.keys())) {
        if (!activeIds.has(id)) {
          this.remotePlayers.delete(id);
          changed = true;
        }
      }

      if (changed) {
        this.notifyUpdate();
      }
      this.setStatus("CONNECTED");
    } catch {
      // Ignore transient network errors
    } finally {
      this.lanSyncInFlight = false;
    }
  }

  public updateLocalState(
    telemetry: TelemetryState,
    droneId: string,
    regionId: string,
    helipadId: string,
    dt: number,
    droneQuantity = 1
  ) {
    if (!this.isConnected) return;

    this.localSequence++;

    const ownerUid = auth?.currentUser?.uid;
    const state: RemotePlayerState = {
      playerId: this.localPlayerId,
      ...(ownerUid ? { ownerUid } : {}),
      callsign: this.callsign,
      droneId,
      droneName: this.droneName,
      droneQuantity,
      droneType: this.airframeType,
      airframeType: this.airframeType,
      regionId,
      helipadId,
      position: { ...telemetry.position },
      rotation: { ...telemetry.rotation },
      velocity: { ...telemetry.velocity },
      rotorRpmPercent: telemetry.rotorRpmPercent,
      flightMode: telemetry.flightMode,
      isCrashed: Boolean(telemetry.isCrashed),
      lastUpdate: Date.now(),
      sequenceNumber: this.localSequence,
    };

    // 1. Fast local broadcast (25Hz)
    this.broadcastTimer += dt;
    if (this.broadcastTimer >= this.broadcastInterval) {
      this.broadcastTimer = 0;
      this.sendPacket("STATE", state);
    }

    // 2. LAN Room Relay (~4Hz for guaranteed cross-PC sync on local Wi-Fi)
    if (this.roomCode) {
      this.lanSyncTimer += dt;
      if (this.lanSyncTimer >= this.lanSyncInterval) {
        this.lanSyncTimer = 0;
        this.syncWithLanRelay(state);
      }
    }

    // 3. Cloud Firestore broadcast (~2.8Hz)
    this.cloudSyncTimer += dt;
    if (this.cloudSyncTimer >= this.cloudSyncInterval) {
      this.cloudSyncTimer = 0;
      if (db && isFirebaseConfigured()) {
        try {
          const docRef = this.getAirspaceDocRef();
          if (docRef) setDoc(docRef, state, { merge: true }).catch(() => {});
        } catch {}
      }
    }

    // 4. Prune stale remote drones (> 4.5s)
    const now = Date.now();
    let changed = false;
    for (const [id, player] of this.remotePlayers.entries()) {
      if (now - player.lastUpdate > 4500) {
        this.remotePlayers.delete(id);
        changed = true;
      }
    }
    if (changed) this.notifyUpdate();
  }

  private sendPacket(type: MultiplayerPacket["type"], data: any) {
    if (!this.channel) return;
    const packet: MultiplayerPacket = {
      type,
      playerId: this.localPlayerId,
      callsign: this.callsign,
      data,
      timestamp: Date.now(),
      sequenceNumber: this.localSequence,
    };
    try {
      this.channel.postMessage(packet);
    } catch {}
  }

  private handlePacket(packet: MultiplayerPacket) {
    if (!packet || packet.playerId === this.localPlayerId) return;

    if (packet.type === "STATE") {
      const sanitized = sanitizeRemotePlayerState(packet.data);
      if (sanitized && (this.roomCode || sanitized.regionId === this.regionId)) {
        const existing = this.remotePlayers.get(packet.playerId);
        if (!existing || sanitized.sequenceNumber >= existing.sequenceNumber) {
          this.remotePlayers.set(packet.playerId, sanitized);
          this.notifyUpdate();
        }
      }
    } else if (packet.type === "LEAVE") {
      this.remotePlayers.delete(packet.playerId);
      this.notifyUpdate();
    } else if (packet.type === "JOIN") {
      this.broadcastTimer = 999;
    }
  }

  private notifyUpdate() {
    if (this.onPlayersUpdated) {
      this.onPlayersUpdated(Array.from(this.remotePlayers.values()));
    }
  }

  public getActiveRemotePlayers(): RemotePlayerState[] {
    return Array.from(this.remotePlayers.values());
  }

  public allocateSpawnOffset(padX: number, padZ: number): { x: number; z: number } {
    let offsetX = padX;
    let offsetZ = padZ;

    for (const remote of this.remotePlayers.values()) {
      const dist = Math.hypot(remote.position.x - padX, remote.position.z - padZ);
      if (dist < 6.0) {
        offsetX += 8.0;
        offsetZ += 2.0;
      }
    }

    return { x: offsetX, z: offsetZ };
  }
}
