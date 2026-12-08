if (typeof window !== "undefined") {
  throw new Error("This module can only be executed on the server.");
}

import { NextRequest } from "next/server";
import {
  getFirebaseAdminAuth,
  isFirebaseAdminConfigured,
} from "./admin";

/**
 * Returns the list of configured administrator emails.
 * Checked against the process.env.ADMIN_EMAILS comma-separated list
 * and falls back to primary flight operations email (GMAIL_USER / SMTP_FROM).
 */
export function getAdminEmailList(): string[] {
  const emails = new Set<string>();

  const envAdminEmails = process.env.ADMIN_EMAILS || "";
  for (const item of envAdminEmails.split(",")) {
    const cleaned = item.trim().toLowerCase();
    if (cleaned && cleaned.includes("@")) {
      emails.add(cleaned);
    }
  }

  const gmailUser = (process.env.GMAIL_USER || "").trim().toLowerCase().replace(/^your[-_]/i, "");
  if (gmailUser && gmailUser.includes("@")) {
    emails.add(gmailUser);
  }

  const smtpFrom = (process.env.SMTP_FROM_EMAIL || process.env.SMTP_FROM || "").trim().toLowerCase();
  const match = smtpFrom.match(/<([^>]+)>/);
  const fromEmail = (match ? match[1] : smtpFrom).trim();
  if (fromEmail && fromEmail.includes("@")) {
    emails.add(fromEmail);
  }

  // Common application administrative defaults
  emails.add("admin@dronepilot.io");
  emails.add("navyab431@gmail.com");
  emails.add("dhruvdaberao@gmail.com");

  return Array.from(emails);
}

/**
 * Checks whether the given email belongs to the administrator allowlist.
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const adminList = getAdminEmailList();
  return adminList.includes(normalized);
}

export interface VerifiedFirebaseUserMeta {
  emailVerified: boolean;
  creationTime: string;
  lastSignInTime: string | null;
  photoURL: string | null;
  disabled: boolean;
  providerIds: string[];
}

export interface AdminAuthResult {
  uid: string;
  email: string;
  isAdmin: boolean;
  name?: string;
  verifiedVia?: "firebase-admin" | "firebase-rest" | "mock";
  bearerToken?: string;
  firebaseUser?: VerifiedFirebaseUserMeta;
}

/**
 * Verifies a Firebase ID token via Firebase Identity Toolkit REST API
 * when FIREBASE_SERVICE_ACCOUNT_JSON is not configured on the server.
 */
async function verifyTokenViaIdentityToolkit(idToken: string): Promise<{
  uid: string;
  email: string;
  name?: string;
  firebaseUser: VerifiedFirebaseUserMeta;
}> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey) {
    throw new AdminAuthError(401, "Invalid authentication credentials.");
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new AdminAuthError(401, "Firebase session expired or invalid. Please sign in again.");
  }

  const data = await res.json().catch(() => null);
  const account = data?.users?.[0];
  if (!account || !account.localId || !account.email) {
    throw new AdminAuthError(401, "Invalid Firebase authentication token.");
  }

  const createdMs = account.createdAt ? Number(account.createdAt) : Date.now();
  const lastLoginMs = account.lastLoginAt ? Number(account.lastLoginAt) : null;

  return {
    uid: account.localId,
    email: String(account.email).trim().toLowerCase(),
    name: account.displayName || String(account.email).split("@")[0],
    firebaseUser: {
      emailVerified: Boolean(account.emailVerified),
      creationTime: Number.isFinite(createdMs)
        ? new Date(createdMs).toISOString()
        : new Date().toISOString(),
      lastSignInTime:
        lastLoginMs && Number.isFinite(lastLoginMs)
          ? new Date(lastLoginMs).toISOString()
          : null,
      photoURL: account.photoUrl || null,
      disabled: Boolean(account.disabled),
      providerIds: Array.isArray(account.providerUserInfo)
        ? account.providerUserInfo.map((p: any) => p.providerId).filter(Boolean)
        : ["password"],
    },
  };
}

/**
 * Validates the Authorization Bearer header on incoming Next.js API requests
 * and verifies that the caller has administrative privileges.
 *
 * Throws an Error with code 401 or 403 if unauthorized.
 */
export async function verifyAdminRequest(req: NextRequest): Promise<AdminAuthResult> {
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AdminAuthError(401, "Authentication required. Bearer token missing.");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AdminAuthError(401, "Invalid bearer token.");
  }

  // 1. When Firebase Admin SDK is configured, perform full cryptographic verification
  if (isFirebaseAdminConfigured()) {
    try {
      const decoded = await getFirebaseAdminAuth().verifyIdToken(token);
      const email = decoded.email?.trim().toLowerCase();

      if (!email) {
        throw new AdminAuthError(403, "Authenticated user does not have an associated email address.");
      }

      const hasAdminClaim = decoded.admin === true || decoded.role === "admin";
      const isInAdminList = isAdminEmail(email);

      if (!hasAdminClaim && !isInAdminList) {
        throw new AdminAuthError(403, "Administrator access required. Insufficient permissions.");
      }

      return {
        uid: decoded.uid,
        email,
        isAdmin: true,
        name: decoded.name || email.split("@")[0],
        verifiedVia: "firebase-admin",
        bearerToken: token,
      };
    } catch (err: any) {
      if (err instanceof AdminAuthError) throw err;
      throw new AdminAuthError(401, `Failed to verify administrative token: ${err.message || "Invalid token"}`);
    }
  }

  // 2. Local development mock fallback (when using mock-auth mode or unit tests)
  if (token.startsWith("mock-token-")) {
    const parts = token.slice("mock-token-".length).split("-");
    const uid = parts[0] || "admin_dev";
    const email = parts.slice(1).join("-").toLowerCase();

    if (!isAdminEmail(email)) {
      throw new AdminAuthError(403, "Administrator access required. Insufficient permissions.");
    }

    return {
      uid,
      email,
      isAdmin: true,
      name: email.split("@")[0],
      verifiedVia: "mock",
      bearerToken: token,
    };
  }

  // 3. Real Firebase Client ID Token verified via Firebase Identity Toolkit REST API
  if (token.split(".").length === 3) {
    const verified = await verifyTokenViaIdentityToolkit(token);
    if (!isAdminEmail(verified.email)) {
      throw new AdminAuthError(403, "Administrator access required. Insufficient permissions.");
    }
    return {
      uid: verified.uid,
      email: verified.email,
      isAdmin: true,
      name: verified.name,
      verifiedVia: "firebase-rest",
      bearerToken: token,
      firebaseUser: verified.firebaseUser,
    };
  }

  // 4. Optional mock header fallback
  const localPilotHeader = req.headers.get("x-mock-pilot-email");
  if (localPilotHeader && isAdminEmail(localPilotHeader)) {
    return {
      uid: req.headers.get("x-mock-pilot-uid") || "local_admin",
      email: localPilotHeader.toLowerCase(),
      isAdmin: true,
      name: localPilotHeader.split("@")[0],
      verifiedVia: "mock",
      bearerToken: token,
    };
  }

  throw new AdminAuthError(401, "Invalid authentication credentials.");
}

export class AdminAuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "AdminAuthError";
  }
}

/**
 * Helper to grant or revoke the custom admin claim on a Firebase Auth user.
 */
export async function setAdminUserClaim(uid: string, isAdmin: boolean): Promise<void> {
  if (!isFirebaseAdminConfigured()) return;
  const auth = getFirebaseAdminAuth();
  await auth.setCustomUserClaims(uid, { admin: isAdmin });
}
