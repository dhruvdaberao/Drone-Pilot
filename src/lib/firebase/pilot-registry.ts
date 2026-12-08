if (typeof window !== "undefined") {
  throw new Error("This module can only be executed on the server.");
}

import fs from "fs";
import path from "path";

export interface PilotRegistryEntry {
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
  lastRegionId?: string | null;
  updatedAt: number;
}

const DATA_DIR = path.join(process.cwd(), "data");
const REGISTRY_FILE = path.join(DATA_DIR, "pilot-registry.json");

let memoryRegistry: Record<string, PilotRegistryEntry> | null = null;

export function loadPilotRegistry(): Record<string, PilotRegistryEntry> {
  if (memoryRegistry) return memoryRegistry;
  try {
    if (fs.existsSync(REGISTRY_FILE)) {
      const raw = fs.readFileSync(REGISTRY_FILE, "utf8");
      memoryRegistry = raw ? JSON.parse(raw) : {};
      return memoryRegistry!;
    }
  } catch (err) {
    console.warn("[PilotRegistry] Read fallback:", err);
  }
  memoryRegistry = {};
  return memoryRegistry;
}

export function upsertPilotRegistryEntry(
  entry: Omit<PilotRegistryEntry, "updatedAt">
): PilotRegistryEntry {
  const reg = loadPilotRegistry();
  const prev = reg[entry.uid];
  const merged: PilotRegistryEntry = {
    ...prev,
    ...entry,
    lastSelectedDrone: entry.lastSelectedDrone ?? prev?.lastSelectedDrone ?? "quadcopter",
    configCount: entry.configCount ?? prev?.configCount ?? 0,
    totalSimulations: entry.totalSimulations ?? prev?.totalSimulations ?? 0,
    lastRegionId: entry.lastRegionId ?? prev?.lastRegionId ?? null,
    updatedAt: Date.now(),
  };
  reg[entry.uid] = merged;
  memoryRegistry = reg;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(REGISTRY_FILE, JSON.stringify(reg, null, 2), "utf8");
  } catch {
    // Memory store remains active on read-only hosts
  }

  return merged;
}

export function listPilotRegistryEntries(): PilotRegistryEntry[] {
  return Object.values(loadPilotRegistry());
}
