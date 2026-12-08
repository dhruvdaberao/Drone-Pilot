// ==========================================================
// DRONE PILOT - TACTICAL ISLAND RECONNAISSANCE MAP
// Shows live pilots, drone names, coordinates, and room roster.
// ==========================================================

"use client";

import React, { useEffect, useMemo, useState } from "react";
import { TelemetryState } from "@/lib/simulation/types";
import { RemotePlayerState } from "@/lib/multiplayer/multiplayer-types";
import { REGIONS } from "@/lib/world/region-definitions";
import { shareRoomInvite } from "@/components/multiplayer/lobby-view";
import { X, Crosshair, Users, Share2, Check, MapPin } from "lucide-react";
import { getTacticalMapData, worldToRadarCoords } from "@/lib/world/map-data";
import { NavigationWaypoint } from "./minimap-widget";

interface IslandMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetry: TelemetryState;
  droneName: string;
  activeWaypoint?: NavigationWaypoint | null;
  onSelectWaypoint?: (waypoint: NavigationWaypoint | null) => void;
  remotePlayers?: RemotePlayerState[];
  callsign?: string;
  regionId?: string;
  roomCode?: string | null;
  roomName?: string | null;
}

const SVG_CANVAS_SIZE = 1200;

function getSectorLabel(x: number, z: number, regionId?: string): string {
  if (regionId && REGIONS[regionId]) {
    return REGIONS[regionId].name;
  }
  if (Math.hypot(x, z) < 220) return "Yelahanka Air Base";
  if (x < -250 && z < -250) return "Sahyadri Ridge";
  if (x < -250 && z >= -250 && z <= 280) return "Dandeli Forest";
  if (x < -250 && z > 280) return "Konkan Bluffs";
  if (x > 350 && z > 520) return "Nhava Sheva Port";
  if (x > 350 && z <= 520) return "Cyberabad Hub";
  if (x >= -250 && x <= 80 && z > 80) return "Kaveri Gorge";
  return "Airspace Sector";
}

