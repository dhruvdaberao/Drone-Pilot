import { NextRequest, NextResponse } from "next/server";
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
import { loadPilotRegistry } from "@/lib/firebase/pilot-registry";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  try {
    // 1. Enforce strict server-side RBAC
    const adminAuth = await verifyAdminRequest(req);

    const { uid } = await context.params;
    const cleanUid = (uid || "").trim();

    if (!cleanUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
      return NextResponse.json({ error: "Invalid user UID." }, { status: 400 });
    }

    if (isFirebaseAdminConfigured()) {
      const auth = getFirebaseAdminAuth();
      const firestore = getFirebaseAdminFirestore();

      let authUser: any = null;
      try {
        const u = await auth.getUser(cleanUid);
        authUser = {
          uid: u.uid,
          email: u.email,
          displayName: u.displayName,
          photoURL: u.photoURL,
          disabled: u.disabled,
          emailVerified: u.emailVerified,
          creationTime: u.metadata.creationTime,
          lastSignInTime: u.metadata.lastSignInTime,
          providerIds: u.providerData.map((p) => p.providerId),
        };
      } catch (err: any) {
        if (err.code !== "auth/user-not-found") {
          console.warn(`[Admin User Detail] Failed to get Auth user ${cleanUid}:`, err);
        }
      }

      const userRef = firestore.collection("users").doc(cleanUid);
      const userDocSnap = await userRef.get().catch(() => null);
      const profileDocSnap = await userRef.collection("profile").doc("main").get().catch(() => null);

      const [
        configsSnap,
        legacyConfigsSnap,
        analyticsSnap,
        simHistorySnap,
        flightSessionsSnap,
        legacySessionsSnap,
        activityLogsSnap,
        loginHistorySnap,
        prefsSnap,
      ] = await Promise.all([
        userRef.collection("droneConfigurations").limit(20).get().catch(() => null),
        userRef.collection("aircraftConfigurations").limit(20).get().catch(() => null),
        userRef.collection("analytics").doc("summary").get().catch(() => null),
        userRef.collection("simulationHistory").orderBy("startTime", "desc").limit(50).get().catch(() => null),
        userRef.collection("flightSessions").orderBy("startTime", "desc").limit(50).get().catch(() => null),
        userRef.collection("sessions").limit(50).get().catch(() => null),
        userRef.collection("activityLogs").orderBy("timestamp", "desc").limit(50).get().catch(() => null),
        userRef.collection("loginHistory").orderBy("loginTimestamp", "desc").limit(50).get().catch(() => null),
        userRef.collection("dashboardPreferences").doc("main").get().catch(() => null),
      ]);

      const mergedConfigsMap = new Map<string, any>();
      legacyConfigsSnap?.docs.forEach((doc) => {
        mergedConfigsMap.set(doc.id, { id: doc.id, ...doc.data() });
      });
      configsSnap?.docs.forEach((doc) => {
        mergedConfigsMap.set(doc.id, { id: doc.id, ...doc.data() });
      });
      const droneConfigurations = Array.from(mergedConfigsMap.values());
      const analyticsSummary = analyticsSnap && analyticsSnap.exists ? analyticsSnap.data() : null;
      const simulationHistory = simHistorySnap
        ? simHistorySnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
        : [];
      const flightSessions = [
        ...(flightSessionsSnap ? flightSessionsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })) : []),
        ...(legacySessionsSnap ? legacySessionsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })) : []),
      ];
      const activityLogs = activityLogsSnap
        ? activityLogsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
        : [];
      const loginHistory = loginHistorySnap
        ? loginHistorySnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
        : [];
      const dashboardPreferences = prefsSnap && prefsSnap.exists ? prefsSnap.data() : null;

      const profile = {
        ...(userDocSnap && userDocSnap.exists ? userDocSnap.data() : {}),
        ...(profileDocSnap && profileDocSnap.exists ? profileDocSnap.data() : {}),
      };

      return NextResponse.json({
        uid: cleanUid,
        authUser,
        profile,
        droneConfigurations,
        analyticsSummary,
        simulationHistory,
        flightSessions,
        activityLogs,
        loginHistory,
        dashboardPreferences,
      });
    }

    // Live Firebase client session inspecting own dossier via Firestore REST
    if (adminAuth.verifiedVia === "firebase-rest" && cleanUid === adminAuth.uid) {
      const [userDoc, aircraftConfigs, droneConfigs, sessions, flightHistory] = await Promise.all([
        fetchFirestoreDocRest(`users/${cleanUid}`, adminAuth.bearerToken),
        fetchFirestoreCollectionRest(`users/${cleanUid}/aircraftConfigurations`, adminAuth.bearerToken),
        fetchFirestoreCollectionRest(`users/${cleanUid}/droneConfigurations`, adminAuth.bearerToken),
        fetchFirestoreCollectionRest(`users/${cleanUid}/sessions`, adminAuth.bearerToken),
        fetchFirestoreCollectionRest(`users/${cleanUid}/flightHistory`, adminAuth.bearerToken),
      ]);

      const mergedConfigsMap = new Map<string, any>();
      aircraftConfigs.forEach((doc) => mergedConfigsMap.set(doc.id, doc));
      droneConfigs.forEach((doc) => mergedConfigsMap.set(doc.id, doc));

      const meta = adminAuth.firebaseUser;
      return NextResponse.json({
        uid: cleanUid,
        authUser: {
          uid: cleanUid,
          email: adminAuth.email,
          displayName: adminAuth.name || userDoc?.name || adminAuth.email.split("@")[0],
          photoURL: meta?.photoURL || null,
          disabled: meta?.disabled ?? false,
          emailVerified: meta?.emailVerified ?? false,
          creationTime: meta?.creationTime || new Date().toISOString(),
          lastSignInTime: meta?.lastSignInTime || null,
          providerIds: meta?.providerIds || ["password"],
        },
        profile: {
          uid: cleanUid,
          name: adminAuth.name || userDoc?.name || adminAuth.email.split("@")[0],
          email: adminAuth.email,
          lastSelectedDrone: userDoc?.lastSelectedDrone || "quadcopter",
          ...(userDoc || {}),
        },
        droneConfigurations: Array.from(mergedConfigsMap.values()),
        analyticsSummary: {
          totalSimulations: sessions.length || flightHistory.length,
        },
        simulationHistory: flightHistory,
        flightSessions: sessions,
        activityLogs: [],
        loginHistory: meta?.lastSignInTime
          ? [
              {
                id: "latest_signin",
                loginMethod: meta.providerIds?.[0] || "firebase",
                loginTimestamp: new Date(meta.lastSignInTime).getTime(),
                emailNotificationStatus: meta.emailVerified ? "VERIFIED" : "PENDING",
              },
            ]
          : [],
        dashboardPreferences: {
          lastSelectedDrone: userDoc?.lastSelectedDrone || "quadcopter",
        },
      });
    }

    // Return stored pilot registry dossier if another live pilot was indexed on this server
    const regEntry = loadPilotRegistry()[cleanUid];
    if (regEntry) {
      return NextResponse.json({
        uid: cleanUid,
        authUser: {
          uid: regEntry.uid,
          email: regEntry.email,
          displayName: regEntry.displayName,
          photoURL: regEntry.photoURL,
          disabled: regEntry.disabled,
          emailVerified: regEntry.emailVerified,
          creationTime: regEntry.creationTime,
          lastSignInTime: regEntry.lastSignInTime,
          providerIds: regEntry.providerIds,
        },
        profile: {
          uid: regEntry.uid,
          name: regEntry.displayName,
          email: regEntry.email,
          lastSelectedDrone: regEntry.lastSelectedDrone || "quadcopter",
          createdAt: regEntry.creationTime,
        },
        droneConfigurations: [],
        analyticsSummary: {
          totalSimulations: regEntry.totalSimulations || 0,
        },
        simulationHistory: [],
        flightSessions: [],
        activityLogs: [],
        loginHistory: regEntry.lastSignInTime
          ? [
              {
                id: "latest_signin",
                loginMethod: regEntry.providerIds?.[0] || "firebase",
                loginTimestamp: new Date(regEntry.lastSignInTime).getTime(),
                emailNotificationStatus: regEntry.emailVerified ? "VERIFIED" : "PENDING",
              },
            ]
          : [],
        dashboardPreferences: {
          lastSelectedDrone: regEntry.lastSelectedDrone || "quadcopter",
        },
      });
    }

    // Local / mock development fallback details (used by mock mode & unit tests)
    const mockCreated = new Date(Date.now() - 7 * 86400000).toISOString();
    return NextResponse.json({
      uid: cleanUid,
      authUser: {
        uid: cleanUid,
        email: cleanUid.includes("navya")
          ? "navyab431@gmail.com"
          : cleanUid.includes("varsha")
          ? "varsha.pilot@dronepilot.io"
          : `${cleanUid}@dronepilot.io`,
        displayName: cleanUid.includes("navya")
          ? "B Navya (Flight Commander)"
          : cleanUid.includes("varsha")
          ? "Pilot Varsha"
          : "Pilot Cadet",
        photoURL: null,
        disabled: false,
        emailVerified: true,
        creationTime: mockCreated,
        lastSignInTime: new Date(Date.now() - 3600000).toISOString(),
        providerIds: ["google.com"],
      },
      profile: {
        uid: cleanUid,
        name: cleanUid.includes("navya") ? "B Navya" : "Pilot Cadet",
        email: cleanUid.includes("navya") ? "navyab431@gmail.com" : `${cleanUid}@dronepilot.io`,
        lastSelectedDrone: "quadcopter",
        createdAt: mockCreated,
      },
      droneConfigurations: [
        {
          id: "quadcopter",
          category: "quadcopter",
          identity: { name: "AeroTrainer X4", model: "quadcopter" },
          massProperties: { totalMassKg: 2.55 },
          battery: { cellCount: 4, capacityMah: 5000, chemistry: "LiPo" },
          propulsion: { motorCount: 4 },
        },
      ],
      analyticsSummary: {
        totalSimulations: 10,
        totalFlightTimeSeconds: 450,
        landingAttempts: 10,
        successfulLandings: 8,
        failedLandings: 2,
        successRatePercent: 80,
        batteryStats: {
          totalBatteryConsumedPercent: 120,
          averageBatteryConsumedPercent: 12,
          totalBatteryConsumedMah: 6000,
          averageRemainingPercent: 88,
          lowestRemainingPercent: 75,
        },
        flightPerformance: {
          maxAltitudeM: 45.2,
          maxSpeedKmh: 42.1,
          averageSpeedKmh: 22.4,
          totalDistanceM: 840,
          averageSinkRateMps: 0.42,
          visionAssistedCount: 6,
        },
      },
      simulationHistory: [
        {
          id: "sim_1",
          simulationId: "sim_1",
          flightRunId: "run_101",
          startTime: Date.now() - 1800000,
          endTime: Date.now() - 1750000,
          durationSeconds: 50,
          droneModel: "AeroTrainer X4",
          droneCategory: "quadcopter",
          regionId: "training",
          landingOutcome: "PERFECT",
          simulationResults: { landingOutcome: "PERFECT", sinkRateMps: 0.28, accuracyErrorM: 0.12 },
        },
      ],
      flightSessions: [],
      activityLogs: [
        {
          id: "act_1",
          type: "LOGIN",
          title: "Pilot Authentication",
          details: "Signed into DronePilot via Google OAuth",
          timestamp: Date.now() - 3600000,
        },
      ],
      loginHistory: [
        {
          id: "log_1",
          loginMethod: "google",
          loginTimestamp: Date.now() - 3600000,
          emailNotificationStatus: "SENT",
        },
      ],
      dashboardPreferences: {
        lastSelectedDashboard: "hangar",
        lastSelectedDrone: "quadcopter",
        selectedCharts: {
          flightHoursTrend: true,
          landingOutcomeBreakdown: true,
          batteryUsage: true,
          challengeProgress: true,
        },
      },
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(`[Admin API /users/${context}] Unexpected error:`, err);
    return NextResponse.json(
      { error: "Failed to retrieve user telemetry records." },
      { status: 500 }
    );
  }
}
