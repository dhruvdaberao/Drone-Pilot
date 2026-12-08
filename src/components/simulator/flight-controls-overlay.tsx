import React from "react";
import { MinimapWidget } from "./minimap-widget";
import { Lock, NavigationOff, ArrowUp, ArrowDown, Target, Home, AlertTriangle, ShieldAlert } from "lucide-react";

export function FlightControlsOverlay({
  telemetry,
  autoMoveLocked,
  onToggleMap,
  onToggleScenarios,
  sensorHealth,
  onExit,
  onToggleRtl,
  remotePlayers,
}: {
  telemetry?: any;
  autoMoveLocked?: string;
  onToggleMap?: () => void;
  onToggleScenarios?: () => void;
  onExit?: () => void;
  sensorHealth?: Record<string, boolean>;
  onToggleRtl?: () => void;
  remotePlayers?: any[];
}) {
  const isGpsHealthy = sensorHealth ? sensorHealth['gps'] : true;

  const keyBtn = (label: string, isLocked: boolean, size: string = "w-9 h-9 sm:w-12 sm:h-12", textSize: string = "text-xs sm:text-base") => (
    <div
      className={`${size} rounded-xl ${
        isLocked
          ? "bg-[#FF5500]/20 border-[#FF5500] text-[#FF5500]"
          : "bg-[#0d0f13]/92 border-white/[0.1] text-white hover:border-[#FF5500]/50 shadow-xl"
      } border flex items-center justify-center font-mono ${textSize} font-bold relative transition-all`}
    >
      {isLocked ? <Lock className="w-4 h-4 text-[#FF5500] animate-pulse" /> : label}
    </div>
  );

  return (
    <div className="fixed bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-2 sm:gap-3 w-full max-w-2xl px-2 sm:px-4 opacity-90 hover:opacity-100 transition-opacity">
      <div className="flex items-end justify-center gap-3 sm:gap-10 px-2 sm:px-6 py-1 sm:py-3">
        
        {/* WASD Direction */}
        <div className="flex flex-col items-center gap-1 relative">
          <span className="text-[9px] font-bold text-white/50 tracking-widest uppercase mb-1">Direction</span>
          
          {telemetry && telemetry.maxThrustToWeightRatio < 1.0 && (
            <div className="absolute -top-14 left-1/2 -translate-x-1/2 bg-rose-500/90 text-white px-3 py-1.5 rounded-lg border border-rose-400 font-bold text-[10px] uppercase tracking-widest whitespace-nowrap animate-bounce shadow-[0_0_15px_rgba(244,63,94,0.5)]">
              OVERLOADED
            </div>
          )}

          <div className={`flex flex-col items-center gap-1 ${telemetry && telemetry.maxThrustToWeightRatio < 1.0 ? 'opacity-30' : ''}`}>
            {keyBtn("W", autoMoveLocked === 'FWD')}
            <div className="flex gap-1">
              {keyBtn("A", autoMoveLocked === 'LEFT')}
              {keyBtn("S", autoMoveLocked === 'BWD')}
              {keyBtn("D", autoMoveLocked === 'RIGHT')}
            </div>
          </div>
        </div>

        {/* Throttle Up / Down */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-[9px] font-bold text-white/50 tracking-widest uppercase mb-1">Altitude</span>
          <div className="flex flex-col gap-1 items-center">
            <div className="w-14 h-9 sm:w-16 sm:h-12 rounded-xl bg-[#0d0f13]/92 border border-white/[0.1] hover:border-[#FF5500]/50 flex items-center justify-center text-white font-mono text-[9px] sm:text-[10px] font-bold shadow-xl gap-1 sm:gap-1.5 transition-all">
              <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF5500]" />
              <span>SPACE</span>
            </div>
            <div className="w-14 h-9 sm:w-16 sm:h-12 rounded-xl bg-[#0d0f13]/92 border border-white/[0.1] hover:border-white/25 flex items-center justify-center text-white font-mono text-[9px] sm:text-[10px] font-bold shadow-xl gap-1 sm:gap-1.5 transition-all">
              <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-neutral-400" />
              <span>SHIFT</span>
            </div>
          </div>
        </div>

        {/* Radar Map */}
        <div className="flex flex-col items-center gap-1 pointer-events-auto">
          <span className={`text-[9px] font-bold ${isGpsHealthy ? 'text-white/50' : 'text-rose-500'} tracking-widest uppercase mb-1`}>
            {isGpsHealthy ? 'Radar Map' : 'GPS OFFLINE'}
          </span>
          {telemetry && isGpsHealthy ? (
            <MinimapWidget telemetry={telemetry} remotePlayers={remotePlayers} onClick={onToggleMap || (() => {})} />
          ) : (
            <div 
              className="w-24 h-24 rounded-full bg-black/50 border-2 border-rose-500/30 flex flex-col items-center justify-center cursor-pointer hover:bg-rose-900/20 transition-colors shadow-[inset_0_0_20px_rgba(244,63,94,0.2)]"
              onClick={() => alert("GPS Sensor is currently OFFLINE.")}
            >
              <NavigationOff className="w-6 h-6 text-rose-500/50 mb-1" />
              <span className="text-[8px] font-bold text-rose-500/70 tracking-widest text-center px-2">SIGNAL<br/>LOST</span>
            </div>
          )}
        </div>

      </div>

      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2.5 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleRtl}
          className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 h-9 sm:h-10 rounded-lg backdrop-blur-md text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer border ${
            telemetry?.isRtlActive
              ? "bg-[#FF5500] text-white border-[#FF5500]"
              : "bg-[#0d0f13]/92 hover:bg-white/[0.08] text-white border-white/[0.1]"
          }`}
          title="Return-To-Home Fail-Safe [R]"
        >
          <Home className="w-3.5 h-3.5" /> {telemetry?.isRtlActive ? "RTL Active" : "RTL (Home)"}
        </button>
        <button
          type="button"
          onClick={onToggleScenarios}
          className="flex items-center justify-center gap-1.5 px-3.5 sm:px-5 h-9 sm:h-10 rounded-lg bg-[#FF5500] hover:bg-[#e04b00] text-white backdrop-blur-md border border-transparent text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
        >
          <Target className="w-3.5 h-3.5" /> Missions
        </button>
        <button
          type="button"
          onClick={onExit}
          className="flex items-center justify-center gap-1.5 px-3 sm:px-4 h-9 sm:h-10 rounded-lg bg-[#0d0f13]/92 hover:bg-red-950/50 text-neutral-300 hover:text-red-300 backdrop-blur-md border border-white/[0.1] hover:border-red-500/40 text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
        >
          End Simulation
        </button>
      </div>

      {telemetry?.isRtlActive && (
        <div className="flex items-center gap-2 bg-amber-500/25 text-amber-300 px-4 py-1.5 rounded-full border border-amber-400/50 text-[10px] font-mono font-bold tracking-widest uppercase animate-pulse shadow-lg backdrop-blur-md">
          <Home className="w-3.5 h-3.5 text-amber-400" />
          <span>RETURN TO HOME [{telemetry.rtlStage || "TRANSIT"}] • DIST: {telemetry.distanceFromHome}M • PRESS [R] TO ABORT</span>
        </div>
      )}

      {telemetry?.isGeoFenceWarning && !telemetry?.isGeoFenceBreached && (
        <div className="flex items-center gap-2 bg-amber-500/20 text-amber-300 px-4 py-1.5 rounded-full border border-amber-400/50 text-[10px] font-mono font-bold tracking-widest uppercase animate-pulse shadow-md">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span>GEO-FENCE PROXIMITY ADVISORY (&gt;880M FROM ORIGIN)</span>
        </div>
      )}

      {telemetry?.isGeoFenceBreached && (
        <div className="flex items-center gap-2 bg-rose-500/20 text-rose-300 px-4 py-1.5 rounded-full border border-rose-400/60 text-[10px] font-mono font-bold tracking-widest uppercase animate-bounce shadow-md">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          <span>GEO-FENCE AIRSPACE CONTAINMENT ENFORCED (1000M MAX)</span>
        </div>
      )}

      {autoMoveLocked && (
        <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-400 px-4 py-1.5 rounded-full border border-emerald-500/30 text-[10px] font-bold tracking-widest uppercase animate-pulse mt-1">
          <Lock className="w-3 h-3" />
          Auto-Navigating {autoMoveLocked}
        </div>
      )}
    </div>
  );
}
