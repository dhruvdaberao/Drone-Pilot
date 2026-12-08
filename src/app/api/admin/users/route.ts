import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest, AdminAuthError } from "@/lib/firebase/admin-auth";
import {
  isFirebaseAdminConfigured,
  getFirebaseAdminAuth,
  getFirebaseAdminFirestore,
} from "@/lib/firebase/admin";

export const runtime = "nodejs";

export interface AdminUserListItem {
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
  totalSimulations?: number;
  totalFlightHours?: number;
  isActive: boolean;
}

export interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  disabledUsers: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  try {
    // 1. Enforce strict server-side RBAC
    await verifyAdminRequest(req);

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const statusFilter = searchParams.get("status") || "all"; // all | active | inactive | disabled
    const verifiedFilter = searchParams.get("verified") || "all"; // all | verified | unverified

    const now = Date.now();
    let usersList: AdminUserListItem[] = [];

    if (isFirebaseAdminConfigured()) {
      const auth = getFirebaseAdminAuth();
      const firestore = getFirebaseAdminFirestore();

      // Retrieve users from Firebase Authentication
      const listUsersResult = await auth.listUsers(1000);
      const authUsers = listUsersResult.users;

      // Batch read Firestore user root documents to enrich metadata
      const userDocMap = new Map<string, any>();
      try {
        const userDocsSnap = await firestore.collection("users").get();
        userDocsSnap.forEach((doc) => {
          userDocMap.set(doc.id, doc.data());
        });
      } catch (err) {
        console.warn("[Admin API] Failed to fetch firestore users collection:", err);
      }

      usersList = authUsers.map((u) => {
        const firestoreData = userDocMap.get(u.uid) || {};
        const creationTime = u.metadata.creationTime || new Date().toISOString();
        const lastSignInTime = u.metadata.lastSignInTime || firestoreData.lastLoginAt || null;

        let lastSignMs = 0;
        if (lastSignInTime) {
          lastSignMs = new Date(lastSignInTime).getTime();
        }

        const isActive = Boolean(lastSignMs && (now - lastSignMs) <= SEVEN_DAYS_MS);

        return {
          uid: u.uid,
          email: u.email || "no-email@dronepilot.io",
          displayName: u.displayName || firestoreData.name || u.email?.split("@")[0] || "Pilot",
          photoURL: u.photoURL || null,
          disabled: u.disabled,
          emailVerified: u.emailVerified,
          creationTime,
          lastSignInTime,
          providerIds: u.providerData.map((p) => p.providerId),
          lastSelectedDrone: firestoreData.lastSelectedDrone || null,
          isActive,
        };
      });
    } else {
      // Local development fallback mock list
      usersList = [
        {
          uid: "usr_navya_431",
          email: "navyab431@gmail.com",
          displayName: "B Navya (Flight Commander)",
          photoURL: null,
          disabled: false,
          emailVerified: true,
          creationTime: new Date(now - 14 * 86400000).toISOString(),
          lastSignInTime: new Date(now - 30 * 60000).toISOString(),
          providerIds: ["google.com"],
          lastSelectedDrone: "quadcopter",
          totalSimulations: 24,
          totalFlightHours: 3.2,
          isActive: true,
        },
        {
          uid: "usr_varsha_1388",
          email: "varsha.pilot@dronepilot.io",
          displayName: "Pilot Varsha",
          photoURL: null,
          disabled: false,
          emailVerified: true,
          creationTime: new Date(now - 10 * 86400000).toISOString(),
          lastSignInTime: new Date(now - 2 * 86400000).toISOString(),
          providerIds: ["password"],
          lastSelectedDrone: "hexacopter",
          totalSimulations: 18,
          totalFlightHours: 2.1,
          isActive: true,
        },
        {
          uid: "usr_jasmine_444",
          email: "jasminelilly444@gmail.com",
          displayName: "Pilot Jasmine",
          photoURL: null,
          disabled: false,
          emailVerified: true,
          creationTime: new Date(now - 5 * 86400000).toISOString(),
          lastSignInTime: new Date(now - 1 * 86400000).toISOString(),
          providerIds: ["google.com"],
          lastSelectedDrone: "octacopter",
          totalSimulations: 12,
          totalFlightHours: 1.5,
          isActive: true,
        },
        {
          uid: "usr_hima_8904",
          email: "himavarshini8904@gmail.com",
          displayName: "Himavarshini",
          photoURL: null,
          disabled: false,
          emailVerified: false,
          creationTime: new Date(now - 2 * 86400000).toISOString(),
          lastSignInTime: null,
          providerIds: ["google.com"],
          lastSelectedDrone: "quadcopter",
          totalSimulations: 0,
          totalFlightHours: 0,
          isActive: false,
        },
        {
          uid: "usr_sivani_sri",
          email: "nsivanisri@gmail.com",
          displayName: "Sivani Sri.N",
          photoURL: null,
          disabled: false,
          emailVerified: true,
          creationTime: new Date(now - 20 * 86400000).toISOString(),
          lastSignInTime: new Date(now - 15 * 86400000).toISOString(),
          providerIds: ["google.com"],
          lastSelectedDrone: "quadcopter",
          totalSimulations: 5,
          totalFlightHours: 0.6,
          isActive: false,
        },
      ];
    }

    // Compute aggregate metrics before filtering
    const metrics: AdminMetrics = {
      totalUsers: usersList.length,
      activeUsers: usersList.filter((u) => u.isActive).length,
      verifiedUsers: usersList.filter((u) => u.emailVerified).length,
      unverifiedUsers: usersList.filter((u) => !u.emailVerified).length,
      disabledUsers: usersList.filter((u) => u.disabled).length,
    };

    // Apply search filter
    let filtered = usersList;
    if (search) {
      filtered = filtered.filter(
        (u) =>
          u.email.toLowerCase().includes(search) ||
          u.displayName.toLowerCase().includes(search) ||
          u.uid.toLowerCase().includes(search)
      );
    }

    // Apply status filter
    if (statusFilter === "active") {
      filtered = filtered.filter((u) => u.isActive && !u.disabled);
    } else if (statusFilter === "inactive") {
      filtered = filtered.filter((u) => !u.isActive && !u.disabled);
    } else if (statusFilter === "disabled") {
      filtered = filtered.filter((u) => u.disabled);
    }

    // Apply verification filter
    if (verifiedFilter === "verified") {
      filtered = filtered.filter((u) => u.emailVerified);
    } else if (verifiedFilter === "unverified") {
      filtered = filtered.filter((u) => !u.emailVerified);
    }

    return NextResponse.json({
      users: filtered,
      metrics,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[Admin API /users] Unexpected error:", err);
    return NextResponse.json(
      { error: "Failed to retrieve user directory." },
      { status: 500 }
    );
  }
}