export function IslandMapModal({
  isOpen,
  onClose,
  telemetry,
  droneName,
  activeWaypoint,
  onSelectWaypoint,
  remotePlayers = [],
  callsign = "YOU",
  regionId,
  roomCode,
  roomName,
}: IslandMapModalProps) {
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const mapData = useMemo(() => getTacticalMapData(SVG_CANVAS_SIZE, 1400), []);

  const worldToSvg = (x: number, z: number) => {
    return worldToRadarCoords(x, z, SVG_CANVAS_SIZE, 1400);
  };

  const droneSvg = worldToSvg(telemetry.position.x, telemetry.position.z);

  const svgToWorld = (svgX: number, svgY: number) => {
    const center = SVG_CANVAS_SIZE / 2;
    const scale = (SVG_CANVAS_SIZE * 0.46) / 1400;
    return { x: (svgX - center) / scale, z: (svgY - center) / scale };
  };

  const flightPathPoints = useMemo(() => {
    if (!telemetry.flightPath || telemetry.flightPath.length === 0) return "";
    return telemetry.flightPath
      .map((wp) => {
        const pt = worldToSvg(wp.x, wp.z);
        return `${pt.x},${pt.y}`;
      })
      .join(" ");
  }, [telemetry.flightPath]);

  const handleShare = async () => {
    if (!roomCode) return;
    await shareRoomInvite(roomCode, roomName || `Room ${roomCode}`);
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  if (!isOpen) return null;

  const mySector = getSectorLabel(telemetry.position.x, telemetry.position.z, regionId);
  const showRoomSidebar = Boolean(roomCode) || remotePlayers.length > 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 font-sans select-none">
      <div
        className="absolute inset-0 cursor-pointer pointer-events-auto"
        onClick={onClose}
        aria-label="Close Map Backdrop"
      />

      <div className="relative z-10 w-full max-w-6xl max-h-[90vh] bg-[#08090a] border border-white/[0.1] rounded-xl shadow-2xl flex flex-col overflow-hidden text-white pointer-events-auto">
        <header className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08] bg-[#0d0f13]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#FF5500]/15 flex items-center justify-center border border-[#FF5500]/30 shrink-0">
              <Crosshair className="h-4 w-4 text-[#FF5500]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-xs uppercase tracking-[0.18em] text-white truncate">
                {roomName ? `${roomName} · Tactical Map` : "Tactical Airspace Map"}
              </h2>
              <span className="text-[11px] font-mono text-neutral-400">
                {mySector} · X:{telemetry.position.x.toFixed(0)} Z:{telemetry.position.z.toFixed(0)} · ALT {telemetry.altitude.toFixed(1)}m
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {roomCode && (
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                {shared ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#FF5500]" /> Link Copied
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-[#FF5500]" /> Share Room
                  </>
                )}
              </button>
            )}
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/[0.08] transition-colors text-neutral-400 hover:text-white text-xs font-semibold border border-white/[0.08] cursor-pointer"
            >
              <X className="w-4 h-4" /> Close
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Interactive SVG Map */}
          <div className="flex-1 relative overflow-hidden flex items-center justify-center p-2 bg-[#050608]">
            <svg
              viewBox={`0 0 ${SVG_CANVAS_SIZE} ${SVG_CANVAS_SIZE}`}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const rx = (e.clientX - rect.left) / rect.width;
                const ry = (e.clientY - rect.top) / rect.height;
                const svgX = rx * SVG_CANVAS_SIZE;
                const svgY = ry * SVG_CANVAS_SIZE;
                const w = svgToWorld(svgX, svgY);
                if (onSelectWaypoint) {
                  onSelectWaypoint({
                    id: `custom-wp-${Date.now()}`,
                    name: `TARGET-${Math.abs(Math.round(w.x))}`,
                    x: w.x,
                    z: w.z,
                    elevation: 10,
                  });
                }
              }}
              className="w-full h-full max-h-[72vh] object-contain cursor-crosshair rounded-lg border border-white/[0.05]"
            >
              <defs>
                <pattern id="radar-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <rect width="40" height="40" fill="none" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.06" />
                </pattern>
                <radialGradient id="drone-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FF5500" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#FF5500" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect width={SVG_CANVAS_SIZE} height={SVG_CANVAS_SIZE} fill="#050608" />
              <rect width={SVG_CANVAS_SIZE} height={SVG_CANVAS_SIZE} fill="url(#radar-grid)" />

              <path
                d={mapData.coastlinePath}
                fill="#0a0c10"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeOpacity="0.25"
              />

              <path
                d={mapData.waterways.riverPath}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.5"
                strokeOpacity="0.18"
              />

              <g fill="none" strokeOpacity="0.35" strokeLinecap="round" strokeLinejoin="round">
                {mapData.roads.highways.map((h) => (
                  <path key={h.id} d={h.path} strokeWidth={h.width} stroke="#ffffff" />
                ))}
                {mapData.roads.connectors.map((c) => (
                  <path key={c.id} d={c.path} strokeWidth={c.width * 0.8} stroke="#ffffff" strokeOpacity="0.18" />
                ))}
              </g>

              {flightPathPoints && (
                <polyline
                  points={flightPathPoints}
                  fill="none"
                  stroke="#FF5500"
                  strokeWidth="2"
                  strokeOpacity="0.45"
                  strokeDasharray="4 4"
                />
              )}

              {activeWaypoint && (
                <g transform={`translate(${worldToSvg(activeWaypoint.x, activeWaypoint.z).x}, ${worldToSvg(activeWaypoint.x, activeWaypoint.z).y})`}>
                  <circle cx="0" cy="0" r="15" fill="none" stroke="#f43f5e" strokeWidth="2" className="animate-ping" opacity="0.6" />
                  <circle cx="0" cy="0" r="4" fill="#f43f5e" />
                  <line x1="-10" y1="0" x2="10" y2="0" stroke="#f43f5e" strokeWidth="1.5" />
                  <line x1="0" y1="-10" x2="0" y2="10" stroke="#f43f5e" strokeWidth="1.5" />
                  <text x="0" y="24" fill="#f43f5e" fontSize="14" fontWeight="bold" textAnchor="middle">
                    {activeWaypoint.name}
                  </text>
                </g>
              )}

              {/* Remote Multiplayer Pilots on Map */}
              {remotePlayers.map((p) => {
                const pt = worldToSvg(p.position.x, p.position.z);
                const headingDeg = ((p.rotation?.yaw || 0) * 180) / Math.PI;
                const pDrone = p.droneName || p.droneType || p.airframeType || "UAV";
                const pSector = getSectorLabel(p.position.x, p.position.z, p.regionId);
                return (
                  <g key={p.playerId} transform={`translate(${pt.x}, ${pt.y})`}>
                    <circle cx="0" cy="0" r="18" fill="#38bdf8" fillOpacity="0.14" stroke="#38bdf8" strokeWidth="1.5" />
                    <g transform={`rotate(${headingDeg})`}>
                      <path d="M 0 -9 L -5.5 5.5 L 0 2.5 L 5.5 5.5 Z" fill="#38bdf8" />
                    </g>
                    <text x="0" y="-22" fill="#ffffff" fontSize="13" fontWeight="bold" textAnchor="middle">
                      {p.callsign}
                    </text>
                    <text x="0" y="28" fill="#93c5fd" fontSize="11" fontWeight="600" textAnchor="middle">
                      {pDrone} · {pSector}
                    </text>
                  </g>
                );
              })}

              {/* Local Pilot Marker */}
              <g transform={`translate(${droneSvg.x}, ${droneSvg.y})`}>
                <circle cx="0" cy="0" r="36" fill="url(#drone-glow)" />
                <g transform={`rotate(${telemetry.heading})`}>
                  <path d="M 0 -11 L -6.5 6.5 L 0 3 L 6.5 6.5 Z" fill="#FF5500" stroke="#ffffff" strokeWidth="1" />
                </g>
                <text x="0" y="-20" fill="#FF5500" fontSize="13" fontWeight="bold" textAnchor="middle">
                  {callsign} (YOU)
                </text>
                <text x="0" y="26" fill="#ffffff" fontSize="11" fontWeight="600" textAnchor="middle" opacity="0.85">
                  {droneName} · {mySector}
                </text>
              </g>
            </svg>
          </div>

          {/* Right Side Panel: Room Members & Locations */}
          {showRoomSidebar && (
            <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#0d0f13] flex flex-col max-h-60 lg:max-h-none">
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#FF5500]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Room Members ({remotePlayers.length + 1})
                  </span>
                </div>
                {roomCode && (
                  <span className="text-[10px] font-mono text-neutral-400">
                    {roomCode}
                  </span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {/* Local Player */}
                <div className="p-3 rounded-lg bg-[#08090a] border border-[#FF5500]/40 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {callsign}
                    </span>
                    <span className="text-[10px] font-bold uppercase text-[#FF5500]">
                      You
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-300 font-medium truncate">
                    {droneName}
                  </p>
                  <p className="text-[10px] font-mono text-neutral-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#FF5500] shrink-0" />
                    <span className="truncate">
                      {mySector} ({telemetry.position.x.toFixed(0)}, {telemetry.position.z.toFixed(0)})
                    </span>
                  </p>
                </div>

                {/* Remote Pilots */}
                {remotePlayers.map((p) => {
                  const pDrone = p.droneName || p.droneType || p.airframeType || "UAV";
                  const pSector = getSectorLabel(p.position.x, p.position.z, p.regionId);
                  return (
                    <div
                      key={p.playerId}
                      onClick={() => {
                        if (onSelectWaypoint) {
                          onSelectWaypoint({
                            id: `pilot-${p.playerId}`,
                            name: p.callsign,
                            x: p.position.x,
                            z: p.position.z,
                            elevation: p.position.y,
                          });
                        }
                      }}
                      className="p-3 rounded-lg bg-[#08090a]/80 border border-white/[0.08] hover:border-white/[0.2] space-y-1 cursor-pointer transition-colors"
                      title="Click to set navigation target to this pilot"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {p.callsign}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-400">
                          {p.position.y.toFixed(0)}m
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-300 font-medium truncate">
                        {pDrone}
                      </p>
                      <p className="text-[10px] font-mono text-neutral-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                        <span className="truncate">
                          {pSector} ({p.position.x.toFixed(0)}, {p.position.z.toFixed(0)})
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
