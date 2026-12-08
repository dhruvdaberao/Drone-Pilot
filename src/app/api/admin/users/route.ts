import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { verifyAdminRequest, AdminAuthError } from "@/lib/firebase/admin-auth";
import {
  isFirebaseAdminConfigured,
  getFirebaseAdminAuth,
  getFirebaseAdminFirestore,
} from "@/lib/firebase/admin";
import {
  fetchFirestoreCollectionRest,
  fetchFirestoreDocRest,
} from "@/lib/firebase/firestore-rest";
import {
  listPilotRegistryEntries,
  upsertPilotRegistryEntry,
} from "@/lib/firebase/pilot-registry";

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
  configCount?: number;
  totalSimulations?: number;
  totalFlightHours?: number;
  lastRegionId?: string | null;
  isActive: boolean;
}

export interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  disabledUsers: number;
  totalConfigs?: number;
  totalSimulations?: number;
  totalRooms?: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function readMultiplayerRoomsFile(): any[] {
  try {
    const file = path.join(process.cwd(), "data", "multiplayer-rooms.json");
    if (!fs.existsSync(file)) return [];
    const parsed = JSON.parse(fs.readFileSync(file, "utf8") || "{}");
    return Object.values(parsed);
  } catch {
    return [];
  }
}

function getMockDirectory(now: number): AdminUserListItem[] {
  return [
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
      configCount: 3,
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
      configCount: 2,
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
      configCount: 2,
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
      configCount: 1,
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
      configCount: 1,
      totalSimulations: 5,
      totalFlightHours: 0.6,
      isActive: false,
    },
  ];
}

