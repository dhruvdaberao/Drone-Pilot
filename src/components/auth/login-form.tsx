"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { validateLoginForm } from "@/lib/validation";
import { Input } from "../ui/input";
import { PasswordInput } from "../ui/password-input";
import { Button } from "../ui/button";
import { GoogleIcon } from "../ui/google-icon";
import { AuthCard } from "./auth-card";
import { getGoogleLocalLink } from "@/lib/firebase/google-local-link";
import { Mail, Lock, ArrowRight, AlertCircle, ExternalLink } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const { login, loginWithGoogle } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLocalLink, setGoogleLocalLink] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAuthError(null);
    setGoogleLocalLink(null);

    const validationErrors = validateLoginForm(email, password);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setIsSubmitting(true);

    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setAuthError(err.message);
      } else {
        setAuthError("Incorrect password or account does not exist. Please check your credentials.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setGoogleLocalLink(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      router.push("/dashboard");
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "__GOOGLE_LOCAL_LINK_REQUIRED__") {
        setGoogleLocalLink(getGoogleLocalLink() || "http://localhost:3000/login");
      } else if (err instanceof Error) {
        setAuthError(err.message);
      } else {
        setAuthError("Google authentication could not be completed.");
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <AuthCard
      heading="WELCOME, PILOT"
      subheading="Enter the flight experience."
      belowCard={
        <>
          <div className="relative flex items-center justify-center my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative bg-[#08090a] px-4 py-1 text-[10px] font-bold text-neutral-500 uppercase tracking-widest">
              OR CONTINUE WITH
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="md"
            className="w-full justify-center text-xs sm:text-sm font-semibold transition-all bg-white text-black hover:bg-neutral-200 border-none"
            onClick={handleGoogleSignIn}
            isLoading={isGoogleLoading}
            loadingText="CONNECTING..."
            leftIcon={<GoogleIcon className="h-4 w-4 shrink-0" />}
          >
            CONTINUE WITH GOOGLE
          </Button>

          {googleLocalLink && (
            <div className="mt-3 p-3 rounded-lg bg-[#0d0f13] border border-white/[0.1] text-xs text-neutral-300 text-center space-y-1.5 animate-in fade-in duration-200">
              <p>If you want to continue via Google, use this local link:</p>
              <a
                href={googleLocalLink}
                className="inline-flex items-center gap-1.5 text-[#FF5500] hover:text-white font-mono font-semibold underline break-all"
              >
                <span>{googleLocalLink}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          )}

          <div className="relative flex justify-center pt-6 pb-2">
            <p className="text-center text-xs font-bold tracking-wider uppercase text-neutral-500">
              NEW PILOT?{" "}
              <Link
                href="/signup"
                className="text-[#FF5500] hover:text-white transition-colors ml-1 focus-visible:outline-none focus-visible:underline"
              >
                CREATE AN ACCOUNT
              </Link>
            </p>
          </div>
        </>
      }
    >
      <div className="space-y-3">
        {authError && (
          <div className="flex items-start gap-2 text-xs font-medium text-red-500 py-0.5 animate-in fade-in duration-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
            <span className="leading-snug">{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} action="javascript:void(0);" className="space-y-3" noValidate>
          <Input
            id="pilot-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="pilot@dronepilot.io"
            leftIcon={<Mail className="h-4 w-4" />}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            error={errors.email}
            required
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="pilot-password"
                className="block text-[10px] font-bold text-neutral-400 tracking-widest uppercase mb-1"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-neutral-500 hover:text-[#FF5500] transition-colors focus-visible:outline-none focus-visible:underline"
              >
                Forgot?
              </Link>
            </div>
            <PasswordInput
              id="pilot-password"
              autoComplete="current-password"
              placeholder="••••••••••••"
              leftIcon={<Lock className="h-4 w-4" />}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              required
            />
          </div>

          <div className="flex items-center justify-between text-xs text-neutral-600 pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-[#FF5500] focus:ring-[#FF5500] accent-[#FF5500] cursor-pointer"
              />
              <span className="text-xs text-neutral-600">Remember this station</span>
            </label>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            className="w-full mt-1.5 font-semibold text-xs sm:text-sm"
            isLoading={isSubmitting}
            loadingText="Signing in..."
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Sign In
          </Button>
        </form>
      </div>
    </AuthCard>
  );
}
