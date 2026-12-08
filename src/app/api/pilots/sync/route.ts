import { NextRequest, NextResponse } from "next/server";
import { isFirebaseAdminConfigured, getFirebaseAdminAuth } from "@/lib/firebase/admin";
import {
  fetchFirestoreCollectionRest,
  fetchFirestoreDocRest,
} from "@/lib/firebase/firestore-rest";
import { upsertPilotRegistryEntry } from "@/lib/firebase/pilot-registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Missing token" }, { status: 401 });
    }
    const token = authHeader.slice(7).trim();
    if (!token || token.startsWith("mock-token-")) {
      return NextResponse.json({ skipped: true });
    }

    let uid = "";
    let email = "";
    let displayName = "";
    let emailVerified = false;
    let creationTime = new Date().toISOString();
    let lastSignInTime: string | null = new Date().toISOString();
    let photoURL: string | null = null;
    let disabled = false;
    let providerIds: string[] = ["password"];

    if (isFirebaseAdminConfigured()) {
      const decoded = await getFirebaseAdminAuth().verifyIdToken(token);
      const userRecord = await getFirebaseAdminAuth().getUser(decoded.uid);
      uid = userRecord.uid;
      email = userRecord.email || "";
      displayName = userRecord.displayName || email.split("@")[0] || "Pilot";
      emailVerified = userRecord.emailVerified;
      creationTime = userRecord.metadata.creationTime || creationTime;
      lastSignInTime = userRecord.metadata.lastSignInTime || lastSignInTime;
      photoURL = userRecord.photoURL || null;
      disabled = userRecord.disabled;
      providerIds = userRecord.providerData.map((p) => p.providerId);
    } else {
      const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
      if (!apiKey) return NextResponse.json({ skipped: true });

      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken: token }),
          cache: "no-store",
        }
      );
      if (!lookupRes.ok) {
        return NextResponse.json({ error: "Invalid Firebase token" }, { status: 401 });
      }
      const lookupData = await lookupRes.json();
      const account = lookupData?.users?.[0];
      if (!account?.localId) {
        return NextResponse.json({ error: "User not found" }, { status: 401 });
      }
      uid = account.localId;
      email = account.email || "";
      displayName = account.displayName || email.split("@")[0] || "Pilot";
      emailVerified = Boolean(account.emailVerified);
      creationTime = account.createdAt
        ? new Date(Number(account.createdAt)).toISOString()
        : creationTime;
      lastSignInTime = account.lastLoginAt
        ? new Date(Number(account.lastLoginAt)).toISOString()
        : lastSignInTime;
      photoURL = account.photoUrl || null;
      disabled = Boolean(account.disabled);
      providerIds = Array.isArray(account.providerUserInfo)
        ? account.providerUserInfo.map((p: any) => p.providerId).filter(Boolean)
        : ["password"];
    }

    const body = await req.json().catch(() => ({}));

    const [userDoc, aircraftConfigs, droneConfigs, sessions, flightHistory] = await Promise.all([
      fetchFirestoreDocRest(`users/${uid}`, token),
      fetchFirestoreCollectionRest(`users/${uid}/aircraftConfigurations`, token),
      fetchFirestoreCollectionRest(`users/${uid}/droneConfigurations`, token),
      fetchFirestoreCollectionRest(`users/${uid}/sessions`, token),
      fetchFirestoreCollectionRest(`users/${uid}/flightHistory`, token),
    ]);

    const configIds = new Set([
      ...aircraftConfigs.map((c) => c.id),
      ...droneConfigs.map((c) => c.id),
    ]);

    const saved = upsertPilotRegistryEntry({
      uid,
      email,
      displayName: displayName || userDoc?.name || email.split("@")[0] || "Pilot",
      photoURL,
      disabled,
      emailVerified,
      creationTime,
      lastSignInTime,
      providerIds,
      lastSelectedDrone: body?.lastSelectedDrone || userDoc?.lastSelectedDrone || "quadcopter",
      configCount: configIds.size,
      totalSimulations: sessions.length + flightHistory.length,
      lastRegionId: body?.lastRegionId || null,
    });

    return NextResponse.json({ success: true, pilot: saved });
  } catch (err: any) {
    console.warn("[/api/pilots/sync] Sync warning:", err?.message);
    return NextResponse.json({ success: false });
  }
}
