"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Calendar,
  RefreshCw,
  ArrowLeft,
  ChevronRight,
  Copy,
  Check,
  Eye,
  Activity,
  UserCheck,
  UserX,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminUserDetailModal } from "@/components/admin/admin-user-detail-modal";
import { DroneIcon } from "@/components/ui/drone-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
  isActive: boolean;
}

interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  disabledUsers: number;
}

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminDashboardContent />
    </AdminGuard>
  );
}

function AdminDashboardContent() {
  const { user, getIdToken } = useAuth();
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalUsers: 0,
    activeUsers: 0,
    verifiedUsers: 0,
    unverifiedUsers: 0,
    disabledUsers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter and search states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "disabled">("all");
  const [verifiedFilter, setVerifiedFilter] = useState<"all" | "verified" | "unverified">("all");

  // User detail modal state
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

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP error ${res.status}`);
      }

      const data = await res.json();
      setUsers(data.users || []);
      if (data.metrics) setMetrics(data.metrics);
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

  const hasActiveFilters = searchQuery !== "" || statusFilter !== "all" || verifiedFilter !== "all";

  return (
    <div className="min-h-screen bg-[#08090a] text-white flex flex-col font-sans selection:bg-[#FF5500]">
      {/* Top Aerospace Command Navigation */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#0c0d0e]/95 backdrop-blur-md px-4 sm:px-8 py-3.5">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <DroneIcon invert className="h-5 w-5 transition-transform group-hover:scale-105" />
            <span className="font-sans text-sm sm:text-base font-bold tracking-widest text-white uppercase flex items-center gap-1.5">
              DRONE <span className="text-[#FF5500]">PILOT</span>
            </span>
          </Link>
          <span className="hidden sm:inline-block text-neutral-600">/</span>
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-orange-950/60 border border-orange-700/60 text-[#FF5500]">
            Admin Deck
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline-block text-xs text-neutral-400">
            Admin Station: <strong className="text-white">{user?.email}</strong>
          </span>
          <Link href="/dashboard">
            <Button
              variant="outline"
              size="sm"
              className="text-xs border-neutral-700 hover:border-neutral-500"
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            >
              Flight Hangar
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Admin Workspace Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Title & Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-white">
              User Management & Pilot Registry
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Secure administrative access control, account verification, and multi-user telemetry oversight.
            </p>
          </div>

          <Button
            onClick={() => fetchUsers()}
            variant="outline"
            size="sm"
            className="self-start sm:self-auto border-neutral-700 hover:border-neutral-500 text-xs"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#FF5500]" : ""}`} />}
          >
            Refresh Directory
          </Button>
        </div>

        {/* Global Metric Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Users */}
          <div className="bg-[#0e1014] border border-white/10 rounded-xl p-5 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                Registered Pilots
              </span>
              <Users className="w-4 h-4 text-[#FF5500]" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-white mt-2">
              {metrics.totalUsers}
            </p>
            <p className="text-[11px] text-neutral-400 mt-1">
              Total Firebase & Application Accounts
            </p>
          </div>

          {/* Card 2: Active Users */}
          <div className="bg-[#0e1014] border border-white/10 rounded-xl p-5 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                Active Pilots (7D)
              </span>
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-emerald-400 mt-2">
              {metrics.activeUsers}
            </p>
            <p className="text-[11px] text-neutral-400 mt-1">
              {metrics.totalUsers > 0
                ? `${Math.round((metrics.activeUsers / metrics.totalUsers) * 100)}% active flight rate`
                : "0% active"}
            </p>
          </div>

          {/* Card 3: Verified Users */}
          <div className="bg-[#0e1014] border border-white/10 rounded-xl p-5 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                Email Verified
              </span>
              <UserCheck className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-cyan-400 mt-2">
              {metrics.verifiedUsers}
            </p>
            <p className="text-[11px] text-neutral-400 mt-1">
              Verified identity credentials
            </p>
          </div>

          {/* Card 4: Unverified / Pending */}
          <div className="bg-[#0e1014] border border-white/10 rounded-xl p-5 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                Pending Verification
              </span>
              <UserX className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-amber-400 mt-2">
              {metrics.unverifiedUsers}
            </p>
            <p className="text-[11px] text-neutral-400 mt-1">
              Accounts awaiting confirmation
            </p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-[#0e1014] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <Input
              type="text"
              placeholder="Search by pilot name, email, or Firebase UID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-[#14161b] border-white/10 text-xs text-white placeholder:text-neutral-500"
            />
          </div>

          {/* Activity Status Dropdown */}
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-[#14161b] border border-white/10 text-neutral-300 text-xs rounded-md px-3 py-2 focus:outline-none focus:border-[#FF5500]"
            >
              <option value="all">All Activity Statuses</option>
              <option value="active">Active Pilots Only</option>
              <option value="inactive">Inactive / Dormant</option>
              <option value="disabled">Disabled Accounts</option>
            </select>

            {/* Email Verification Dropdown */}
            <select
              value={verifiedFilter}
              onChange={(e) => setVerifiedFilter(e.target.value as any)}
              className="bg-[#14161b] border border-white/10 text-neutral-300 text-xs rounded-md px-3 py-2 focus:outline-none focus:border-[#FF5500]"
            >
              <option value="all">All Verification</option>
              <option value="verified">Verified Only</option>
              <option value="unverified">Unverified Only</option>
            </select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="text-neutral-400 hover:text-white text-xs px-2"
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* User Directory Table */}
        <div className="bg-[#0e1014] border border-white/10 rounded-xl overflow-hidden shadow-xl">
          {error && (
            <div className="p-4 bg-red-950/40 border-b border-red-800 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#121419] border-b border-white/10 text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                <tr>
                  <th className="py-3 px-4">Pilot Profile</th>
                  <th className="py-3 px-4">Firebase UID</th>
                  <th className="py-3 px-4">Account Created</th>
                  <th className="py-3 px-4">Last Active</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-neutral-300">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-neutral-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <RefreshCw className="w-6 h-6 text-[#FF5500] animate-spin" />
                        <span>Querying registered pilots...</span>
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-neutral-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="w-8 h-8 text-neutral-600" />
                        <p className="font-semibold text-neutral-300">No registered pilots found</p>
                        <p className="text-[11px] text-neutral-500">
                          {hasActiveFilters
                            ? "Try clearing your search filters to view all accounts."
                            : "New pilot registrations will appear here automatically."}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((pilot) => (
                    <tr key={pilot.uid} className="hover:bg-white/[0.02] transition-colors">
                      {/* Name & Email */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-neutral-300 font-bold shrink-0">
                            {pilot.displayName?.charAt(0).toUpperCase() || "P"}
                          </div>
                          <div>
                            <p className="font-bold text-white text-xs">{pilot.displayName}</p>
                            <p className="text-[11px] text-neutral-400">{pilot.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Firebase UID */}
                      <td className="py-3 px-4 font-mono text-[11px] text-neutral-400">
                        <div className="flex items-center gap-1.5">
                          <span>{pilot.uid.length > 16 ? `${pilot.uid.slice(0, 14)}...` : pilot.uid}</span>
                          <button
                            onClick={() => handleCopyUid(pilot.uid)}
                            className="p-1 text-neutral-500 hover:text-white transition-colors"
                            title="Copy full Firebase UID"
                          >
                            {copiedUid === pilot.uid ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Account Created */}
                      <td className="py-3 px-4 text-[11px] text-neutral-400">
                        {pilot.creationTime
                          ? new Date(pilot.creationTime).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "Unknown"}
                      </td>

                      {/* Last Active */}
                      <td className="py-3 px-4 text-[11px] text-neutral-400">
                        {pilot.lastSignInTime
                          ? new Date(pilot.lastSignInTime).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "Never"}
                      </td>

                      {/* Verification Status */}
                      <td className="py-3 px-4">
                        {pilot.emailVerified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-950/60 border border-emerald-700/60 text-emerald-400">
                            <ShieldCheck className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-950/60 border border-amber-700/60 text-amber-400">
                            <ShieldAlert className="w-3 h-3" /> Unverified
                          </span>
                        )}
                      </td>

                      {/* Account Status */}
                      <td className="py-3 px-4">
                        {pilot.disabled ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-red-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                            Disabled
                          </span>
                        ) : pilot.isActive ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Active (7d)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-600" />
                            Dormant
                          </span>
                        )}
                      </td>

                      {/* Action: Inspect */}
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedUserUid(pilot.uid)}
                          className="text-xs hover:bg-[#FF5500]/10 hover:text-[#FF5500] text-neutral-300"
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

          {/* Table Footer Count */}
          <div className="px-4 py-3 border-t border-white/5 bg-[#121419] flex items-center justify-between text-xs text-neutral-500">
            <span>
              Showing <strong className="text-white">{users.length}</strong> of{" "}
              <strong className="text-white">{metrics.totalUsers}</strong> total registered accounts
            </span>
          </div>
        </div>
      </main>

      {/* User Detail Dossier Modal */}
      {selectedUserUid && (
        <AdminUserDetailModal
          uid={selectedUserUid}
          onClose={() => setSelectedUserUid(null)}
        />
      )}
    </div>
  );
}

