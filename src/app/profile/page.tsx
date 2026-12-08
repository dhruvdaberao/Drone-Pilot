"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/route-guard";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { DRONES, getDroneById } from "@/lib/drones";
import {
  listUserConfigurations,
  getActiveDigitalTwin,
  setActiveDigitalTwin,
  setLastSelectedDrone,
} from "@/lib/digital-twin/digital-twin-storage";
import { DIGITAL_TWIN_PRESETS } from "@/lib/digital-twin/digital-twin-presets";
import { DroneDigitalTwinConfiguration, DroneCategory } from "@/types/drone-digital-twin";
import {
  User,
  Settings2,
  Play,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ArrowUpRight,
  Info,
} from "lucide-react";

const FLEET_PLATFORMS: Array<{
  category: DroneCategory;
  description: string;
  droneModelId: string;
  badge: string;
}> = [
  {
    category: "quadcopter",
    description:
      "Agile 4-rotor tactical aircraft designed for high-precision inspection and flight dynamics training.",
    droneModelId: "aero-trainer-x4",
    badge: "Class 4A Multirotor",
  },
  {
    category: "hexacopter",
    description:
      "Radial 6-motor payload layout featuring motor-out redundancy and high-stability aerial surveying.",
    droneModelId: "skymapper-6b",
    badge: "Class 6B Survey",
  },
  {
    category: "octacopter",
    description:
      "Industrial 8-rotor heavy lifter with high torque authority for logistics and rescue payloads.",
    droneModelId: "titan-octo-8c",
    badge: "Class 8C Heavy Lift",
  },
];

