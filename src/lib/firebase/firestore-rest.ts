if (typeof window !== "undefined") {
  throw new Error("This module can only be executed on the server.");
}

/**
 * Decodes a single Firestore REST API Value object into a plain JS value.
 */
function decodeFirestoreValue(val: any): any {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    const values = val.arrayValue?.values || [];
    return values.map(decodeFirestoreValue);
  }
  if ("mapValue" in val) {
    return decodeFirestoreFields(val.mapValue?.fields || {});
  }
  return null;
}

/**
 * Decodes a Firestore REST document `fields` map into a plain JS record.
 */
export function decodeFirestoreFields(fields: Record<string, any> | undefined): Record<string, any> {
  if (!fields) return {};
  const out: Record<string, any> = {};
  for (const [key, val] of Object.entries(fields)) {
    out[key] = decodeFirestoreValue(val);
  }
  return out;
}

function buildDocUrl(docPath: string): string | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) return null;
  const cleanPath = docPath.replace(/^\/+/, "");
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${cleanPath}`;
}

/**
 * Fetches a single Firestore document over REST using the caller's Firebase ID token.
 */
export async function fetchFirestoreDocRest(
  docPath: string,
  bearerToken?: string
): Promise<Record<string, any> | null> {
  const url = buildDocUrl(docPath);
  if (!url) return null;

  try {
    const res = await fetch(url, {
      headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    const docId = typeof json.name === "string" ? json.name.split("/").pop() : undefined;
    return {
      ...(docId ? { id: docId } : {}),
      ...decodeFirestoreFields(json.fields),
    };
  } catch {
    return null;
  }
}

/**
 * Fetches all documents in a Firestore collection over REST using the caller's Firebase ID token.
 */
export async function fetchFirestoreCollectionRest(
  collectionPath: string,
  bearerToken?: string
): Promise<Array<Record<string, any>>> {
  const url = buildDocUrl(collectionPath);
  if (!url) return [];

  try {
    const res = await fetch(`${url}?pageSize=50`, {
      headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    const docs = Array.isArray(json.documents) ? json.documents : [];
    return docs.map((doc: any) => {
      const docId = typeof doc.name === "string" ? doc.name.split("/").pop() : undefined;
      return {
        ...(docId ? { id: docId } : {}),
        ...decodeFirestoreFields(doc.fields),
      };
    });
  } catch {
    return [];
  }
}
