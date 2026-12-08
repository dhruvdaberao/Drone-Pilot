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
  Shield,
  Radio,
  Settings,
  AlertCircle,
} from "lucide-react";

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
  const [copied, setCopied] = useState(false);
  const [isChangingDrone, setIsChangingDrone] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const isHost = session.hostUserId === currentUserId;
  const currentMember = session.participants.find((p) => p.userId === currentUserId);
  const selectedMapDef =
    MULTIPLAYER_MAPS.find((m) => m.id === session.selectedMap) || MULTIPLAYER_MAPS[0];

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(session.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleReady = () => {
    setStatusError(null);
    const res = toggleMemberReady(session.roomCode, currentUserId);
    if (res.success && res.session) {
      onSessionUpdated(res.session);
    } else if (res.error) {
      setStatusError(res.error);
    }
  };

  const handleMapChange = (mapId: string) => {
    setStatusError(null);
    const res = selectSessionMap(session.roomCode, currentUserId, mapId);
    if (res.success && res.session) {
      onSessionUpdated(res.session);
    } else if (res.error) {
      setStatusError(res.error);
    }
  };

  const handleSelectDrone = (droneId: string) => {
    setStatusError(null);
    const res = selectSessionDrone(session.roomCode, currentUserId, droneId);
    if (res.success && res.session) {
      onSessionUpdated(res.session);
      setIsChangingDrone(false);
    } else if (res.error) {
      setStatusError(res.error);
    }
  };

  const handleStartFlight = () => {
    setStatusError(null);
    const res = startLobbySession(session.roomCode, currentUserId);
    if (res.success && res.session) {
      onSessionUpdated(res.session);
      onLaunchFlight(res.session);
    } else if (res.error) {
      setStatusError(res.error);
    }
  };

  const handleLeave = () => {
    leaveLobbySession(session.roomCode, currentUserId);
    onLeaveSession();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Room Code */}
      <div className="bg-[#11141a] border border-white/10 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono">
                PUBG Multi-Airspace Lobby
              </span>
              <span className="text-xs text-neutral-400 font-mono">
                Status: <strong className="text-[#00FFAA]">{session.status}</strong>
              </span>
            </div>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight font-heading">
              {session.sessionName}
            </h2>
            <p className="text-xs text-neutral-400 mt-1">
              Assemble your squadron, select aircraft models, verify readiness, and launch synchronized flight operations.
            </p>
          </div>

          {/* Room Code Pill */}
          <div className="flex items-center gap-3 self-start md:self-auto bg-black/50 border border-white/15 px-4 py-2.5 rounded-xl">
            <div>
              <div className="text-[9px] uppercase font-bold text-neutral-500 tracking-wider">
                Room Access Code
              </div>
              <div className="text-2xl font-black font-mono tracking-widest text-[#FF5500]">
                {session.roomCode}
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyCode}
              className="h-9 px-3 border-white/10 text-xs text-neutral-300 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1 text-[#00FFAA]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 mr-1" /> Copy
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Error Alert */}
        {statusError && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{statusError}</span>
            </div>
            <button
              onClick={() => setStatusError(null)}
              className="text-neutral-400 hover:text-white text-sm"
            >
              &times;
            </button>
          </div>
        )}
      </div>

      {/* Modal: Change Drone Selection */}
      {isChangingDrone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
          <div className="bg-[#11141a] border border-white/15 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <DroneSelectionView
              selectedDroneId={currentMember?.droneModelId || "aero-trainer-x4"}
              onSelectDrone={handleSelectDrone}
              onConfirm={() => setIsChangingDrone(false)}
            />
          </div>
        </div>
      )}

      {/* Main Grid: Participants List & Map Selection / Launch Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Squad Members Roster */}
        <div className="lg:col-span-2 bg-[#0f1115] border border-white/10 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-5">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF5500]" />
              <h3 className="text-base font-bold text-white uppercase tracking-wider">
                Airspace Squadron Roster
              </h3>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-white/5 text-neutral-300 border border-white/10">
              {session.participants.length} / {session.maxParticipants} Pilots
            </span>
          </div>

          <div className="space-y-3">
            {session.participants.map((member) => {
              const drone = getDroneById(member.droneModelId) || {
                name: member.droneModelId,
                tagline: "Standard Multi-Rotor",
                badge: "Class 4A",
              };
              const isCurrent = member.userId === currentUserId;

              return (
                <div
                  key={member.userId}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    isCurrent
                      ? "bg-[#FF5500]/5 border-[#FF5500]/40"
                      : "bg-neutral-900/40 border-white/5"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold font-mono text-sm ${
                        member.isHost
                          ? "bg-[#FF5500] text-white shadow-md shadow-[#FF5500]/30"
                          : "bg-neutral-800 text-neutral-300 border border-white/10"
                      }`}
                    >
                      {member.isHost ? "HOST" : "PILOT"}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-white">{member.callsign}</span>
                        {isCurrent && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">
                            YOU
                          </span>
                        )}
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/5 text-neutral-400">
                          {drone.badge}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-400 font-mono mt-0.5">
                        Selected: <strong className="text-white">{drone.name}</strong> ({member.droneCategory})
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    {/* Ready Badge */}
                    <span
                      className={`text-xs font-bold font-mono px-3 py-1 rounded-full uppercase tracking-wider ${
                        member.isReady
                          ? "bg-[#00FFAA]/20 text-[#00FFAA] border border-[#00FFAA]/40"
                          : "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40"
                      }`}
                    >
                      {member.isReady ? "Ready" : "Preparing"}
                    </span>

                    {/* Change Drone Button (Self only) */}
                    {isCurrent && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsChangingDrone(true)}
                        className="h-8 text-xs border-white/10 text-neutral-300 hover:text-white"
                      >
                        Change Drone
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Map Environment & Launch Controls */}
        <div className="space-y-6">
          {/* Map Selector */}
          <div className="bg-[#0f1115] border border-white/10 rounded-2xl p-5 shadow-xl">
            <div className="flex items-center gap-2 pb-3 border-b border-white/5 mb-4">
              <MapPin className="w-4 h-4 text-[#FF5500]" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Flight Environment Map
              </h3>
            </div>

            <div className="p-3 rounded-xl bg-black/40 border border-white/10 mb-4">
              <div className="text-xs text-neutral-400 font-mono uppercase">Selected Biome</div>
              <div className="text-base font-bold text-white mt-0.5">{selectedMapDef.name}</div>
              <div className="text-[11px] text-[#FF5500] font-mono mt-0.5">
                Category: {selectedMapDef.category}
              </div>
            </div>

            {isHost ? (
              <div>
                <label className="text-xs text-neutral-400 block mb-1.5 font-semibold">
                  Host Map Override
                </label>
                <select
                  value={session.selectedMap}
                  onChange={(e) => handleMapChange(e.target.value)}
                  className="w-full bg-neutral-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF5500]"
                >
                  {MULTIPLAYER_MAPS.map((map) => (
                    <option key={map.id} value={map.id}>
                      {map.name} ({map.category})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-xs text-neutral-500 font-mono">
                Map environment is locked and coordinated by the session host.
              </p>
            )}
          </div>

          {/* Action Station */}
          <div className="bg-[#0f1115] border border-white/10 rounded-2xl p-5 shadow-xl space-y-3">
            {/* Ready Toggle */}
            <Button
              onClick={handleToggleReady}
              variant="outline"
              className={`w-full h-11 text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                currentMember?.isReady
                  ? "bg-[#00FFAA]/10 border-[#00FFAA]/40 text-[#00FFAA] hover:bg-[#00FFAA]/20"
                  : "bg-white/5 border-white/10 text-white hover:bg-white/10"
              }`}
            >
              {currentMember?.isReady ? (
                <>
                  <Check className="w-4 h-4 mr-1.5" /> You Are Ready (Click to Cancel)
                </>
              ) : (
                "Mark as Ready"
              )}
            </Button>

            {/* Host Launch Button */}
            {isHost && (
              <Button
                onClick={handleStartFlight}
                className="w-full h-12 bg-[#FF5500] hover:bg-[#e04b00] text-white font-black text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(255,85,0,0.3)] cursor-pointer"
              >
                <Play className="w-4 h-4 mr-1.5 fill-current" /> Launch Flight Session
              </Button>
            )}

            {/* Leave Room Button */}
            <Button
              onClick={handleLeave}
              variant="ghost"
              className="w-full h-9 text-xs text-neutral-400 hover:text-red-400 hover:bg-red-500/10"
            >
              <LogOut className="w-3.5 h-3.5 mr-1.5" /> Leave Lobby
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
