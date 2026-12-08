"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/route-guard";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { Button } from "@/components/ui/button";
import { User, Users, ArrowRight, ArrowLeft, Shield, Globe } from "lucide-react";

function ModeSelectionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const drone = searchParams?.get("drone") || "quadcopter";

  return (
    <div className="flex-1 flex flex-col bg-[#08090a] text-white">
      {/* Step Breadcrumb */}
      <div className="w-full pt-20 border-b border-white/[0.06] bg-[#08090a]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-4 sm:gap-8 overflow-x-auto text-[11px] font-bold tracking-widest text-neutral-500">
          <span className="shrink-0 text-white">01 AIRCRAFT</span>
          <span className="shrink-0 text-neutral-700">/</span>
          <span className="shrink-0 text-white">02 CONFIGURE</span>
          <span className="shrink-0 text-neutral-700">/</span>
          <span className="text-[#FF5500] shrink-0">03 MODE</span>
          <span className="shrink-0 text-neutral-700">/</span>
          <span className="shrink-0 text-neutral-500">04 ENVIRONMENT</span>
          <span className="shrink-0 text-neutral-700">/</span>
          <span className="shrink-0 text-neutral-500">05 FLIGHT</span>
        </div>
      </div>

      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-12 pb-28 flex-1 flex flex-col justify-center">
        <div className="mb-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5500] mb-2">
            Flight Dispatch · Airframe: {drone.toUpperCase()}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight uppercase">
            Select Flight Mode
          </h1>
          <p className="text-sm text-neutral-400 mt-2 max-w-2xl">
            Choose solo simulation or join a persistent multiplayer airspace room before selecting your operating sector.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Single Player Card */}
          <div
            onClick={() => router.push(`/environment?drone=${encodeURIComponent(drone)}`)}
            className="group bg-[#0d0f13] border border-white/[0.08] hover:border-[#FF5500]/60 rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6 cursor-pointer transition-all"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                  <User className="w-5 h-5 text-[#FF5500]" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-400 px-2.5 py-1 rounded bg-white/[0.04] border border-white/[0.07]">
                  Solo Operations
                </span>
              </div>

              <div>
                <h2 className="text-xl font-bold uppercase tracking-tight text-white">
                  Single Player
                </h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-2 leading-relaxed">
                  Proceed to environment selection and fly solo with full 6-DoF physics, Flight Coach missions, fault injection, and AI Vision Landing Assist.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-neutral-400">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#08090a] border border-white/[0.06]">
                  <Shield className="w-3 h-3 text-[#FF5500]" />
                  Training Scenarios
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#08090a] border border-white/[0.06]">
                  Custom Weather & Faults
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              className="w-full cursor-pointer"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/environment?drone=${encodeURIComponent(drone)}`);
              }}
            >
              Single Player · Choose Location
            </Button>
          </div>

          {/* Multiplayer Card */}
          <div
            onClick={() => router.push(`/multiplayer?drone=${encodeURIComponent(drone)}`)}
            className="group bg-[#0d0f13] border border-white/[0.08] hover:border-[#FF5500]/60 rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6 cursor-pointer transition-all"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                  <Users className="w-5 h-5 text-[#FF5500]" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-400 px-2.5 py-1 rounded bg-white/[0.04] border border-white/[0.07]">
                  Shared Airspace
                </span>
              </div>

              <div>
                <h2 className="text-xl font-bold uppercase tracking-tight text-white">
                  Multiplayer
                </h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-2 leading-relaxed">
                  Create persistent public or password-protected private rooms, browse active rooms, share join links, and spawn at your chosen location with live squad telemetry.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-neutral-400">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#08090a] border border-white/[0.06]">
                  <Globe className="w-3 h-3 text-[#FF5500]" />
                  Public & Private Rooms
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#08090a] border border-white/[0.06]">
                  Live Map & Roster Sync
                </span>
              </div>
            </div>

            <Button
              variant="secondary"
              size="md"
              className="w-full cursor-pointer group-hover:border-[#FF5500]/40"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/multiplayer?drone=${encodeURIComponent(drone)}`);
              }}
            >
              Multiplayer · Rooms & Lobby
            </Button>
          </div>
        </div>
      </main>

      {/* Bottom Back Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 sm:p-6 bg-gradient-to-t from-[#08090a] via-[#08090a]/95 to-transparent z-40 pointer-events-none">
        <div className="max-w-5xl mx-auto flex justify-start pointer-events-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/configure?drone=${encodeURIComponent(drone)}`)}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="cursor-pointer"
          >
            Back to Configuration
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ModePage() {
  return (
    <ProtectedRoute>
      <div className="relative min-h-dvh flex flex-col bg-[#08090a] text-white">
        <DashboardHeader />
        <Suspense fallback={<div className="min-h-dvh bg-[#08090a]" />}>
          <ModeSelectionContent />
        </Suspense>
      </div>
    </ProtectedRoute>
  );
}
