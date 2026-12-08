"use client";

import React, { useState } from "react";
import { DRONES, getDroneById } from "@/lib/drones";
import { DroneModel } from "@/types/drone";
import { Button } from "@/components/ui/button";
import { Check, ArrowRight } from "lucide-react";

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

  const handleChoose = (drone: DroneModel) => {
    setActiveId(drone.id);
    onSelectDrone(drone.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <p className="text-[11px] uppercase font-bold tracking-[0.2em] text-[#FF5500]">
            Aircraft Roster
          </p>
          <h2 className="text-xl font-bold text-white uppercase tracking-tight mt-0.5">
            Select Your Aircraft
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Each pilot selects an independent multirotor airframe for the squadron room.
          </p>
        </div>

        {onConfirm && (
          <Button
            variant="primary"
            size="sm"
            onClick={onConfirm}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            className="cursor-pointer"
          >
            Confirm Aircraft
          </Button>
        )}
      </div>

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
              className={`relative rounded-xl p-5 border bg-[#0d0f13] cursor-pointer transition-colors flex flex-col justify-between ${
                isSelected
                  ? "border-[#FF5500]"
                  : "border-white/[0.08] hover:border-white/[0.18]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-neutral-300">
                    {drone.badge}
                  </span>
                  <span className="text-[11px] font-bold text-[#FF5500] uppercase">
                    {drone.missionCategory}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white tracking-tight">
                  {drone.name}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5 mb-2">
                  {drone.tagline}
                </p>
                <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed mb-4">
                  {drone.description}
                </p>

                <div className="grid grid-cols-2 gap-3 py-3 border-y border-white/[0.06] text-xs mb-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                      Mass
                    </span>
                    <span className="font-bold text-white">{drone.baseMassKg} kg</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                      Propulsion
                    </span>
                    <span className="font-bold text-white">{rotorCount} Rotors</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                      Battery
                    </span>
                    <span className="font-bold text-white">{drone.batteryCells}S LiPo</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                      Payload
                    </span>
                    <span className="font-bold text-white">{drone.defaultPayloadKg} kg</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[10px] text-neutral-500 uppercase tracking-wider">
                  {drone.platformCategory}
                </span>
                {isSelected ? (
                  <span className="text-[#FF5500] font-bold text-xs inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Selected
                  </span>
                ) : (
                  <span className="text-neutral-400 font-medium">Select</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
