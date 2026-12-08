"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/route-guard";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import {
  MultiplayerLobbySession,
  createLobbySession,
  joinLobbySession,
  getSessionByCode,
  MULTIPLAYER_MAPS,
} from "@/lib/multiplayer/session-coordinator";
import { DRONES } from "@/lib/drones";
import { MultiplayerLobbyView } from "@/components/multiplayer/lobby-view";
import { DroneSelectionView } from "@/components/multiplayer/drone-selection-view";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import {
  Users,
  Plus,
  LogIn,
  Radio,
  ArrowRight,
  Shield,
  Layers,
  Sparkles,
} from "lucide-react";

export default function MultiplayerPage() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.uid || "guest_pilot";
  const userCallsign = user?.displayName || user?.email?.split("@")[0] || "Pilot";

  const [activeSession, setActiveSession] = useState<MultiplayerLobbySession | null>(null);
  const [viewState, setViewState] = useState<"BROWSE" | "CREATE" | "JOIN" | "LOBBY">("BROWSE");

  // Form states
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDrone, setNewRoomDrone] = useState("aero-trainer-x4");
  const [newRoomMap, setNewRoomMap] = useState("coast");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Poll active session for multi-tab updates
  useEffect(() => {
    if (!activeSession) return;
    const interval = setInterval(() => {
      const fresh = getSessionByCode(activeSession.roomCode);
      if (fresh) {
        setActiveSession(fresh);
        if (fresh.status === "AIRBORNE") {
          const myMember = fresh.participants.find((p) => p.userId === userId);
          const drone = myMember?.droneCategory || "quadcopter";
          router.push(`/fly?drone=${drone}&region=${fresh.selectedMap}&room=${fresh.roomCode}`);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [activeSession, userId, router]);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const res = createLobbySession(
      userId,
      userCallsign,
      newRoomDrone,
      newRoomMap,
      newRoomName || `${userCallsign}'s Airspace`
    );

    if (res.success && res.session) {
      setActiveSession(res.session);
      setViewState("LOBBY");
    } else {
      setErrorMessage(res.error || "Failed to create session.");
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!roomCodeInput.trim()) return;

    const res = joinLobbySession(roomCodeInput.trim(), userId, userCallsign);
    if (res.success && res.session) {
      setActiveSession(res.session);
      setViewState("LOBBY");
    } else {
      setErrorMessage(res.error || "Failed to join room.");
    }
  };

  const handleLaunchFlight = (session: MultiplayerLobbySession) => {
    const myMember = session.participants.find((p) => p.userId === userId);
    const drone = myMember?.droneCategory || "quadcopter";
    router.push(`/fly?drone=${drone}&region=${session.selectedMap}&room=${session.roomCode}`);
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#08090a] text-white flex flex-col font-sans">
        <DashboardHeader />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
          {viewState === "LOBBY" && activeSession ? (
            <MultiplayerLobbyView
              session={activeSession}
              currentUserId={userId}
              onSessionUpdated={setActiveSession}
              onLaunchFlight={handleLaunchFlight}
              onLeaveSession={() => {
                setActiveSession(null);
                setViewState("BROWSE");
              }}
            />
          ) : (
            <div className="space-y-8">
              {/* Header Banner */}
              <div className="bg-gradient-to-r from-[#11141a] via-[#141820] to-[#11141a] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded bg-[#FF5500]/20 text-[#FF5500] border border-[#FF5500]/30 font-mono">
                      Multiplayer Flight Operations
                    </span>
                    <span className="text-xs text-neutral-400 font-mono">PUBG-Style Airspace</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white uppercase font-heading">
                    MULTIPLAYER LOBBY & VEHICLE SELECT
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-300 mt-2 leading-relaxed">
                    Participate in shared flight sessions with custom room codes, independent vehicle models, and live synchronized airspace telemetry.
                  </p>
                </div>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                  {errorMessage}
                </div>
              )}

              {/* Action Cards: Create Room or Join Room */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Card 1: Create Session */}
                <div className="bg-[#0f1115] border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[#FF5500] mb-2">
                      <Plus className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white uppercase tracking-wider">
                        Host New Session
                      </h2>
                    </div>
                    <p className="text-xs text-neutral-400 mb-5">
                      Create an isolated airspace room, choose starting environment, and share your access code with other pilots.
                    </p>

                    <form onSubmit={handleCreateRoom} className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold text-neutral-300 block mb-1">
                          Room Name
                        </label>
                        <input
                          type="text"
                          placeholder={`${userCallsign}'s Airspace`}
                          value={newRoomName}
                          onChange={(e) => setNewRoomName(e.target.value)}
                          className="w-full bg-neutral-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF5500]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-neutral-300 block mb-1">
                            Your Vehicle
                          </label>
                          <select
                            value={newRoomDrone}
                            onChange={(e) => setNewRoomDrone(e.target.value)}
                            className="w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#FF5500]"
                          >
                            {DRONES.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-xs font-semibold text-neutral-300 block mb-1">
                            Map Biome
                          </label>
                          <select
                            value={newRoomMap}
                            onChange={(e) => setNewRoomMap(e.target.value)}
                            className="w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#FF5500]"
                          >
                            {MULTIPLAYER_MAPS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <Button
                        type="submit"
                        className="w-full bg-[#FF5500] hover:bg-[#e04b00] text-white font-bold text-xs uppercase tracking-wider h-11 mt-2"
                      >
                        Create Airspace Lobby <ArrowRight className="w-4 h-4 ml-1.5" />
                      </Button>
                    </form>
                  </div>
                </div>

                {/* Card 2: Join Existing Session */}
                <div className="bg-[#0f1115] border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[#00FFAA] mb-2">
                      <LogIn className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white uppercase tracking-wider">
                        Join Flight Session
                      </h2>
                    </div>
                    <p className="text-xs text-neutral-400 mb-5">
                      Enter a 6-character room code from your squad leader or flight instructor to enter their airspace.
                    </p>

                    <form onSubmit={handleJoinRoom} className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold text-neutral-300 block mb-1">
                          6-Character Room Code
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={8}
                          placeholder="e.g. SKY492"
                          value={roomCodeInput}
                          onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                          className="w-full bg-neutral-900 border border-white/10 rounded-lg px-3 py-3 text-lg font-mono font-bold tracking-widest text-center text-[#FF5500] placeholder-neutral-600 focus:outline-none focus:border-[#00FFAA]"
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={!roomCodeInput.trim()}
                        className="w-full bg-[#00FFAA] hover:bg-[#00dd90] text-[#08090a] font-bold text-xs uppercase tracking-wider h-11 mt-4"
                      >
                        Connect to Airspace <ArrowRight className="w-4 h-4 ml-1.5" />
                      </Button>
                    </form>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/5 text-[11px] text-neutral-500 font-mono">
                    Airspace sessions feature server-authoritative coordinate verification and isolated control ownership.
                  </div>
                </div>
              </div>

              {/* Vehicle Showcase Section */}
              <div className="pt-6">
                <DroneSelectionView
                  selectedDroneId={newRoomDrone}
                  onSelectDrone={setNewRoomDrone}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
