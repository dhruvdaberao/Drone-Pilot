"use client";

import React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { DroneIcon } from "@/components/ui/drone-icon";
import { LogOut, User, ShieldCheck, Users } from "lucide-react";

export function DashboardHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuth();

  const handleSignOut = async () => {
    try {
      await logout();
      router.push("/login");
    } catch (err) {
      console.error("Sign out error:", err);
    }
  };

  const displayName =
    user?.displayName || user?.email?.split("@")[0] || "Pilot";

  const isMultiplayerActive = pathname?.startsWith("/multiplayer");
  const isAdminActive = pathname?.startsWith("/admin");
  const isProfileActive = pathname?.startsWith("/profile");

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between bg-black/50 backdrop-blur-lg px-3 sm:px-8 py-3 border-b border-white/[0.06]">
      {/* Orange accent line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#FF5500]/50 to-transparent" />

      {/* Left: Brand + Nav Links */}
      <div className="flex items-center gap-3 sm:gap-6 min-w-0">
        <Link href="/dashboard" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
          <DroneIcon
            invert={true}
            className="h-5 w-5 sm:h-6 sm:w-6 transition-transform group-hover:scale-105 shrink-0"
          />
          <span className="text-sm sm:text-lg font-bold tracking-[0.16em] text-white uppercase whitespace-nowrap">
            DRONE <span className="text-[#FF5500]">PILOT</span>
          </span>
        </Link>

        {/* Nav Links (Multiplayer & Admin Deck) */}
        <nav className="flex items-center gap-2 sm:gap-5 text-[11px] sm:text-xs font-bold tracking-wider">
          <Link
            href="/multiplayer"
            className={`relative py-1.5 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              isMultiplayerActive
                ? "text-white"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#00FFAA] animate-pulse shrink-0" />
            <Users className="h-3.5 w-3.5 sm:hidden" />
            <span className="hidden xs:inline sm:inline">MULTIPLAYER</span>
            {isMultiplayerActive && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#FF5500]" />
            )}
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              className={`relative py-1.5 transition-colors flex items-center gap-1 whitespace-nowrap px-2 rounded border ${
                isAdminActive
                  ? "text-white bg-[#FF5500]/20 border-[#FF5500]"
                  : "text-[#FF5500] hover:text-white bg-[#FF5500]/10 border-[#FF5500]/30"
              } tracking-wider text-[10px] sm:text-[11px]`}
            >
              <ShieldCheck className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">ADMIN DECK</span>
              <span className="sm:hidden">ADMIN</span>
              {isAdminActive && (
                <span className="absolute -bottom-[5px] left-0 right-0 h-[2px] rounded-full bg-[#FF5500]" />
              )}
            </Link>
          )}
        </nav>
      </div>

      {/* Right: callsign + sign out */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <Link
          href="/profile"
          className={`relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border text-xs sm:text-sm text-neutral-400 hover:text-white font-mono tracking-wider transition-all group cursor-pointer ${
            isProfileActive
              ? "border-[#FF5500] text-white"
              : "border-white/[0.07] hover:border-[#FF5500]/50"
          }`}
          title="View Pilot Profile & Drone Fleet"
        >
          <User className="h-3.5 w-3.5 text-[#FF5500] group-hover:scale-110 transition-transform shrink-0" />
          <span className="truncate max-w-[90px] sm:max-w-none">
            <span className="text-neutral-600 group-hover:text-neutral-400 transition-colors hidden md:inline">CALL SIGN </span>
            <strong className="font-bold text-white uppercase">{displayName}</strong>
          </span>
        </Link>

        <button
          onClick={handleSignOut}
          className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold tracking-wider text-neutral-500 hover:text-white transition-colors rounded-lg hover:bg-white/[0.05] cursor-pointer"
          title="Sign Out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">SIGN OUT</span>
        </button>
      </div>
    </header>
  );
}
