"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  User,
  Copy,
  Check,
  Plane,
  BarChart3,
  History,
  Activity,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  Clock,
  Battery,
  Award,
  Layers,
  FileText,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { DroneIcon } from "../ui/drone-icon";
import { Button } from "../ui/button";

interface AdminUserDetailModalProps {
  uid: string | null;
  onClose: () => void;
}

export function AdminUserDetailModal({ uid, onClose }: AdminUserDetailModalProps) {
  const { getIdToken } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "drones" | "analytics" | "simulations" | "audit">("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (!uid) return;
    let isSubscribed = true;
    setLoading(true);
    setError(null);

    async function fetchDetails() {
      try {
        const token = await getIdToken();
        const res = await fetch(`/api/admin/users/${encodeURIComponent(uid!)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP error ${res.status}`);
        }

        const data = await res.json();
        if (isSubscribed) {
          setUserData(data);
          setLoading(false);
        }
      } catch (err: any) {
        if (isSubscribed) {
          setError(err.message || "Failed to load user details.");
          setLoading(false);
        }
      }
    }

    fetchDetails();
    return () => {
      isSubscribed = false;
    };
  }, [uid, getIdToken]);

  if (!uid) return null;

  const handleCopyUid = () => {
    if (!uid) return;
    navigator.clipboard?.writeText(uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2000);
  };

  const authUser = userData?.authUser;
  const profile = userData?.profile || {};
  const droneConfigs = userData?.droneConfigurations || [];
  const analytics = userData?.analyticsSummary || {};
  const simulations = userData?.simulationHistory || [];
  const activityLogs = userData?.activityLogs || [];
  const loginHistory = userData?.loginHistory || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[#0c0d10] border border-white/10 rounded-xl shadow-2xl flex flex-col overflow-hidden text-neutral-200 font-sans">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#121419]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FF5500]/10 border border-[#FF5500]/30 flex items-center justify-center text-[#FF5500]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide">
                  {profile.name || authUser?.displayName || "Pilot Dossier"}
                </h3>
                {authUser?.emailVerified ? (
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-700/60 text-emerald-400">
                    <ShieldCheck className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-950/60 border border-amber-700/60 text-amber-400">
                    <ShieldAlert className="w-3 h-3" /> Unverified
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-400">
                {authUser?.email || profile.email || "No email"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyUid}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono bg-white/5 hover:bg-white/10 border border-white/10 rounded text-neutral-300 transition-colors"
              title="Copy Firebase UID"
            >
              {copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUid ? "Copied UID" : uid.slice(0, 12) + "..."}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-[#0e1014] px-6 gap-2 overflow-x-auto text-xs font-medium">
          <button
            onClick={() => setActiveTab("overview")}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === "overview"
                ? "border-[#FF5500] text-white font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Overview
          </button>
          <button
            onClick={() => setActiveTab("drones")}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === "drones"
                ? "border-[#FF5500] text-white font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Plane className="w-3.5 h-3.5" />
            Drone Configs ({droneConfigs.length})
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === "analytics"
                ? "border-[#FF5500] text-white font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analytics & Progress
          </button>
          <button
            onClick={() => setActiveTab("simulations")}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === "simulations"
                ? "border-[#FF5500] text-white font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Simulations ({simulations.length})
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === "audit"
                ? "border-[#FF5500] text-white font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Activity & Security Logs
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-[#FF5500] animate-spin" />
              <p className="text-xs text-neutral-400">Loading pilot records from Firebase...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-950/30 border border-red-800 rounded-lg flex items-center gap-3 text-red-300 text-xs">
              <AlertTriangle className="w-5 h-5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* Account Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-lg bg-white/[0.03] border border-white/5">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                        Account Status
                      </span>
                      <p className="mt-1 text-sm font-bold text-white flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${authUser?.disabled ? "bg-red-500" : "bg-emerald-500"}`} />
                        {authUser?.disabled ? "Disabled / Suspended" : "Active Flight Clearance"}
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1">
                        Provider: {authUser?.providerIds?.join(", ") || "Firebase Auth"}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-white/[0.03] border border-white/5">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                        Account Registered
                      </span>
                      <p className="mt-1 text-sm font-bold text-white flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#FF5500]" />
                        {authUser?.creationTime
                          ? new Date(authUser.creationTime).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "Unknown"}
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1">
                        {authUser?.creationTime ? new Date(authUser.creationTime).toLocaleTimeString() : ""}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-white/[0.03] border border-white/5">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                        Last Active Session
                      </span>
                      <p className="mt-1 text-sm font-bold text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        {authUser?.lastSignInTime
                          ? new Date(authUser.lastSignInTime).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "Never"}
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1">
                        {authUser?.lastSignInTime ? new Date(authUser.lastSignInTime).toLocaleTimeString() : "No record"}
                      </p>
                    </div>
                  </div>

                  {/* Identification Details */}
                  <div className="bg-[#111317] border border-white/5 rounded-lg p-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-300 mb-4">
                      Security & Identification Details
                    </h4>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <dt className="text-neutral-500 text-[11px] uppercase tracking-wider">Firebase UID</dt>
                        <dd className="font-mono text-neutral-200 mt-0.5 break-all flex items-center gap-2">
                          {uid}
                          <button onClick={handleCopyUid} className="text-[#FF5500] hover:underline text-[11px]">
                            Copy
                          </button>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500 text-[11px] uppercase tracking-wider">Registered Email</dt>
                        <dd className="text-neutral-200 mt-0.5">{authUser?.email || profile.email || "N/A"}</dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500 text-[11px] uppercase tracking-wider">Active Airframe Selected</dt>
                        <dd className="text-[#FF5500] font-bold uppercase mt-0.5">
                          {profile.lastSelectedDrone || "Quadcopter (Default)"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500 text-[11px] uppercase tracking-wider">Email Verification</dt>
                        <dd className="mt-0.5">
                          {authUser?.emailVerified ? (
                            <span className="text-emerald-400 font-medium">Confirmed (Verified)</span>
                          ) : (
                            <span className="text-amber-400 font-medium">Pending Verification</span>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              )}

              {/* TAB 2: DRONE CONFIGS */}
              {activeTab === "drones" && (
                <div className="space-y-4">
                  {droneConfigs.length === 0 ? (
                    <div className="py-12 text-center text-neutral-500 text-xs">
                      No custom drone configurations saved yet for this user.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {droneConfigs.map((cfg: any, idx: number) => (
                        <div
                          key={cfg.id || idx}
                          className="bg-[#111317] border border-white/5 rounded-lg p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between border-b border-white/5 pb-2">
                            <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                              <DroneIcon className="w-4 h-4 text-[#FF5500]" invert />
                              {cfg.identity?.name || cfg.id || "Custom Airframe"}
                            </span>
                            <span className="text-[10px] uppercase font-bold text-neutral-400 px-2 py-0.5 bg-white/5 rounded">
                              {cfg.category || cfg.identity?.model || "Airframe"}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-neutral-500 text-[10px]">Total Mass:</span>
                              <p className="font-medium text-neutral-200">
                                {cfg.massProperties?.totalMassKg || 0} kg
                              </p>
                            </div>
                            <div>
                              <span className="text-neutral-500 text-[10px]">Battery:</span>
                              <p className="font-medium text-neutral-200">
                                {cfg.battery?.cellCount || 4}S ({cfg.battery?.capacityMah || 5000} mAh)
                              </p>
                            </div>
                            <div>
                              <span className="text-neutral-500 text-[10px]">Motors:</span>
                              <p className="font-medium text-neutral-200">
                                {cfg.propulsion?.motorCount || 4} Brushless
                              </p>
                            </div>
                            <div>
                              <span className="text-neutral-500 text-[10px]">Max Payload:</span>
                              <p className="font-medium text-neutral-200">
                                {cfg.massProperties?.maxPayloadKg || 0} kg
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: ANALYTICS & PROGRESS */}
              {activeTab === "analytics" && (
                <div className="space-y-6">
                  {/* KPI Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-[#111317] border border-white/5 rounded-lg p-3">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">
                        Total Simulations
                      </span>
                      <p className="text-xl font-bold text-white mt-1">
                        {analytics.totalSimulations || 0}
                      </p>
                    </div>
                    <div className="bg-[#111317] border border-white/5 rounded-lg p-3">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">
                        Flight Time
                      </span>
                      <p className="text-xl font-bold text-[#FF5500] mt-1">
                        {Math.round(((analytics.totalFlightTimeSeconds || 0) / 60) * 10) / 10} min
                      </p>
                    </div>
                    <div className="bg-[#111317] border border-white/5 rounded-lg p-3">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">
                        Landing Success Rate
                      </span>
                      <p className="text-xl font-bold text-emerald-400 mt-1">
                        {analytics.successRatePercent || 0}%
                      </p>
                    </div>
                    <div className="bg-[#111317] border border-white/5 rounded-lg p-3">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">
                        Landing Attempts
                      </span>
                      <p className="text-xl font-bold text-neutral-300 mt-1">
                        {analytics.successfulLandings || 0} / {analytics.landingAttempts || 0}
                      </p>
                    </div>
                  </div>

                  {/* Battery & Flight Performance Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#111317] border border-white/5 rounded-lg p-4 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
                        <Battery className="w-4 h-4 text-emerald-400" />
                        Battery Telemetry Summary
                      </h4>
                      <div className="space-y-1.5 text-xs text-neutral-300">
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Avg Consumed / Flight:</span>
                          <span>{analytics.batteryStats?.averageBatteryConsumedPercent || 0}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Total Energy Discharged:</span>
                          <span>{analytics.batteryStats?.totalBatteryConsumedMah || 0} mAh</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Lowest Battery Margin:</span>
                          <span>{analytics.batteryStats?.lowestRemainingPercent ?? "N/A"}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#111317] border border-white/5 rounded-lg p-4 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
                        <Award className="w-4 h-4 text-cyan-400" />
                        Flight Performance Envelope
                      </h4>
                      <div className="space-y-1.5 text-xs text-neutral-300">
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Max Altitude Reached:</span>
                          <span>{analytics.flightPerformance?.maxAltitudeM || 0} m</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Max Ground Speed:</span>
                          <span>{analytics.flightPerformance?.maxSpeedKmh || 0} km/h</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">AI Vision-Assisted Landings:</span>
                          <span className="text-emerald-400 font-bold">
                            {analytics.flightPerformance?.visionAssistedCount || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: SIMULATION HISTORY */}
              {activeTab === "simulations" && (
                <div className="space-y-4">
                  {simulations.length === 0 ? (
                    <div className="py-12 text-center text-neutral-500 text-xs">
                      No simulation records logged yet for this pilot.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-white/5 rounded-lg">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#14161b] text-neutral-400 uppercase tracking-wider text-[10px]">
                          <tr>
                            <th className="py-2.5 px-3">Date / Time</th>
                            <th className="py-2.5 px-3">Aircraft</th>
                            <th className="py-2.5 px-3">Region</th>
                            <th className="py-2.5 px-3">Duration</th>
                            <th className="py-2.5 px-3">Landing Outcome</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-neutral-300">
                          {simulations.map((sim: any, idx: number) => (
                            <tr key={sim.id || idx} className="hover:bg-white/[0.02]">
                              <td className="py-2.5 px-3 font-mono text-[11px] text-neutral-400">
                                {sim.startTime ? new Date(sim.startTime).toLocaleString() : "Unknown"}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-white">
                                {sim.droneModel || sim.droneCategory || "Quadcopter"}
                              </td>
                              <td className="py-2.5 px-3 capitalize text-neutral-400">
                                {sim.regionId || "training"}
                              </td>
                              <td className="py-2.5 px-3 font-mono">
                                {sim.durationSeconds || 0}s
                              </td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                    sim.landingOutcome === "PERFECT"
                                      ? "bg-emerald-950/70 text-emerald-400 border border-emerald-800"
                                      : sim.landingOutcome === "SMOOTH"
                                      ? "bg-green-950/70 text-green-400 border border-green-800"
                                      : sim.landingOutcome === "HARD"
                                      ? "bg-amber-950/70 text-amber-400 border border-amber-800"
                                      : "bg-red-950/70 text-red-400 border border-red-800"
                                  }`}
                                >
                                  {sim.landingOutcome || "COMPLETED"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: ACTIVITY & LOGIN AUDIT LOGS */}
              {activeTab === "audit" && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Chronological Activity Stream & Login Audits
                  </h4>

                  {activityLogs.length === 0 && loginHistory.length === 0 ? (
                    <div className="py-12 text-center text-neutral-500 text-xs">
                      No activity logs recorded.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {loginHistory.map((item: any, idx: number) => (
                        <div
                          key={`login_${item.id || idx}`}
                          className="bg-[#111317] border border-white/5 rounded-lg p-3 flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <div>
                              <p className="font-bold text-white text-xs">
                                Signed In ({item.loginMethod?.toUpperCase() || "CREDENTIALS"})
                              </p>
                              <p className="text-[11px] text-neutral-400">
                                Email Notification: {item.emailNotificationStatus || "SENT"}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-neutral-500">
                            {item.loginTimestamp ? new Date(item.loginTimestamp).toLocaleString() : ""}
                          </span>
                        </div>
                      ))}

                      {activityLogs.map((item: any, idx: number) => (
                        <div
                          key={`act_${item.id || idx}`}
                          className="bg-[#111317] border border-white/5 rounded-lg p-3 flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-2 h-2 rounded-full bg-[#FF5500]" />
                            <div>
                              <p className="font-bold text-white text-xs">{item.title || item.type}</p>
                              <p className="text-[11px] text-neutral-400">{item.details}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-neutral-500">
                            {item.timestamp ? new Date(item.timestamp).toLocaleString() : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-white/10 bg-[#121419] flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
            Close Dossier
          </Button>
        </div>
      </div>
    </div>
  );
}

