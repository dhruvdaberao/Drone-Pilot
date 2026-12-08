"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Search,
  RefreshCw,
  Copy,
  Check,
  Eye,
  UserCheck,
  Plane,
  Radio,
  AlertCircle,
  Lock,
  Globe,
  Database,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminUserDetailModal } from "@/components/admin/admin-user-detail-modal";
import { Button } from "@/components/ui/button";

interface AdminUserItem {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  disabled: boolean;
  emailVerified: boolean;
  creationTime: string;
  lastSignInTime: string | null;
  providerIds: string[];
  lastSelectedDrone?: string | null;
  configCount?: number;
  totalSimulations?: number;
  lastRegionId?: string | null;
  isActive: boolean;
}

interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  disabledUsers: number;
  totalConfigs?: number;
  totalSimulations?: number;
  totalRooms?: number;
}

interface RoomSummary {
  roomCode: string;
  sessionName: string;
  selectedMap: string;
  isPrivate?: boolean;
  status: string;
  participants: Array<{ userId: string; callsign: string; droneCategory: string }>;
}

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminDashboardContent />
    </AdminGuard>
  );
}

function formatProvider(providerIds: string[] = []): string {
  if (providerIds.some((p) => p.includes("google"))) return "Google";
  if (providerIds.some((p) => p.includes("password"))) return "Email";
  return "Firebase";
}

