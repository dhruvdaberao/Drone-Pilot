"use client";

import React, { useState } from "react";
import {
  MultiplayerLobbySession,
  MULTIPLAYER_MAPS,
  toggleMemberReady,
  selectSessionMap,
  startLobbySession,
  leaveLobbySession,
  selectSessionDrone,
  selectSessionMemberRegion,
  dispatchRoomActionToServer,
} from "@/lib/multiplayer/session-coordinator";
import { getDroneById } from "@/lib/drones";
import { DroneSelectionView } from "./drone-selection-view";
import { Button } from "@/components/ui/button";
import {
  Users,
  Copy,
  Check,
  Play,
  LogOut,
  MapPin,
  Lock,
  Globe,
  Share2,
  AlertCircle,
  Settings2,
} from "lucide-react";

export async function shareRoomInvite(
  roomCode: string,
  roomName: string,
  isPrivate?: boolean
): Promise<"shared" | "copied"> {
  if (typeof window === "undefined") return "copied";
  const joinUrl = `${window.location.origin}/multiplayer?join=${encodeURIComponent(roomCode)}`;
  const shareText = `Join my Drone Pilot flight room "${roomName}" (Code: ${roomCode})${
    isPrivate ? " [Private Room — ask me for password]" : ""
  }: ${joinUrl}`;

  if (navigator.share) {
    try {
      await navigator.share({
        title: `Drone Pilot — ${roomName}`,
        text: `Join my Drone Pilot airspace room "${roomName}" (${roomCode})`,
        url: joinUrl,
      });
      return "shared";
    } catch {
      // User dismissed or share unavailable; fall back to clipboard copy
    }
  }

  try {
    await navigator.clipboard?.writeText(shareText);
  } catch {
    // Fallback
  }
  return "copied";
}

