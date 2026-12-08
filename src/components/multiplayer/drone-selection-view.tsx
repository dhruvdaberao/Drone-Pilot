"use client";

import React, { useState } from "react";
import { DRONES, getDroneById } from "@/lib/drones";
import { DroneModel } from "@/types/drone";
import { Button } from "@/components/ui/button";
import {
  Check,
  Zap,
  Weight,
  Battery,
  Shield,
  Layers,
  Sparkles,
  ArrowRight,
} from "lucide-react";

export function DroneSelectionView({
  selectedDroneId,
  onSelectDrone,
  onConfirm,
}: {
  selectedDroneId: string;
  onSelectDrone: (droneId: string) => void;
  onConfirm?: () => void;
}) {
  const [activeId, setActiveId] = useState<string>(selectedDroneId || DRONES[0].id);

  const activeDrone = getDroneById(activeId) || DRONES[0];

  const handleChoose = (drone: DroneModel) => {
    setActiveId(drone.id);
    onSelectDrone(drone.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#FF5500] font-mono">
            HANGAR DEPLOYMENT &bull; VEHICLE ROSTER
          </span>
          <h2 className="text-xl font-black text-white uppercase tracking-tight font-heading mt-0.5">
            Select Your Aircraft
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Choose from 6 verified multirotor airframes with distinct mass properties, rotor configurations, and avionics suites.
          </p>
        </div>

        {onConfirm && (
          <Button
            onClick={onConfirm}
            className="bg-[#FF5500] hover:bg-[#e04b00] text-white font-bold text-xs uppercase tracking-wider px-6 shadow-[0_0_15px_rgba(255,85,0,0.3)]"
          >
            Confirm Vehicle <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        )}
      </div>

      {/* Grid of Vehicles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DRONES.map((drone) => {
          const isSelected = drone.id === activeId;
          const rotorCount =
            drone.platformId === "quadcopter"
              ? 4
              : drone.platformId === "hexacopter"
              ? 6
              : 8;

          return (
            <div
              key={drone.id}
              onClick={() => handleChoose(drone)}
              className={`relative rounded-xl p-5 border cursor-pointer transition-all duration-200 flex flex-col justify-between ${
                isSelected
                  ? "bg-[#FF5500]/10 border-[#FF5500] shadow-[0_0_20px_rgba(255,85,0,0.2)]"
                  : "bg-[#0f1115] border-white/10 hover:border-white/25 hover:bg-neutral-900/60"
              }`}
            >
              <div>
                {/* Top Badge & Platform */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 border border-white/10 text-neutral-300 font-mono">
                    {drone.badge}
                  </span>
                  <span className="text-[11px] font-bold text-[#FF5500] uppercase font-mono">
                    {drone.missionCategory}
                  </span>
                </div>

                {/* Drone Name & Tagline */}
                <h3 className="text-base font-bold text-white tracking-tight leading-snug">
                  {drone.name}
                </h3>
                <p className="text-xs text-neutral-400 font-mono mt-0.5 mb-3">
                  {drone.tagline}
                </p>

                <p className="text-xs text-neutral-300 line-clamp-2 leading-relaxed mb-4">
                  {drone.description}
                </p>

                {/* Quick Specs Grid */}
                <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-black/40 border border-white/5 font-mono text-[11px] text-neutral-300 mb-4">
                  <div className="flex items-center gap-1.5">
                    <Weight className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Mass: <strong className="text-white">{drone.baseMassKg} kg</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Rotors: <strong className="text-white">{rotorCount}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Battery className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Pack: <strong className="text-white">{drone.batteryCells}S LiPo</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Payload: <strong className="text-white">{drone.defaultPayloadKg} kg</strong></span>
                  </div>
                </div>

                {/* Sensors Tags */}
                <div className="flex flex-wrap gap-1 mb-2">
                  {drone.sensors.map((sensor) => (
                    <span
                      key={sensor}
                      className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-neutral-400 border border-white/5"
                    >
                      {sensor}
                    </span>
                  ))}
                </div>
              </div>

              {/* Selection Indicator */}
              <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs mt-2">
                <span className="text-[10px] text-neutral-500 font-mono uppercase">
                  Class: {drone.platformCategory}
                </span>
                {isSelected ? (
                  <span className="text-[#00FFAA] font-bold text-xs flex items-center gap-1">
                    <Check className="w-4 h-4" /> SELECTED
                  </span>
                ) : (
                  <span className="text-neutral-400 group-hover:text-white font-semibold">
                    Click to Select
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
