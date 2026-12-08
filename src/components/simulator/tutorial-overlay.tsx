"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { TelemetryState } from "@/lib/simulation/types";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  X,
  Award,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  Crosshair,
  RotateCw,
  Compass,
  EyeOff,
} from "lucide-react";

interface TutorialOverlayProps {
  telemetry: TelemetryState;
  onDismiss: () => void;
}

interface CoachStep {
  id: string;
  stepNum: number;
  title: string;
  badge: string;
  instruction: string;
  keys: string[];
  successMessage: string;
}

const COACH_STEPS: CoachStep[] = [
  {
    id: "takeoff",
    stepNum: 1,
    title: "ENGINE IGNITION & LIFTOFF",
    badge: "TAKEOFF",
    instruction: "Hold SPACE (or tap CLIMB) to spin up the 4 brushless motors and ascend to 4 meters altitude.",
    keys: ["SPACE", "CLIMB"],
    successMessage: "LIFTOFF CONFIRMED! (+4.0m)",
  },
  {
    id: "hover",
    stepNum: 2,
    title: "GPS POSITION & ALTITUDE HOLD",
    badge: "HOVER LOCK",
    instruction: "Release all controls! The flight computer automatically compensates for wind and locks altitude in mid-air.",
    keys: ["HANDS OFF"],
    successMessage: "ALTITUDE & GPS LOCKED WITH ZERO DRIFT!",
  },
  {
    id: "forward",
    stepNum: 3,
    title: "FORWARD TRANSLATION & CRUISE",
    badge: "PITCH FORWARD",
    instruction: "Press W (or push the Flight Pad forward) to tilt into forward cruise across the island terrain.",
    keys: ["W"],
    successMessage: "FORWARD CRUISE VELOCITY ACHIEVED!",
  },
  {
    id: "bank_turn",
    stepNum: 4,
    title: "COORDINATED BANKING & YAW",
    badge: "TURNING DRILLS",
    instruction: "Use A / D to bank roll into turns, and Q / E to rotate your compass heading 360° toward the mountain ridges.",
    keys: ["A", "D", "Q", "E"],
    successMessage: "TURNING MANEUVER MASTERED!",
  },
  {
    id: "high_speed",
    stepNum: 5,
    title: "HIGH-SPEED SPORT CRUISE",
    badge: "SPORT SPEED",
    instruction: "Full throttle forward! Push past 40 km/h and slalom between the trees without colliding.",
    keys: ["W + SPACE"],
    successMessage: "SPORT CRUISE REACHED (40+ KM/H)!",
  },
  {
    id: "tactical_recon",
    stepNum: 6,
    title: "AVIONICS & TACTICAL RECON",
    badge: "RECON MAP",
    instruction: "Press M to open the full Tactical Island Map, or tap V to cycle camera views.",
    keys: ["M", "V"],
    successMessage: "TACTICAL AVIONICS VERIFIED!",
  },
  {
    id: "landing",
    stepNum: 7,
    title: "PRECISION HELIPAD TOUCHDOWN",
    badge: "TOUCHDOWN",
    instruction: "Navigate over any helipad and tap L (Auto-Land) or hold SHIFT/C to gently touch down on the tarmac.",
    keys: ["L", "SHIFT"],
    successMessage: "TOUCHDOWN CONFIRMED! SAFE LANDING!",
  },
];

function StepVisualIndicator({ stepId }: { stepId: string }) {
  const iconClass = "h-4 w-4 text-[#FF5500] shrink-0";
  switch (stepId) {
    case "takeoff":
      return <ArrowUp className={iconClass} />;
    case "hover":
      return <Crosshair className={iconClass} />;
    case "forward":
      return <ArrowUp className={iconClass} />;
    case "bank_turn":
      return <RotateCw className={iconClass} />;
    case "high_speed":
      return <ChevronsRight className={iconClass} />;
    case "tactical_recon":
      return <Compass className={iconClass} />;
    case "landing":
      return <ArrowDown className={iconClass} />;
    default:
      return <Sparkles className={iconClass} />;
  }
}