export function MultiplayerLobbyView({
  session,
  currentUserId,
  onSessionUpdated,
  onLaunchFlight,
  onLeaveSession,
}: {
  session: MultiplayerLobbySession;
  currentUserId: string;
  onSessionUpdated: (session: MultiplayerLobbySession) => void;
  onLaunchFlight: (session: MultiplayerLobbySession) => void;
  onLeaveSession: () => void;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [sharedInvite, setSharedInvite] = useState(false);
  const [isChangingDrone, setIsChangingDrone] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const isHost = session.hostUserId === currentUserId;
  const currentMember = session.participants.find((p) => p.userId === currentUserId);
  const myRegionId = currentMember?.selectedRegion || session.selectedMap;
  const myMapDef =
    MULTIPLAYER_MAPS.find((m) => m.id === myRegionId) || MULTIPLAYER_MAPS[0];

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(session.roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleShare = async () => {
    await shareRoomInvite(session.roomCode, session.sessionName, session.isPrivate);
    setSharedInvite(true);
    setTimeout(() => setSharedInvite(false), 2500);
  };

  const handleToggleReady = async () => {
    setStatusError(null);
    const nextReady = !(currentMember?.isReady ?? false);
    const localRes = toggleMemberReady(session.roomCode, currentUserId, nextReady);
    const serverRes = await dispatchRoomActionToServer("update_member", {
      roomCode: session.roomCode,
      userId: currentUserId,
      isReady: nextReady,
    });
    const updated = serverRes.session || localRes.session;
    if (updated) onSessionUpdated(updated);
    else if (serverRes.error || localRes.error) {
      setStatusError(serverRes.error || localRes.error || "Unable to update ready status.");
    }
  };

  const handleMyRegionChange = async (regionId: string) => {
    setStatusError(null);
    const localRes = selectSessionMemberRegion(session.roomCode, currentUserId, regionId);
    const serverRes = await dispatchRoomActionToServer("update_member", {
      roomCode: session.roomCode,
      userId: currentUserId,
      selectedRegion: regionId,
    });
    const updated = serverRes.session || localRes.session;
    if (updated) onSessionUpdated(updated);
  };

  const handleHostDefaultMapChange = async (mapId: string) => {
    setStatusError(null);
    const localRes = selectSessionMap(session.roomCode, currentUserId, mapId);
    const serverRes = await dispatchRoomActionToServer("update_map", {
      roomCode: session.roomCode,
      userId: currentUserId,
      mapId,
    });
    const updated = serverRes.session || localRes.session;
    if (updated) onSessionUpdated(updated);
    else if (serverRes.error || localRes.error) {
      setStatusError(serverRes.error || localRes.error || "Unable to change default sector.");
    }
  };

  const handleSelectDrone = async (droneId: string) => {
    setStatusError(null);
    const localRes = selectSessionDrone(session.roomCode, currentUserId, droneId);
    const serverRes = await dispatchRoomActionToServer("update_member", {
      roomCode: session.roomCode,
      userId: currentUserId,
      droneModelId: droneId,
    });
    const updated = serverRes.session || localRes.session;
    if (updated) {
      onSessionUpdated(updated);
      setIsChangingDrone(false);
    } else if (serverRes.error || localRes.error) {
      setStatusError(serverRes.error || localRes.error || "Unable to switch aircraft.");
    }
  };

  const handleEnterAirspace = async () => {
    setStatusError(null);
    if (isHost && session.status !== "AIRBORNE") {
      const localRes = startLobbySession(session.roomCode, currentUserId);
      if (!localRes.success) {
        setStatusError(localRes.error || "Unable to launch flight.");
        return;
      }
      const serverRes = await dispatchRoomActionToServer("start", {
        roomCode: session.roomCode,
        userId: currentUserId,
      });
      const updated = serverRes.session || localRes.session!;
      onSessionUpdated(updated);
      onLaunchFlight(updated);
      return;
    }

    onLaunchFlight(session);
  };

  const handleLeave = async () => {
    leaveLobbySession(session.roomCode, currentUserId);
    await dispatchRoomActionToServer("leave", {
      roomCode: session.roomCode,
      userId: currentUserId,
    });
    onLeaveSession();
  };

  return (
    <div className="space-y-6">
      {/* Room Header */}
      <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 mb-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.15em] uppercase px-2.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-neutral-300">
                {session.isPrivate ? (
                  <>
                    <Lock className="w-3 h-3 text-[#FF5500]" /> Private Room
                  </>
                ) : (
                  <>
                    <Globe className="w-3 h-3 text-[#FF5500]" /> Public Room
                  </>
                )}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Status: <strong className="text-[#FF5500]">{session.status}</strong>
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-tight">
              {session.sessionName}
            </h2>
            <p className="text-xs text-neutral-400 mt-1">
              Persistent room saved permanently. Pick your aircraft and starting sector, or invite teammates to join.
            </p>
          </div>

          {/* Room Code + Share Controls */}
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <div className="flex items-center gap-3 bg-[#08090a] border border-white/[0.1] px-4 py-2 rounded-lg">
              <div>
                <div className="text-[9px] uppercase font-bold text-neutral-500 tracking-wider">
                  Room Code
                </div>
                <div className="text-lg font-mono font-extrabold tracking-widest text-[#FF5500] leading-tight">
                  {session.roomCode}
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleCopyCode}
                className="cursor-pointer"
                leftIcon={
                  copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-[#FF5500]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )
                }
              >
                {copiedCode ? "Copied" : "Copy"}
              </Button>
            </div>

            <Button
              size="sm"
              variant="secondary"
              onClick={handleShare}
              className="h-[52px] cursor-pointer"
              leftIcon={
                sharedInvite ? (
                  <Check className="w-4 h-4 text-[#FF5500]" />
                ) : (
                  <Share2 className="w-4 h-4 text-[#FF5500]" />
                )
              }
            >
              {sharedInvite ? "Link Copied" : "Share Room"}
            </Button>
          </div>
        </div>

        {statusError && (
          <div className="mt-4 px-4 py-3 rounded-lg bg-red-950/30 border border-red-500/30 text-red-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{statusError}</span>
            </div>
            <button
              onClick={() => setStatusError(null)}
              className="text-neutral-400 hover:text-white text-sm cursor-pointer"
            >
              &times;
            </button>
          </div>
        )}
      </div>

      {/* Change Aircraft Modal */}
      {isChangingDrone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#0d0f13] border border-white/[0.12] rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <DroneSelectionView
              selectedDroneId={currentMember?.droneModelId || "aero-trainer-x4"}
              onSelectDrone={handleSelectDrone}
              onConfirm={() => setIsChangingDrone(false)}
            />
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Room Members Roster */}
        <div className="lg:col-span-2 bg-[#0d0f13] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.07] mb-5">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF5500]" />
              <h3 className="text-sm font-bold text-white uppercase tracking-[0.15em]">
                Room Members
              </h3>
            </div>
            <span className="text-xs font-medium text-neutral-400">
              {session.participants.length} / {session.maxParticipants} Pilots
            </span>
          </div>

          <div className="space-y-3">
            {session.participants.map((member) => {
              const drone = getDroneById(member.droneModelId) || {
                name: member.droneModelId,
                badge: "Multirotor",
              };
              const isCurrent = member.userId === currentUserId;
              const memberRegion =
                MULTIPLAYER_MAPS.find(
                  (m) => m.id === (member.selectedRegion || session.selectedMap)
                ) || MULTIPLAYER_MAPS[0];

              return (
                <div
                  key={member.userId}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isCurrent
                      ? "bg-[#08090a] border-[#FF5500]/45"
                      : "bg-[#08090a]/60 border-white/[0.06]"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-[10px] tracking-wider shrink-0 ${
                        member.isHost
                          ? "bg-[#FF5500] text-white"
                          : "bg-white/[0.05] text-neutral-300 border border-white/[0.08]"
                      }`}
                    >
                      {member.isHost ? "HOST" : "PILOT"}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-white truncate">
                          {member.callsign}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FF5500]/15 text-[#FF5500] uppercase">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-400 mt-0.5 flex flex-wrap items-center gap-x-2">
                        <span>
                          Drone: <strong className="text-neutral-200">{drone.name}</strong>
                        </span>
                        <span className="text-neutral-700">·</span>
                        <span>
                          Spawn: <strong className="text-neutral-200">{memberRegion.name}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded uppercase tracking-wider border ${
                        member.isReady
                          ? "bg-white/[0.06] border-white/[0.12] text-white"
                          : "bg-transparent border-white/[0.08] text-neutral-500"
                      }`}
                    >
                      {member.isReady ? "Ready" : "Preparing"}
                    </span>

                    {isCurrent && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setIsChangingDrone(true)}
                        leftIcon={<Settings2 className="w-3.5 h-3.5" />}
                        className="cursor-pointer"
                      >
                        Aircraft
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Your Spawn Location & Launch */}
        <div className="space-y-4">
          <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-white/[0.07]">
              <MapPin className="w-4 h-4 text-[#FF5500]" />
              <h3 className="text-xs font-bold text-white uppercase tracking-[0.15em]">
                Your Spawn Location
              </h3>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                Selected Dropzone
              </label>
              <select
                value={myRegionId}
                onChange={(e) => handleMyRegionChange(e.target.value)}
                className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3 text-xs text-white outline-none transition-colors"
              >
                {MULTIPLAYER_MAPS.map((map) => (
                  <option key={map.id} value={map.id}>
                    {map.name} ({map.category})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-neutral-500 mt-1.5">
                Spawning at <strong className="text-neutral-300">{myMapDef.name}</strong> in the shared 3D world.
              </p>
            </div>

            {isHost && (
              <div className="pt-3 border-t border-white/[0.06]">
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
                  Room Default Sector (Host)
                </label>
                <select
                  value={session.selectedMap}
                  onChange={(e) => handleHostDefaultMapChange(e.target.value)}
                  className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3 text-xs text-neutral-300 outline-none transition-colors"
                >
                  {MULTIPLAYER_MAPS.map((map) => (
                    <option key={map.id} value={map.id}>
                      {map.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-5 space-y-3">
            <Button
              onClick={handleToggleReady}
              variant="secondary"
              size="sm"
              className="w-full cursor-pointer"
            >
              {currentMember?.isReady ? "Ready (Click to Pause)" : "Mark as Ready"}
            </Button>

            {(isHost || session.status === "AIRBORNE") && (
              <Button
                onClick={handleEnterAirspace}
                variant="primary"
                size="md"
                className="w-full cursor-pointer"
                leftIcon={<Play className="w-4 h-4 fill-current" />}
              >
                {session.status === "AIRBORNE" ? "Enter Active Airspace" : "Launch Flight"}
              </Button>
            )}

            <Button
              onClick={handleLeave}
              variant="outline"
              size="sm"
              className="w-full cursor-pointer"
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
            >
              Leave Room
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