export async function GET(req: NextRequest) {
  try {
    const adminAuth = await verifyAdminRequest(req);

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const statusFilter = searchParams.get("status") || "all";
    const verifiedFilter = searchParams.get("verified") || "all";

    const now = Date.now();
    const rooms = readMultiplayerRoomsFile();
    let usersList: AdminUserListItem[] = [];
    let directoryMode: "firebase-admin" | "live-session-limited" | "mock" = "mock";

    if (isFirebaseAdminConfigured()) {
      directoryMode = "firebase-admin";
      const auth = getFirebaseAdminAuth();
      const firestore = getFirebaseAdminFirestore();

      const listUsersResult = await auth.listUsers(1000);
      const authUsers = listUsersResult.users;

      const userDocMap = new Map<string, any>();
      try {
        const userDocsSnap = await firestore.collection("users").get();
        userDocsSnap.forEach((doc) => {
          userDocMap.set(doc.id, doc.data());
        });
      } catch (err) {
        console.warn("[Admin API] Failed to fetch firestore users collection:", err);
      }

      usersList = await Promise.all(
        authUsers.map(async (u) => {
          const firestoreData = userDocMap.get(u.uid) || {};
          const creationTime = u.metadata.creationTime || new Date().toISOString();
          const lastSignInTime = u.metadata.lastSignInTime || firestoreData.lastLoginAt || null;
          const lastSignMs = lastSignInTime ? new Date(lastSignInTime).getTime() : 0;
          const isActive = Boolean(lastSignMs && now - lastSignMs <= SEVEN_DAYS_MS);

          let configCount = 0;
          let totalSimulations = 0;
          try {
            const uRef = firestore.collection("users").doc(u.uid);
            const [acSnap, dcSnap, sessSnap, histSnap] = await Promise.all([
              uRef.collection("aircraftConfigurations").count().get(),
              uRef.collection("droneConfigurations").count().get(),
              uRef.collection("sessions").count().get(),
              uRef.collection("flightHistory").count().get(),
            ]);
            configCount = (acSnap.data()?.count || 0) + (dcSnap.data()?.count || 0);
            totalSimulations = (sessSnap.data()?.count || 0) + (histSnap.data()?.count || 0);
          } catch {}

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
            lastSelectedDrone: firestoreData.lastSelectedDrone || "quadcopter",
            configCount,
            totalSimulations,
            isActive,
          };
        })
      );
    } else if (adminAuth.verifiedVia === "firebase-rest") {
      directoryMode = "live-session-limited";
      const byUid = new Map<string, AdminUserListItem>();

      // 1. Refresh caller's live Firestore + Firebase Auth profile into pilot registry
      const [ownUserDoc, aircraftConfigs, droneConfigs, ownSessions, ownHistory, airspaceDocs] =
        await Promise.all([
          fetchFirestoreDocRest(`users/${adminAuth.uid}`, adminAuth.bearerToken),
          fetchFirestoreCollectionRest(
            `users/${adminAuth.uid}/aircraftConfigurations`,
            adminAuth.bearerToken
          ),
          fetchFirestoreCollectionRest(
            `users/${adminAuth.uid}/droneConfigurations`,
            adminAuth.bearerToken
          ),
          fetchFirestoreCollectionRest(`users/${adminAuth.uid}/sessions`, adminAuth.bearerToken),
          fetchFirestoreCollectionRest(
            `users/${adminAuth.uid}/flightHistory`,
            adminAuth.bearerToken
          ),
          fetchFirestoreCollectionRest("active_airspace", adminAuth.bearerToken),
        ]);

      const configIds = new Set([
        ...aircraftConfigs.map((c) => c.id),
        ...droneConfigs.map((c) => c.id),
      ]);
      const meta = adminAuth.firebaseUser;

      upsertPilotRegistryEntry({
        uid: adminAuth.uid,
        email: adminAuth.email,
        displayName: adminAuth.name || ownUserDoc?.name || adminAuth.email.split("@")[0],
        photoURL: meta?.photoURL || null,
        disabled: meta?.disabled ?? false,
        emailVerified: meta?.emailVerified ?? false,
        creationTime: meta?.creationTime || new Date().toISOString(),
        lastSignInTime: meta?.lastSignInTime || new Date().toISOString(),
        providerIds: meta?.providerIds || ["password"],
        lastSelectedDrone: ownUserDoc?.lastSelectedDrone || "quadcopter",
        configCount: configIds.size,
        totalSimulations: ownSessions.length + ownHistory.length,
      });

      // 2. Include every pilot registered in server pilot registry
      for (const reg of listPilotRegistryEntries()) {
        const lastMs = reg.lastSignInTime ? new Date(reg.lastSignInTime).getTime() : 0;
        byUid.set(reg.uid, {
          uid: reg.uid,
          email: reg.email,
          displayName: reg.displayName,
          photoURL: reg.photoURL,
          disabled: reg.disabled,
          emailVerified: reg.emailVerified,
          creationTime: reg.creationTime,
          lastSignInTime: reg.lastSignInTime,
          providerIds: reg.providerIds,
          lastSelectedDrone: reg.lastSelectedDrone || "quadcopter",
          configCount: reg.configCount ?? 0,
          totalSimulations: reg.totalSimulations ?? 0,
          lastRegionId: reg.lastRegionId || null,
          isActive: Boolean(lastMs && now - lastMs <= SEVEN_DAYS_MS),
        });
      }

      // 3. Merge active airspace & persistent multiplayer room participants
      for (const pilot of airspaceDocs) {
        const pid = String(pilot.ownerUid || pilot.playerId || pilot.id || "");
        if (!pid || byUid.has(pid)) continue;
        const updatedMs = typeof pilot.timestamp === "number" ? pilot.timestamp : now;
        byUid.set(pid, {
          uid: pid,
          email: pilot.email || "airspace@dronepilot.io",
          displayName: pilot.callsign || "Active Pilot",
          photoURL: null,
          disabled: false,
          emailVerified: true,
          creationTime: new Date(updatedMs).toISOString(),
          lastSignInTime: new Date(updatedMs).toISOString(),
          providerIds: ["firebase"],
          lastSelectedDrone: pilot.airframeType || pilot.droneType || "quadcopter",
          configCount: 1,
          totalSimulations: 1,
          lastRegionId: pilot.regionId || null,
          isActive: now - updatedMs <= SEVEN_DAYS_MS,
        });
      }

      for (const room of rooms) {
        for (const m of room.participants || []) {
          if (!m?.userId || byUid.has(m.userId)) continue;
          byUid.set(m.userId, {
            uid: m.userId,
            email: "squadron-member@dronepilot.io",
            displayName: m.callsign || "Pilot",
            photoURL: null,
            disabled: false,
            emailVerified: true,
            creationTime: new Date(room.createdAt || now).toISOString(),
            lastSignInTime: new Date(m.lastPing || now).toISOString(),
            providerIds: ["firebase"],
            lastSelectedDrone: m.droneCategory || "quadcopter",
            configCount: 1,
            totalSimulations: 0,
            lastRegionId: m.selectedRegion || room.selectedMap || null,
            isActive: true,
          });
        }
      }

      usersList = Array.from(byUid.values()).sort(
        (a, b) =>
          new Date(b.lastSignInTime || b.creationTime).getTime() -
          new Date(a.lastSignInTime || a.creationTime).getTime()
      );
    } else {
      directoryMode = "mock";
      usersList = getMockDirectory(now);
    }

    const metrics: AdminMetrics = {
      totalUsers: usersList.length,
      activeUsers: usersList.filter((u) => u.isActive).length,
      verifiedUsers: usersList.filter((u) => u.emailVerified).length,
      unverifiedUsers: usersList.filter((u) => !u.emailVerified).length,
      disabledUsers: usersList.filter((u) => u.disabled).length,
      totalConfigs: usersList.reduce((acc, u) => acc + (u.configCount || 0), 0),
      totalSimulations: usersList.reduce((acc, u) => acc + (u.totalSimulations || 0), 0),
      totalRooms: rooms.length,
    };

    let filtered = usersList;
    if (search) {
      filtered = filtered.filter(
        (u) =>
          u.email.toLowerCase().includes(search) ||
          u.displayName.toLowerCase().includes(search) ||
          u.uid.toLowerCase().includes(search)
      );
    }

    if (statusFilter === "active") {
      filtered = filtered.filter((u) => u.isActive && !u.disabled);
    } else if (statusFilter === "inactive") {
      filtered = filtered.filter((u) => !u.isActive && !u.disabled);
    } else if (statusFilter === "disabled") {
      filtered = filtered.filter((u) => u.disabled);
    }

    if (verifiedFilter === "verified") {
      filtered = filtered.filter((u) => u.emailVerified);
    } else if (verifiedFilter === "unverified") {
      filtered = filtered.filter((u) => !u.emailVerified);
    }

    return NextResponse.json({
      users: filtered,
      metrics,
      directoryMode,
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
