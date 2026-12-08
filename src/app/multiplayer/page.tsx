"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/route-guard";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import {
  MultiplayerLobbySession,
  createLobbySession,
  joinLobbySession,
  getSessionByCode,
  listAllLobbySessions,
  fetchServerRooms,
  dispatchRoomActionToServer,
  MULTIPLAYER_MAPS,
} from "@/lib/multiplayer/session-coordinator";
import { DRONES } from "@/lib/drones";
import {
  MultiplayerLobbyView,
  shareRoomInvite,
} from "@/components/multiplayer/lobby-view";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import {
  Users,
  Plus,
  LogIn,
  ArrowRight,
  ArrowLeft,
  Lock,
  Globe,
  Share2,
  RefreshCw,
  Check,
  X,
  AlertCircle,
} from "lucide-react";

function mapCategoryToDroneId(cat?: string | null): string {
  if (!cat) return "aero-trainer-x4";
  const match = DRONES.find((d) => d.platformId === cat || d.id === cat);
  return match?.id || "aero-trainer-x4";
}

function MultiplayerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const userId = user?.uid || "guest_pilot";
  const userCallsign = user?.displayName || user?.email?.split("@")[0] || "Pilot";
  const paramDrone = searchParams?.get("drone");
  const paramRegion = searchParams?.get("region");
  const paramJoin = searchParams?.get("join");

  const [activeSession, setActiveSession] = useState<MultiplayerLobbySession | null>(null);
  const [rooms, setRooms] = useState<MultiplayerLobbySession[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sharedRoomCode, setSharedRoomCode] = useState<string | null>(null);

  // Create Room Form
  const [newRoomName, setNewRoomName] = useState("");
  const [createPrivate, setCreatePrivate] = useState(false);
  const [createPassword, setCreatePassword] = useState("");
  const [newRoomDrone, setNewRoomDrone] = useState(() => mapCategoryToDroneId(paramDrone));
  const [newRoomMap, setNewRoomMap] = useState(paramRegion || "coast");
  const [isCreating, setIsCreating] = useState(false);

  // Join Room Form
  const [joinIdentifier, setJoinIdentifier] = useState(paramJoin || "");
  const [joinPrivate, setJoinPrivate] = useState(false);
  const [joinPassword, setJoinPassword] = useState("");
  const [joinDrone, setJoinDrone] = useState(() => mapCategoryToDroneId(paramDrone));
  const [joinMap, setJoinMap] = useState(paramRegion || "coast");
  const [isJoining, setIsJoining] = useState(false);

  // Password prompt modal when clicking a Private room in the list
  const [passwordModalRoom, setPasswordModalRoom] = useState<MultiplayerLobbySession | null>(null);
  const [modalPassword, setModalPassword] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  // Sync drone defaults from query param
  useEffect(() => {
    if (paramDrone) {
      const id = mapCategoryToDroneId(paramDrone);
      setNewRoomDrone(id);
      setJoinDrone(id);
    }
    if (paramRegion) {
      setNewRoomMap(paramRegion);
      setJoinMap(paramRegion);
    }
  }, [paramDrone, paramRegion]);

  // Load persistent rooms from server & local storage
  const refreshRooms = async () => {
    setLoadingRooms(true);
    const serverRooms = await fetchServerRooms();
    setRooms(serverRooms);
    setLoadingRooms(false);

    // If user arrived with ?join=CODE, preselect public/private mode if known
    if (paramJoin) {
      const target = serverRooms.find(
        (r) =>
          r.roomCode.toUpperCase() === paramJoin.trim().toUpperCase() ||
          r.sessionName.toLowerCase() === paramJoin.trim().toLowerCase()
      );
      if (target) {
        setJoinIdentifier(target.sessionName || target.roomCode);
        setJoinPrivate(Boolean(target.isPrivate));
      }
    }
  };

  useEffect(() => {
    refreshRooms();
    const timer = setInterval(() => {
      fetchServerRooms().then(setRooms).catch(() => {});
    }, 6000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll active lobby updates
  useEffect(() => {
    if (!activeSession) return;
    const interval = setInterval(async () => {
      const serverRooms = await fetchServerRooms();
      const fresh =
        serverRooms.find((r) => r.roomCode === activeSession.roomCode) ||
        getSessionByCode(activeSession.roomCode);
      if (fresh) {
        setActiveSession(fresh);
        if (fresh.status === "AIRBORNE" && fresh.hostUserId !== userId) {
          const myMember = fresh.participants.find((p) => p.userId === userId);
          const drone = myMember?.droneCategory || "quadcopter";
          const region = myMember?.selectedRegion || fresh.selectedMap;
          router.push(
            `/fly?drone=${drone}&region=${region}&room=${fresh.roomCode}&roomName=${encodeURIComponent(
              fresh.sessionName
            )}`
          );
        }
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [activeSession, userId, router]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (createPrivate && !createPassword.trim()) {
      setErrorMessage("Please enter a password for your private room.");
      return;
    }

    setIsCreating(true);
    try {
      const serverRes = await dispatchRoomActionToServer("create", {
        hostUserId: userId,
        hostCallsign: userCallsign,
        droneModelId: newRoomDrone,
        selectedMap: newRoomMap,
        sessionName: newRoomName.trim() || `${userCallsign}'s Room`,
        isPrivate: createPrivate,
        password: createPassword.trim(),
      });

      let session = serverRes.session;
      if (!session && serverRes.error?.includes("Network error")) {
        const localRes = createLobbySession(
          userId,
          userCallsign,
          newRoomDrone,
          newRoomMap,
          newRoomName.trim() || `${userCallsign}'s Room`,
          { isPrivate: createPrivate, password: createPassword.trim() }
        );
        if (!localRes.success) {
          setErrorMessage(localRes.error || "Failed to create room.");
          return;
        }
        session = localRes.session;
      } else if (!serverRes.success) {
        setErrorMessage(serverRes.error || "Failed to create room.");
        return;
      }

      if (session) {
        setActiveSession(session);
        setRooms(listAllLobbySessions());
      }
    } finally {
      setIsCreating(false);
    }
  };

  const executeJoinRoom = async (
    identifier: string,
    password: string,
    droneId: string,
    regionId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const serverRes = await dispatchRoomActionToServer("join", {
      roomCodeOrName: identifier,
      userId,
      callsign: userCallsign,
      droneModelId: droneId,
      password,
      selectedRegion: regionId,
    });

    if (serverRes.success && serverRes.session) {
      setActiveSession(serverRes.session);
      setRooms(listAllLobbySessions());
      return { ok: true };
    }

    if (serverRes.error?.includes("Network error")) {
      const localRes = joinLobbySession(
        identifier,
        userId,
        userCallsign,
        droneId,
        password,
        regionId
      );
      if (localRes.success && localRes.session) {
        setActiveSession(localRes.session);
        return { ok: true };
      }
      return { ok: false, error: localRes.error };
    }

    return { ok: false, error: serverRes.error || "Failed to join room." };
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!joinIdentifier.trim()) return;
    if (joinPrivate && !joinPassword.trim()) {
      setErrorMessage("Please enter the room password to join a private room.");
      return;
    }

    setIsJoining(true);
    try {
      const res = await executeJoinRoom(
        joinIdentifier.trim(),
        joinPrivate ? joinPassword.trim() : "",
        joinDrone,
        joinMap
      );
      if (!res.ok) {
        setErrorMessage(res.error || "Unable to join room.");
      }
    } finally {
      setIsJoining(false);
    }
  };

  const handleRoomCardClick = async (room: MultiplayerLobbySession) => {
    setErrorMessage(null);
    if (room.isPrivate) {
      setPasswordModalRoom(room);
      setModalPassword("");
      setModalError(null);
      return;
    }

    const res = await executeJoinRoom(room.roomCode, "", joinDrone, joinMap);
    if (!res.ok) {
      setErrorMessage(res.error || "Unable to join room.");
    }
  };

  const handleModalPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalRoom) return;
    setModalError(null);
    const res = await executeJoinRoom(
      passwordModalRoom.roomCode,
      modalPassword.trim(),
      joinDrone,
      joinMap
    );
    if (res.ok) {
      setPasswordModalRoom(null);
    } else {
      setModalError(res.error || "Incorrect password.");
    }
  };

  const handleShareRoomCard = async (
    e: React.MouseEvent,
    room: MultiplayerLobbySession
  ) => {
    e.stopPropagation();
    await shareRoomInvite(room.roomCode, room.sessionName, room.isPrivate);
    setSharedRoomCode(room.roomCode);
    setTimeout(() => setSharedRoomCode(null), 2000);
  };

  const handleLaunchFlight = (session: MultiplayerLobbySession) => {
    const myMember = session.participants.find((p) => p.userId === userId);
    const drone = myMember?.droneCategory || "quadcopter";
    const region = myMember?.selectedRegion || session.selectedMap;
    router.push(
      `/fly?drone=${drone}&region=${region}&room=${session.roomCode}&roomName=${encodeURIComponent(
        session.sessionName
      )}`
    );
  };

  return (
    <div className="min-h-dvh bg-[#08090a] text-white flex flex-col font-sans">
      <DashboardHeader />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {activeSession ? (
          <MultiplayerLobbyView
            session={activeSession}
            currentUserId={userId}
            onSessionUpdated={setActiveSession}
            onLaunchFlight={handleLaunchFlight}
            onLeaveSession={() => {
              setActiveSession(null);
              refreshRooms();
            }}
          />
        ) : (
          <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5500] mb-1.5">
                  Multiplayer Squadron
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight uppercase">
                  Flight Rooms & Airspace
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1.5">
                  Create permanent public or private rooms, or join an active room at your chosen starting location.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/mode?drone=${paramDrone || "quadcopter"}`)}
                leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                className="self-start sm:self-auto cursor-pointer"
              >
                Flight Mode
              </Button>
            </div>

            {errorMessage && (
              <div className="px-4 py-3 rounded-xl bg-red-950/30 border border-red-500/30 text-red-200 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Two Cards: Create Room & Join Room */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Create Room */}
              <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-white mb-1.5">
                    <Plus className="w-4 h-4 text-[#FF5500]" />
                    <h2 className="text-base font-bold uppercase tracking-wider">
                      Create Room
                    </h2>
                  </div>
                  <p className="text-xs text-neutral-400 mb-5">
                    Rooms stay available permanently by name so teammates can join anytime.
                  </p>

                  <form onSubmit={handleCreateRoom} className="space-y-4">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                        Room Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={`${userCallsign}'s Airspace`}
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3.5 text-xs text-white outline-none transition-colors"
                      />
                    </div>

                    {/* Public / Private Toggle */}
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                        Room Access
                      </label>
                      <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#08090a] border border-white/[0.08]">
                        <button
                          type="button"
                          onClick={() => setCreatePrivate(false)}
                          className={`h-8 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            !createPrivate
                              ? "bg-white/[0.1] text-white"
                              : "text-neutral-500 hover:text-neutral-300"
                          }`}
                        >
                          <Globe className="w-3.5 h-3.5" /> Public Room
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreatePrivate(true)}
                          className={`h-8 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            createPrivate
                              ? "bg-[#FF5500]/20 text-[#FF5500] border border-[#FF5500]/40"
                              : "text-neutral-500 hover:text-neutral-300"
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" /> Private Room
                        </button>
                      </div>
                    </div>

                    {createPrivate && (
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                          Room Password
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="Enter room password"
                          value={createPassword}
                          onChange={(e) => setCreatePassword(e.target.value)}
                          className="w-full h-10 bg-[#08090a] border border-[#FF5500]/40 focus:border-[#FF5500] rounded-lg px-3.5 text-xs text-white outline-none transition-colors"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                          Your Aircraft
                        </label>
                        <select
                          value={newRoomDrone}
                          onChange={(e) => setNewRoomDrone(e.target.value)}
                          className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3 text-xs text-white outline-none transition-colors"
                        >
                          {DRONES.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                          Your Starting Location
                        </label>
                        <select
                          value={newRoomMap}
                          onChange={(e) => setNewRoomMap(e.target.value)}
                          className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3 text-xs text-white outline-none transition-colors"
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
                      variant="primary"
                      size="md"
                      isLoading={isCreating}
                      className="w-full cursor-pointer"
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      Create Room
                    </Button>
                  </form>
                </div>
              </div>

              {/* Card 2: Join Room */}
              <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-white mb-1.5">
                    <LogIn className="w-4 h-4 text-[#FF5500]" />
                    <h2 className="text-base font-bold uppercase tracking-wider">
                      Join Room
                    </h2>
                  </div>
                  <p className="text-xs text-neutral-400 mb-5">
                    Enter a room name or code, select your starting location, and connect to the shared airspace.
                  </p>

                  <form onSubmit={handleJoinSubmit} className="space-y-4">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                        Room Name or Code
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Alpha Squadron or SKY492"
                        value={joinIdentifier}
                        onChange={(e) => setJoinIdentifier(e.target.value)}
                        className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3.5 text-xs text-white outline-none transition-colors"
                      />
                    </div>

                    {/* Public / Private Toggle */}
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                        Room Type
                      </label>
                      <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#08090a] border border-white/[0.08]">
                        <button
                          type="button"
                          onClick={() => setJoinPrivate(false)}
                          className={`h-8 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            !joinPrivate
                              ? "bg-white/[0.1] text-white"
                              : "text-neutral-500 hover:text-neutral-300"
                          }`}
                        >
                          <Globe className="w-3.5 h-3.5" /> Public Room
                        </button>
                        <button
                          type="button"
                          onClick={() => setJoinPrivate(true)}
                          className={`h-8 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            joinPrivate
                              ? "bg-[#FF5500]/20 text-[#FF5500] border border-[#FF5500]/40"
                              : "text-neutral-500 hover:text-neutral-300"
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" /> Private Room
                        </button>
                      </div>
                    </div>

                    {joinPrivate && (
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="Enter room password"
                          value={joinPassword}
                          onChange={(e) => setJoinPassword(e.target.value)}
                          className="w-full h-10 bg-[#08090a] border border-[#FF5500]/40 focus:border-[#FF5500] rounded-lg px-3.5 text-xs text-white outline-none transition-colors"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                          Your Aircraft
                        </label>
                        <select
                          value={joinDrone}
                          onChange={(e) => setJoinDrone(e.target.value)}
                          className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3 text-xs text-white outline-none transition-colors"
                        >
                          {DRONES.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                          Your Starting Location
                        </label>
                        <select
                          value={joinMap}
                          onChange={(e) => setJoinMap(e.target.value)}
                          className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3 text-xs text-white outline-none transition-colors"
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
                      variant="secondary"
                      size="md"
                      isLoading={isJoining}
                      disabled={!joinIdentifier.trim()}
                      className="w-full cursor-pointer"
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      Join Room
                    </Button>
                  </form>
                </div>
              </div>
            </div>

            {/* Available Rooms Directory */}
            <section className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-white">
                    Available Rooms
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Click any room to join. Private rooms require a password.
                  </p>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={refreshRooms}
                  leftIcon={
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingRooms ? "animate-spin text-[#FF5500]" : ""}`}
                    />
                  }
                  className="cursor-pointer"
                >
                  Refresh
                </Button>
              </div>

              {rooms.length === 0 ? (
                <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl py-12 text-center">
                  <Users className="w-7 h-7 text-neutral-600 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-neutral-300">
                    No rooms created yet
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Create a room above—it will stay saved here permanently for other pilots.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {rooms.map((room) => {
                    const mapInfo =
                      MULTIPLAYER_MAPS.find((m) => m.id === room.selectedMap) ||
                      MULTIPLAYER_MAPS[0];
                    const isShared = sharedRoomCode === room.roomCode;

                    return (
                      <div
                        key={room.roomCode}
                        onClick={() => handleRoomCardClick(room)}
                        className="bg-[#0d0f13] border border-white/[0.08] hover:border-[#FF5500]/50 rounded-xl p-5 flex flex-col justify-between gap-4 cursor-pointer transition-colors"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                {room.isPrivate ? (
                                  <Lock
                                    className="w-3.5 h-3.5 text-[#FF5500] shrink-0"
                                    aria-label="Private Room"
                                  />
                                ) : (
                                  <Globe
                                    className="w-3.5 h-3.5 text-neutral-400 shrink-0"
                                    aria-label="Public Room"
                                  />
                                )}
                                <h3 className="text-sm font-bold text-white truncate">
                                  {room.sessionName}
                                </h3>
                              </div>
                              <p className="text-[11px] font-mono text-neutral-500 mt-0.5">
                                Code: {room.roomCode} · {mapInfo.name}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => handleShareRoomCard(e, room)}
                              className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-neutral-300 hover:text-white transition-colors shrink-0 cursor-pointer"
                              title="Share room join link"
                            >
                              {isShared ? (
                                <Check className="w-3.5 h-3.5 text-[#FF5500]" />
                              ) : (
                                <Share2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                          <span className="text-neutral-400">
                            {room.participants.length} / {room.maxParticipants} pilots ·{" "}
                            <span className="text-neutral-300">
                              {room.isPrivate ? "Private" : "Public"}
                            </span>
                          </span>
                          <span className="text-[#FF5500] font-semibold inline-flex items-center gap-1">
                            {room.isPrivate ? "Unlock" : "Join"}{" "}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Password Modal for Clicking a Private Room */}
      {passwordModalRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0d0f13] border border-white/[0.12] rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#FF5500]/10 border border-[#FF5500]/30 flex items-center justify-center">
                  <Lock className="w-4 h-4 text-[#FF5500]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {passwordModalRoom.sessionName}
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Private Room · Enter password to join
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalRoom(null)}
                className="text-neutral-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="px-3 py-2 rounded-lg bg-red-950/30 border border-red-500/30 text-red-200 text-xs">
                {modalError}
              </div>
            )}

            <form onSubmit={handleModalPasswordSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                  Room Password
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  placeholder="Enter password"
                  value={modalPassword}
                  onChange={(e) => setModalPassword(e.target.value)}
                  className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3.5 text-xs text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPasswordModalRoom(null)}
                  className="cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="cursor-pointer"
                >
                  Join Private Room
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MultiplayerPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="min-h-dvh bg-[#08090a]" />}>
        <MultiplayerContent />
      </Suspense>
    </ProtectedRoute>
  );
}