export function TutorialOverlay({ telemetry, onDismiss }: TutorialOverlayProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isStepSuccess, setIsStepSuccess] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const initialYawRef = useRef<number | null>(null);
  const hoverStartTimeRef = useRef<number | null>(null);

  const step = COACH_STEPS[currentStepIndex];

  const handlePermanentDismiss = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("drone_pilot_flight_coach_completed", "true");
    }
    onDismiss();
  }, [onDismiss]);

  // Initialize initial yaw for turn detection
  useEffect(() => {
    if (initialYawRef.current === null && telemetry.rotation) {
      initialYawRef.current = telemetry.rotation.yaw;
    }
  }, [telemetry.rotation]);

  // Handle auto-advancement with fading success cues
  const advanceStep = useCallback((stepIdx: number) => {
    setIsStepSuccess(true);
    const timer = setTimeout(() => {
      setIsStepSuccess(false);
      if (stepIdx + 1 < COACH_STEPS.length) {
        setCurrentStepIndex(stepIdx + 1);
      } else {
        setIsCompleted(true);
        if (typeof window !== "undefined") {
          localStorage.setItem("drone_pilot_flight_coach_completed", "true");
        }
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // Step trigger conditions
  useEffect(() => {
    if (isStepSuccess || isCompleted) return;

    // STEP 1: Takeoff to > 2.8m
    if (currentStepIndex === 0) {
      if (telemetry.altitude > 2.8) {
        advanceStep(0);
      }
    }
    // STEP 2: Hover hold for 2.2 seconds
    else if (currentStepIndex === 1) {
      const isStill = Math.abs(telemetry.verticalSpeed) < 0.35 && telemetry.groundSpeed < 1.4;
      if (isStill && telemetry.altitude > 2.0) {
        if (!hoverStartTimeRef.current) {
          hoverStartTimeRef.current = Date.now();
        } else if (Date.now() - hoverStartTimeRef.current >= 2200) {
          advanceStep(1);
        }
      } else {
        hoverStartTimeRef.current = null;
      }
    }
    // STEP 3: Forward Translation
    else if (currentStepIndex === 2) {
      if (telemetry.groundSpeed >= 3.2 || telemetry.distanceFromHome >= 16) {
        advanceStep(2);
      }
    }
    // STEP 4: Banking / Yaw rotation
    else if (currentStepIndex === 3) {
      const curYaw = telemetry.rotation?.yaw ?? 0;
      const initialYaw = initialYawRef.current ?? 0;
      const yawDelta = Math.abs(curYaw - initialYaw);
      const isBanking = Math.abs(telemetry.rotation?.roll ?? 0) > 0.12;

      if (yawDelta > 0.4 || isBanking) {
        advanceStep(3);
      }
    }
    // STEP 5: High speed sport cruise (> 10 m/s = 36 km/h)
    else if (currentStepIndex === 4) {
      if (telemetry.groundSpeed >= 9.0) {
        advanceStep(4);
      }
    }
    // STEP 6: Recon Map or Distance
    else if (currentStepIndex === 5) {
      if (telemetry.distanceFromHome > 40) {
        advanceStep(5);
      }
    }
    // STEP 7: Landing
    else if (currentStepIndex === 6) {
      if (telemetry.flightMode === "LANDED" || (telemetry.altitude < 0.4 && telemetry.groundSpeed < 0.4)) {
        advanceStep(6);
      }
    }
  }, [telemetry, currentStepIndex, isStepSuccess, isCompleted, advanceStep]);

  // Graduation Wings Banner (Transparent Tactical Glass)
  if (isCompleted) {
    return (
      <div className="fixed bottom-24 sm:bottom-20 left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4 font-mono select-none pointer-events-auto animate-in fade-in zoom-in-95 duration-400">
        <div className="bg-neutral-950/85 backdrop-blur-xl text-white border border-[#FF5500]/60 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.7)] p-4 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 via-transparent to-orange-500/10 pointer-events-none" />
          <button
            onClick={handlePermanentDismiss}
            className="absolute top-3 right-3 text-neutral-400 hover:text-white p-1 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="w-10 h-10 rounded-full bg-[#FF5500]/20 border border-[#FF5500] flex items-center justify-center mx-auto mb-2 text-[#FF5500]">
            <Award className="h-5 w-5" />
          </div>

          <div className="text-[10px] font-bold text-[#FF5500] tracking-widest uppercase">
            FLIGHT ACADEMY CERTIFIED
          </div>
          <h3 className="font-heading text-sm font-black uppercase text-white mt-0.5">
            PILOT WINGS EARNED
          </h3>
          <p className="text-[11px] text-neutral-300 mt-1 leading-relaxed">
            All 7 flight drills mastered. Cleared for unrestricted solo flight across the island.
          </p>

          <button
            onClick={handlePermanentDismiss}
            className="mt-3 px-5 py-1.5 rounded-xl bg-[#FF5500] text-black font-extrabold text-xs tracking-wider uppercase hover:bg-orange-400 active:scale-95 transition-all shadow-md cursor-pointer"
          >
            Continue Free Flight
          </button>
        </div>
      </div>
    );
  }

  // Minimized floating pill (Transparent Glass HUD)
  if (isMinimized) {
    return (
      <div className="fixed bottom-24 sm:bottom-20 left-1/2 -translate-x-1/2 z-40 font-mono select-none pointer-events-auto animate-in fade-in duration-200">
        <button
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-950/80 backdrop-blur-md border border-white/20 shadow-xl text-xs font-bold text-white hover:bg-neutral-900 active:scale-95 transition-all cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#FF5500] animate-spin" />
          <span>COACH: STEP {step.stepNum}/7</span>
          <ChevronUp className="h-3.5 w-3.5 text-neutral-400" />
        </button>
      </div>
    );
  }

  // Minimalistic Floating Guide Strip
  return (
    <div className="fixed bottom-24 sm:bottom-20 left-1/2 -translate-x-1/2 z-40 w-full max-w-lg px-4 font-sans select-none pointer-events-auto animate-in fade-in slide-in-from-bottom-3 duration-200">
      <div className="bg-[#0d0f13]/92 backdrop-blur-xl border border-white/[0.1] rounded-xl shadow-2xl px-4 py-3 text-white space-y-2.5">
        {/* Top Row: Step + Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <StepVisualIndicator stepId={step.id} />
            <span className="text-[11px] font-bold uppercase tracking-wider text-white truncate">
              {step.title}
            </span>
            <span className="text-[10px] font-mono text-neutral-500 shrink-0">
              {step.stepNum}/7
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentStepIndex === 0}
              className="text-neutral-400 hover:text-white p-1 rounded transition-colors disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Previous step"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setCurrentStepIndex((prev) => Math.min(COACH_STEPS.length - 1, prev + 1))}
              disabled={currentStepIndex === COACH_STEPS.length - 1}
              className="text-neutral-400 hover:text-white p-1 rounded transition-colors disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Next step"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setIsMinimized(true)}
              className="text-neutral-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
              title="Minimize"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handlePermanentDismiss}
              className="text-neutral-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
              title="Dismiss guide"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Instruction or Success */}
        {isStepSuccess ? (
          <div className="flex items-center gap-2.5 text-xs text-white py-0.5">
            <CheckCircle2 className="h-4 w-4 text-[#FF5500] shrink-0" />
            <span className="font-medium">{step.successMessage}</span>
          </div>
        ) : (
          <p className="text-xs text-neutral-300 leading-relaxed">
            {step.instruction}
          </p>
        )}

        {/* Bottom Row: Key Pills + Step Dots */}
        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06]">
          <div className="flex items-center gap-1.5 flex-wrap">
            {step.keys.map((k) => (
              <kbd
                key={k}
                className="px-2 py-0.5 rounded bg-white/[0.06] text-white font-mono text-[10px] font-semibold border border-white/[0.1]"
              >
                {k}
              </kbd>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {COACH_STEPS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === currentStepIndex
                    ? "w-4 bg-[#FF5500]"
                    : idx < currentStepIndex
                    ? "w-1.5 bg-white/50"
                    : "w-1.5 bg-white/15 hover:bg-white/30"
                }`}
                title={`Step ${idx + 1}: ${s.badge}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