export default function ProfilePage() {
  const router = useRouter();
  const {
    user,
    isEmailVerified,
    isFirebaseLive,
    updateProfile,
    updateEmailAddress,
    resetPassword,
    sendVerificationEmail,
  } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const [savedConfigs, setSavedConfigs] = useState<DroneDigitalTwinConfiguration[]>([]);
  const [activeCategory, setActiveCategory] = useState<DroneCategory>("quadcopter");

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName || user.email?.split("@")[0] || "");
    setEmail(user.email || "");

    listUserConfigurations(user.uid).then(setSavedConfigs);

    try {
      const active = getActiveDigitalTwin(user.uid);
      if (active?.identity?.category) {
        setActiveCategory(active.identity.category);
      }
    } catch {
      setActiveCategory("quadcopter");
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setFeedback({ type: "error", message: "Call sign cannot be blank." });
      return;
    }
    setIsUpdatingProfile(true);
    setFeedback(null);
    try {
      await updateProfile(displayName.trim());
      setFeedback({ type: "success", message: "Pilot call sign updated." });
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to update call sign." });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setFeedback({ type: "error", message: "Please enter a valid email address." });
      return;
    }
    if (email.trim().toLowerCase() === user?.email?.toLowerCase()) {
      setFeedback({ type: "info", message: "Email matches your current account address." });
      return;
    }

    setIsUpdatingEmail(true);
    setFeedback(null);
    try {
      const res = await updateEmailAddress(email.trim());
      setFeedback({
        type: res.verificationEmailSent ? "info" : "success",
        message: res.message,
      });
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to update email address." });
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user?.email) return;
    setIsSendingReset(true);
    setFeedback(null);
    try {
      await resetPassword(user.email);
      setFeedback({
        type: "success",
        message: `Password reset instructions sent to ${user.email}.`,
      });
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to send reset email." });
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleSendVerification = async () => {
    setIsSendingVerify(true);
    setFeedback(null);
    try {
      await sendVerificationEmail();
      setFeedback({
        type: "info",
        message: `Verification link sent to ${user?.email}.`,
      });
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to send verification link." });
    } finally {
      setIsSendingVerify(false);
    }
  };

  const handleSetActiveDrone = async (category: DroneCategory) => {
    setActiveCategory(category);
    const existing = savedConfigs.find((c) => c.identity.category === category);
    const preset =
      DIGITAL_TWIN_PRESETS.find((p) => p.identity.category === category) ||
      DIGITAL_TWIN_PRESETS[0];
    const targetConfig = existing || preset;

    setActiveDigitalTwin(user?.uid || null, targetConfig);
    await setLastSelectedDrone(user?.uid || null, category);

    setFeedback({
      type: "success",
      message: `Active aircraft switched to ${targetConfig.identity.name}.`,
    });
  };

  return (
    <ProtectedRoute>
      <div className="relative min-h-dvh w-full max-w-full flex flex-col bg-[#08090a] text-white overflow-x-hidden font-sans safe-area-pb">
        <DashboardHeader />

        <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 space-y-8">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5500] mb-1.5">
                Pilot Account · {isFirebaseLive ? "Cloud Synced" : "Local Session"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight uppercase leading-none">
                Flight Operations Profile
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push("/dashboard")}
                rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
                className="cursor-pointer"
              >
                Hangar
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => router.push(`/mode?drone=${activeCategory}`)}
                leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                className="cursor-pointer"
              >
                Launch Simulator
              </Button>
            </div>
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div
              className={`px-4 py-3 rounded-lg border bg-[#0d0f13] flex items-center gap-3 text-xs ${
                feedback.type === "error"
                  ? "border-red-500/40 text-red-200"
                  : feedback.type === "success"
                  ? "border-[#FF5500]/40 text-neutral-100"
                  : "border-white/15 text-neutral-200"
              }`}
            >
              {feedback.type === "success" && (
                <CheckCircle2 className="w-4 h-4 text-[#FF5500] shrink-0" />
              )}
              {feedback.type === "error" && (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              )}
              {feedback.type === "info" && (
                <Info className="w-4 h-4 text-neutral-400 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Two-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Pilot Identity & Account Settings */}
            <section className="lg:col-span-5 bg-[#0d0f13] border border-white/[0.08] rounded-xl p-6 space-y-6">
              {/* Pilot Identity Summary */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-[#FF5500]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-white uppercase tracking-tight truncate">
                      {displayName || "Unnamed Pilot"}
                    </h2>
                    {isEmailVerified ? (
                      <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-neutral-300 text-[10px] font-semibold uppercase tracking-wider">
                        Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendVerification}
                        disabled={isSendingVerify}
                        className="px-2 py-0.5 rounded bg-[#FF5500]/10 border border-[#FF5500]/30 text-[#FF5500] hover:bg-[#FF5500]/20 text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isSendingVerify ? "Sending..." : "Verify Email"}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-neutral-400 truncate mt-0.5">
                    {user?.email || "No email linked"}
                  </p>
                </div>
              </div>

              {/* Call Sign Update */}
              <form onSubmit={handleSaveProfile} className="space-y-2 pt-5 border-t border-white/[0.07]">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-400">
                  Pilot Call Sign
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. SKY-WARRIOR"
                    className="flex-1 min-w-0 h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3.5 text-sm font-medium text-white outline-none transition-colors"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    isLoading={isUpdatingProfile}
                    className="shrink-0 h-10 px-4 cursor-pointer"
                  >
                    Save
                  </Button>
                </div>
              </form>

              {/* Email Update */}
              <form onSubmit={handleSaveEmail} className="space-y-2 pt-5 border-t border-white/[0.07]">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-400">
                  Email Address
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pilot@example.com"
                    className="flex-1 min-w-0 h-10 bg-[#08090a] border border-white/[0.1] focus:border-[#FF5500] rounded-lg px-3.5 text-sm font-medium text-white outline-none transition-colors"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    isLoading={isUpdatingEmail}
                    className="shrink-0 h-10 px-4 cursor-pointer"
                  >
                    Update
                  </Button>
                </div>
                <p className="text-[11px] text-neutral-500">
                  A verification link is sent to the new address before switching.
                </p>
              </form>

              {/* Password Security */}
              <div className="pt-5 border-t border-white/[0.07] flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-400">
                    Password & Security
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Send a password reset link via email
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetPassword}
                  isLoading={isSendingReset}
                  leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                  className="shrink-0 cursor-pointer"
                >
                  Reset
                </Button>
              </div>
            </section>

            {/* Right Column: Configured Fleet */}
            <section className="lg:col-span-7 space-y-4">
              <div className="flex items-baseline justify-between pb-2 border-b border-white/[0.08]">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-white">
                    Configured Fleet
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Digital twin engineering presets and calibrated airframes
                  </p>
                </div>
                <span className="text-xs font-medium text-neutral-400">
                  {FLEET_PLATFORMS.length} Platforms
                </span>
              </div>

              <div className="space-y-3">
                {FLEET_PLATFORMS.map((item) => {
                  const droneModel = getDroneById(item.droneModelId) || DRONES[0];
                  const savedConfig = savedConfigs.find(
                    (c) => c.identity.category === item.category
                  );
                  const presetConfig = DIGITAL_TWIN_PRESETS.find(
                    (p) => p.identity.category === item.category
                  );
                  const effectiveConfig = savedConfig || presetConfig;
                  const isActive = activeCategory === item.category;

                  const totalMassKg =
                    effectiveConfig?.massProperties.totalMassKg ?? droneModel.baseMassKg;
                  const motorCount =
                    item.category === "octacopter"
                      ? 8
                      : item.category === "hexacopter"
                      ? 6
                      : 4;
                  const batteryCells =
                    effectiveConfig?.battery?.cellCount ?? droneModel.batteryCells;

                  return (
                    <div
                      key={item.category}
                      className={`relative rounded-xl border bg-[#0d0f13] p-5 transition-colors ${
                        isActive
                          ? "border-[#FF5500]/45"
                          : "border-white/[0.08] hover:border-white/[0.16]"
                      }`}
                    >
                      {/* Left active accent indicator matching Hangar sidebar */}
                      {isActive && (
                        <span className="absolute left-0 top-5 bottom-5 w-[3px] rounded-r-full bg-[#FF5500]" />
                      )}

                      <div className="space-y-4">
                        {/* Title + Status */}
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <h3 className="text-base font-bold uppercase tracking-tight text-white">
                                {effectiveConfig?.identity.name || droneModel.name}
                              </h3>
                              {isActive && (
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FF5500]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF5500]" />
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 mt-0.5">
                              {item.badge} · {savedConfig ? "Custom Calibrated" : "Factory Spec"}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-neutral-400 leading-relaxed">
                          {item.description}
                        </p>

                        {/* Clean Typographic Specs Strip (No nested boxes, no neon text) */}
                        <div className="grid grid-cols-3 gap-4 py-3 border-y border-white/[0.06]">
                          <div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-lg font-bold text-white leading-none">
                                {totalMassKg.toFixed(2)}
                              </span>
                              <span className="text-[11px] text-neutral-500">kg</span>
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500 mt-1 block">
                              Mass
                            </span>
                          </div>

                          <div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-lg font-bold text-white leading-none">
                                {motorCount}
                              </span>
                              <span className="text-[11px] text-neutral-500">Rotors</span>
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500 mt-1 block">
                              Propulsion
                            </span>
                          </div>

                          <div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-lg font-bold text-white leading-none">
                                {batteryCells}S
                              </span>
                              <span className="text-[11px] text-neutral-500">LiPo</span>
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500 mt-1 block">
                              Battery
                            </span>
                          </div>
                        </div>

                        {/* Proportional Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => router.push(`/configure?drone=${item.category}`)}
                            leftIcon={<Settings2 className="w-3.5 h-3.5" />}
                            className="cursor-pointer"
                          >
                            Edit Config
                          </Button>

                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => router.push(`/fly?drone=${item.category}`)}
                            leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                            className="cursor-pointer"
                          >
                            Fly Aircraft
                          </Button>

                          {!isActive && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSetActiveDrone(item.category)}
                              className="cursor-pointer"
                            >
                              Set Active
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
