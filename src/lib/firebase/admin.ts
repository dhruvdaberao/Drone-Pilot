if (typeof window !== "undefined") {
  throw new Error("This module can only be executed on the server.");
}

import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage, type Storage } from "firebase-admin/storage";

type RawServiceAccountJson = ServiceAccount & {
  project_id?: string;
  private_key?: string;
  client_email?: string;
};

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim());
}

function parseServiceAccount(): {
  serviceAccount: RawServiceAccountJson;
  projectId: string;
} {
  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (!rawServiceAccount) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured.");
  }

  let parsed: RawServiceAccountJson;
  try {
    parsed = JSON.parse(rawServiceAccount) as RawServiceAccountJson;
  } catch {
    throw new Error("Firebase service account configuration is invalid.");
  }

  if (parsed.privateKey) {
    parsed.privateKey = parsed.privateKey.replace(/\\n/g, "\n");
  }
  if (parsed.private_key) {
    parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
  }

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    parsed.projectId ||
    parsed.project_id ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "";

  return { serviceAccount: parsed, projectId };
}

function getAdminApp(): App {
  const existing = getApps().find((app) => app.name === "dronepilot-admin");
  if (existing) return existing;

  const { serviceAccount, projectId } = parseServiceAccount();
  const storageBucket =
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    (projectId ? `${projectId}.firebasestorage.app` : undefined);

  return initializeApp(
    {
      credential: cert(serviceAccount),
      projectId: projectId || undefined,
      storageBucket,
    },
    "dronepilot-admin"
  );
}

export function getFirebaseAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getFirebaseAdminFirestore(): Firestore {
  return getFirestore(getAdminApp());
}

export function getFirebaseAdminStorage(): Storage {
  return getStorage(getAdminApp());
}
