"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { ShieldAlert, ArrowLeft, Loader2, Lock } from "lucide-react";
import { DroneIcon } from "../ui/drone-icon";
import { Button } from "../ui/button";

interface AdminGuardProps {
  children: React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const router = useRouter();
  const { user, loading: authLoading, isAdmin, getIdToken } = useAuth();
  const [checkingServer, setCheckingServer] = useState(true);
  const [isServerAdmin, setIsServerAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    async function verify() {
      if (authLoading) return;
      if (!user) {
        setCheckingServer(false);
        setIsServerAdmin(false);
        return;
      }

      try {
        const token = await getIdToken();
        if (!token) {
          if (active) {
            setIsServerAdmin(false);
            setCheckingServer(false);
          }
          return;
        }

        const res = await fetch("/api/admin/check", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (active) {
          if (res.ok) {
            const data = await res.json();
            setIsServerAdmin(Boolean(data?.isAdmin));
          } else {
            setIsServerAdmin(false);
          }
          setCheckingServer(false);
        }
      } catch {
        if (active) {
          setIsServerAdmin(false);
          setCheckingServer(false);
        }
      }
    }

    verify();
    return () => {
      active = false;
    };
  }, [user, authLoading, getIdToken]);

  if (authLoading || checkingServer) {
    return (
      <div className="min-h-screen bg-[#08090a] text-white flex flex-col items-center justify-center p-4">
        <div className="relative flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border border-[#FF5500]/30 border-t-[#FF5500] animate-spin" />
            <DroneIcon className="w-8 h-8 text-[#FF5500] absolute inset-0 m-auto" invert />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wider uppercase text-neutral-200">
              Verifying Flight Command Authorization
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Validating administrator security credentials and role-based access controls...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Not logged in or not an admin
  if (!user || (!isAdmin && !isServerAdmin)) {
    return (
      <div className="min-h-screen bg-[#08090a] text-white flex flex-col items-center justify-center p-6 selection:bg-[#FF5500]">
        <div className="w-full max-w-md bg-[#0e1014] border border-red-500/20 rounded-xl p-8 shadow-2xl relative overflow-hidden text-center">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-orange-500 to-red-600" />
          
          <div className="mx-auto w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-5 text-red-500">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <span className="inline-block px-2.5 py-1 text-[10px] font-bold tracking-widest uppercase bg-red-950/50 border border-red-800 text-red-400 rounded mb-3">
            Restricted Airspace
          </span>

          <h2 className="text-xl font-bold uppercase tracking-wider text-white mb-2">
            Administrator Access Required
          </h2>

          <p className="text-xs text-neutral-400 leading-relaxed mb-6">
            The DronePilot Administration Deck is restricted to authorized flight directors.
            {user ? (
              <> Current account <strong className="text-neutral-200">{user.email}</strong> is not granted administrative clearance.</>
            ) : (
              <> Please sign in with an authorized administrative account to continue.</>
            )}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                className="w-full border-neutral-700 hover:border-neutral-500 text-xs"
                leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
              >
                Return to Hangar
              </Button>
            </Link>

            {!user && (
              <Link href="/" className="w-full sm:w-auto">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full text-xs"
                  leftIcon={<Lock className="w-3.5 h-3.5" />}
                >
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