function AdminDashboardContent() {
  const { getIdToken } = useAuth();
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalUsers: 0,
    activeUsers: 0,
    verifiedUsers: 0,
    unverifiedUsers: 0,
    disabledUsers: 0,
    totalConfigs: 0,
    totalSimulations: 0,
    totalRooms: 0,
  });
  const [directoryMode, setDirectoryMode] = useState<
    "firebase-admin" | "live-session-limited" | "mock" | null
  >(null);
  const [showDbHelp, setShowDbHelp] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "disabled">("all");
  const [verifiedFilter, setVerifiedFilter] = useState<"all" | "verified" | "unverified">("all");

  const [selectedUserUid, setSelectedUserUid] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (verifiedFilter !== "all") params.set("verified", verifiedFilter);

      const [usersRes, roomsRes] = await Promise.all([
        fetch(`/api/admin/users?${params.toString()}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        fetch("/api/multiplayer/rooms", { cache: "no-store" }).catch(() => null),
      ]);

      if (!usersRes.ok) {
        const errJson = await usersRes.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP error ${usersRes.status}`);
      }

      const data = await usersRes.json();
      setUsers(data.users || []);
      if (data.metrics) setMetrics(data.metrics);
      if (data.directoryMode) setDirectoryMode(data.directoryMode);

      if (roomsRes && roomsRes.ok) {
        const rData = await roomsRes.json().catch(() => ({}));
        setRooms(Array.isArray(rData?.rooms) ? rData.rooms : []);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load user directory.");
    } finally {
      setLoading(false);
    }
  }, [getIdToken, searchQuery, statusFilter, verifiedFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCopyUid = (uid: string) => {
    navigator.clipboard?.writeText(uid);
    setCopiedUid(uid);
    setTimeout(() => setCopiedUid(null), 2000);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setVerifiedFilter("all");
  };

  const hasActiveFilters =
    searchQuery !== "" || statusFilter !== "all" || verifiedFilter !== "all";

  return (
    <div className="min-h-dvh bg-[#08090a] text-white flex flex-col font-sans selection:bg-[#FF5500]">
      <DashboardHeader />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-white/[0.08]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5500] mb-1.5">
              Admin Deck · Operations Oversight
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-none text-white">
              Pilot Registry & Fleet
            </h1>
            <p className="text-xs text-neutral-400 mt-2">
              Real-time overview of registered pilots, configured aircraft, flight telemetry, and multiplayer rooms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {directoryMode === "live-session-limited" && (
              <button
                type="button"
                onClick={() => setShowDbHelp((v) => !v)}
                className="h-9 px-3 rounded bg-[#0d0f13] hover:bg-white/[0.05] border border-white/[0.1] text-[11px] font-medium text-neutral-300 flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Click for full historical Firebase Auth sync info"
              >
                <Database className="w-3.5 h-3.5 text-[#FF5500]" />
                <span>Registry Mode</span>
              </button>
            )}
            <Button
              onClick={() => fetchUsers()}
              variant="secondary"
              size="sm"
              className="cursor-pointer"
              leftIcon={
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#FF5500]" : ""}`}
                />
              }
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Optional Collapsible DB Info when Admin Service Account isn't configured */}
        {showDbHelp && directoryMode === "live-session-limited" && (
          <div className="p-4 rounded-xl border border-white/[0.1] bg-[#0d0f13] text-xs text-neutral-300 space-y-1.5">
            <p className="font-semibold text-white">
              Syncing All Historical Firebase Accounts
            </p>
            <p className="text-neutral-400 leading-relaxed">
              Pilots who sign in or fly on this server appear automatically below. To also pull older accounts directly from Google Firebase Auth, generate a Private Key in Firebase Console (Project Settings → Service accounts) and add it to <code className="text-white">.env.local</code>.
            </p>
          </div>
        )}

        {/* Metric Summary Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-[0.15em] text-neutral-500">
                Registered Pilots
              </span>
              <Users className="w-4 h-4 text-[#FF5500]" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-white mt-2 leading-none">
              {metrics.totalUsers}
            </p>
            <p className="text-[11px] text-neutral-500 mt-2">
              {metrics.activeUsers} active in last 7 days
            </p>
          </div>

          <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-[0.15em] text-neutral-500">
                Verified Accounts
              </span>
              <UserCheck className="w-4 h-4 text-neutral-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-white mt-2 leading-none">
              {metrics.verifiedUsers}
            </p>
            <p className="text-[11px] text-neutral-500 mt-2">
              {metrics.unverifiedUsers} pending confirmation
            </p>
          </div>

          <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-[0.15em] text-neutral-500">
                Configured Twins
              </span>
              <Plane className="w-4 h-4 text-neutral-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-white mt-2 leading-none">
              {metrics.totalConfigs ?? 0}
            </p>
            <p className="text-[11px] text-neutral-500 mt-2">
              {metrics.totalSimulations ?? 0} logged flight sessions
            </p>
          </div>

          <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-[0.15em] text-neutral-500">
                Multiplayer Rooms
              </span>
              <Radio className="w-4 h-4 text-[#FF5500]" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-white mt-2 leading-none">
              {rooms.length || metrics.totalRooms || 0}
            </p>
            <p className="text-[11px] text-neutral-500 mt-2">
              Persistent squadron rooms
            </p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              placeholder="Search by pilot name, email, or UID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg pl-10 pr-3.5 text-xs text-white placeholder:text-neutral-500 outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] text-neutral-300 text-xs rounded-lg px-3 outline-none transition-colors"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Pilots</option>
              <option value="inactive">Dormant</option>
              <option value="disabled">Disabled</option>
            </select>

            <select
              value={verifiedFilter}
              onChange={(e) => setVerifiedFilter(e.target.value as any)}
              className="h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] text-neutral-300 text-xs rounded-lg px-3 outline-none transition-colors"
            >
              <option value="all">All Verification</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="cursor-pointer"
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Pilot Directory Table */}
        <div className="bg-[#0d0f13] border border-white/[0.08] rounded-xl overflow-hidden">
          {error && (
            <div className="px-4 py-3 bg-red-950/30 border-b border-red-500/30 text-red-200 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12151b] border-b border-white/[0.08] text-[10px] uppercase font-bold tracking-[0.15em] text-neutral-400">
                <tr>
                  <th className="py-3.5 px-4">Pilot</th>
                  <th className="py-3.5 px-4">Auth</th>
                  <th className="py-3.5 px-4">Aircraft & Flights</th>
                  <th className="py-3.5 px-4">Last Active</th>
                  <th className="py-3.5 px-4">Verification</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-neutral-300">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-neutral-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <RefreshCw className="w-5 h-5 text-[#FF5500] animate-spin" />
                        <span>Loading pilot registry...</span>
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-neutral-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="w-7 h-7 text-neutral-600" />
                        <p className="font-semibold text-neutral-300">No pilots found</p>
                        <p className="text-[11px] text-neutral-500">
                          {hasActiveFilters
                            ? "Try clearing search or filter criteria."
                            : "Registered accounts will appear here."}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((pilot) => (
                    <tr key={pilot.uid} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-neutral-200 font-bold shrink-0">
                            {pilot.displayName?.charAt(0).toUpperCase() || "P"}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-white text-xs truncate">
                              {pilot.displayName}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                              <span className="truncate">{pilot.email}</span>
                              <button
                                onClick={() => handleCopyUid(pilot.uid)}
                                className="text-neutral-600 hover:text-white transition-colors cursor-pointer shrink-0"
                                title={`Copy UID (${pilot.uid})`}
                              >
                                {copiedUid === pilot.uid ? (
                                  <Check className="w-3 h-3 text-[#FF5500]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[10px] font-semibold uppercase tracking-wider text-neutral-300">
                          {formatProvider(pilot.providerIds)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-white capitalize">
                          {pilot.lastSelectedDrone || "quadcopter"}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {pilot.configCount ?? 0} configs · {pilot.totalSimulations ?? 0} flights
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-neutral-400">
                        <div>
                          {pilot.lastSignInTime
                            ? new Date(pilot.lastSignInTime).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "Never"}
                        </div>
                        <div className="text-[10px] text-neutral-600">
                          Joined{" "}
                          {pilot.creationTime
                            ? new Date(pilot.creationTime).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              })
                            : "—"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {pilot.emailVerified ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-[10px] font-semibold uppercase tracking-wider text-neutral-200">
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#FF5500]/10 border border-[#FF5500]/30 text-[10px] font-semibold uppercase tracking-wider text-[#FF5500]">
                            Pending
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {pilot.disabled ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-red-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                            Disabled
                          </span>
                        ) : pilot.isActive ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF5500]" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-500">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-600" />
                            Dormant
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedUserUid(pilot.uid)}
                          className="cursor-pointer"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-white/[0.06] bg-[#12151b] flex items-center justify-between text-xs text-neutral-500">
            <span>
              Showing <strong className="text-white">{users.length}</strong> of{" "}
              <strong className="text-white">{metrics.totalUsers}</strong> pilots
            </span>
          </div>
        </div>

        {/* Active Multiplayer Rooms Registry Overview */}
        {rooms.length > 0 && (
          <section className="bg-[#0d0f13] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#FF5500]" />
                <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-white">
                  Persistent Multiplayer Rooms ({rooms.length})
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {rooms.map((room) => (
                <div
                  key={room.roomCode}
                  className="p-3.5 rounded-lg bg-[#08090a] border border-white/[0.07] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                      {room.isPrivate ? (
                        <Lock className="w-3 h-3 text-[#FF5500] shrink-0" />
                      ) : (
                        <Globe className="w-3 h-3 text-neutral-400 shrink-0" />
                      )}
                      {room.sessionName}
                    </span>
                    <span className="text-[10px] font-mono text-[#FF5500] shrink-0">
                      {room.roomCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    {room.participants?.length || 0} active pilots · {room.selectedMap} · {room.status}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {selectedUserUid && (
        <AdminUserDetailModal
          uid={selectedUserUid}
          onClose={() => setSelectedUserUid(null)}
        />
      )}
    </div>
  );
}
