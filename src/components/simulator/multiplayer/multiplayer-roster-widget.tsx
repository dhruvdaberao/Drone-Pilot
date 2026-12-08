"use client";

import React, { useState } from "react";
import { RemotePlayerState } from "@/lib/multiplayer/multiplayer-types";
import { REGIONS } from "@/lib/world/region-definitions";
import { shareRoomInvite } from "@/components/multiplayer/lobby-view";
import { Users, Share2, Check, ChevronDown, ChevronUp, MapPin } from "lucide-react";

interface MultiplayerRosterWidgetProps {
  players: RemotePlayerState[];
  myCallsign: string;
  myDroneName?: string;
  myRegionId?: string;
  roomCode?: string | null;
  roomName?: string | null;
  className?: string;
}

export function MultiplayerRosterWidget({
  players,
  myCallsign,
  myDroneName = "Quadcopter X4",
  myRegionId,
  roomCode,
  roomName,
  className,
}: MultiplayerRosterWidgetProps) {
  const [isOpen, setIsOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );
  const [shared, setShared] = useState(false);

  const myLocationName =
    (myRegionId && REGIONS[myRegionId]?.name) || "Training Airspace";

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!roomCode) return;
    await shareRoomInvite(roomCode, roomName || `Room ${roomCode}`);
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  return (
    <div
      className={`fixed top-[122px] sm:top-[132px] left-3 sm:left-5 z-30 w-56 sm:w-72 pointer-events-auto select-none font-sans ${
        className || ""
      }`}
    >
      <div className="bg-[#0d0f13]/92 backdrop-blur-xl border border-white/[0.1] rounded-xl overflow-hidden shadow-xl">
        {/* Header Bar */}
        <div
          onClick={() => setIsOpen((prev) => !prev)}
          className="px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-white/[0.03] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Users className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white truncate">
                {roomName || (roomCode ? `Room ${roomCode}` : "Shared Airspace")}
              </p>
              <p className="text-[10px] text-neutral-400 font-mono">
                {players.length + 1} Pilot{players.length > 0 ? "s" : ""} online
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {roomCode && (
              <button
                type="button"
                onClick={handleShare}
                className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-neutral-300 hover:text-white transition-colors cursor-pointer"
                title="Share room join link"
              >
                {shared ? (
                  <Check className="w-3.5 h-3.5 text-[#FF5500]" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            <span className="text-neutral-400 p-0.5">
              {isOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </div>
        </div>

        {/* Members List */}
        {isOpen && (
          <div className="px-3 pb-3 pt-1 space-y-1.5 border-t border-white/[0.06] max-h-52 overflow-y-auto">
            {/* Local Pilot */}
            <div className="p-2 rounded-lg bg-[#08090a] border border-[#FF5500]/35 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-white truncate">
                  {myCallsign}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#FF5500]">
                  You
                </span>
              </div>
              <p className="text-[10px] text-neutral-300 truncate">{myDroneName}</p>
              <p className="text-[9px] font-mono text-neutral-500 flex items-center gap-1 truncate">
                <MapPin className="w-2.5 h-2.5 text-[#FF5500] shrink-0" />
                {myLocationName}
              </p>
            </div>

            {/* Remote Pilots */}
            {players.map((p) => {
              const locName =
                (p.regionId && REGIONS[p.regionId]?.name) || p.regionId || "Airspace";
              const droneLabel = p.droneName || p.droneType || p.airframeType || "UAV";
              return (
                <div
                  key={p.playerId}
                  className="p-2 rounded-lg bg-[#08090a]/60 border border-white/[0.06] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-white truncate">
                      {p.callsign}
                    </span>
                    <span className="text-[9px] font-mono text-neutral-400">
                      {p.position.y.toFixed(0)}m
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-300 truncate">{droneLabel}</p>
                  <p className="text-[9px] font-mono text-neutral-500 flex items-center gap-1 truncate">
                    <MapPin className="w-2.5 h-2.5 text-neutral-400 shrink-0" />
                    {locName}
                  </p>
                </div>
              );
            })}

            {players.length === 0 && (
              <p className="text-[10px] text-neutral-500 py-1 text-center">
                Waiting for other pilots to join...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
