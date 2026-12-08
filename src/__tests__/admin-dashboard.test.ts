import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  verifyAdminRequest,
  isAdminEmail,
  getAdminEmailList,
  AdminAuthError,
} from "../lib/firebase/admin-auth";
import { GET as getUsersHandler } from "../app/api/admin/users/route";
import { GET as getUserDetailHandler } from "../app/api/admin/users/[uid]/route";
import { GET as checkAdminHandler } from "../app/api/admin/check/route";

console.log("=== DRONEPILOT: ADMIN DASHBOARD & USER MANAGEMENT TEST SUITE ===");

const ROOT = path.resolve(__dirname, "../..");

function collectFilesRecursive(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

async function runAdminTests() {
  const adminEmail = "navyab431@gmail.com";
  const regularUserEmail = "cadet.flyer@gmail.com";

  // ---------------------------------------------------------------------------
  // TEST 1: Admin Allowlist & RBAC Verification
  // ---------------------------------------------------------------------------
  console.log("\n[Test 1/5] Admin Email Allowlist & RBAC Verification...");
  const adminList = getAdminEmailList();
  assert.ok(adminList.includes("navyab431@gmail.com"), "navyab431@gmail.com must be in admin list");
  assert.ok(adminList.includes("admin@dronepilot.io"), "admin@dronepilot.io must be in admin list");
  assert.strictEqual(isAdminEmail("navyab431@gmail.com"), true);
  assert.strictEqual(isAdminEmail("admin@dronepilot.io"), true);
  assert.strictEqual(isAdminEmail("cadet.flyer@gmail.com"), false);
  assert.strictEqual(isAdminEmail(""), false);
  assert.strictEqual(isAdminEmail(null), false);
  console.log("  ✓ PASS: Admin allowlist and email verification logic confirmed");

  // ---------------------------------------------------------------------------
  // TEST 2: Strict Server-Side Access Control (401 & 403 Rejection)
  // ---------------------------------------------------------------------------
  console.log("\n[Test 2/5] Server-Side RBAC Enforcement (401 & 403)...");

  // Case A: Missing Authorization Header
  const reqNoAuth = new NextRequest("http://localhost:3000/api/admin/users");
  let caughtNoAuth = false;
  try {
    await verifyAdminRequest(reqNoAuth);
  } catch (err: any) {
    caughtNoAuth = true;
    assert.strictEqual(err.status, 401, "Missing auth header must return 401");
  }
  assert.ok(caughtNoAuth, "verifyAdminRequest must throw on missing auth");

  const resNoAuth = await getUsersHandler(reqNoAuth);
  assert.strictEqual(resNoAuth.status, 401, "API handler must return HTTP 401 for unauthenticated calls");

  // Case B: Non-Admin User Token (HTTP 403 Forbidden)
  const nonAdminToken = `mock-token-user_123-${regularUserEmail}`;
  const reqNonAdmin = new NextRequest("http://localhost:3000/api/admin/users", {
    headers: { Authorization: `Bearer ${nonAdminToken}` },
  });

  let caughtForbidden = false;
  try {
    await verifyAdminRequest(reqNonAdmin);
  } catch (err: any) {
    caughtForbidden = true;
    assert.strictEqual(err.status, 403, "Non-admin token must be rejected with 403");
  }
  assert.ok(caughtForbidden, "Non-admin user token must be denied with 403");

  const resForbidden = await getUsersHandler(reqNonAdmin);
  assert.strictEqual(resForbidden.status, 403, "API must return HTTP 403 for non-admin tokens");

  // Case C: Check Endpoint rejects non-admin
  const resCheckNonAdmin = await checkAdminHandler(reqNonAdmin);
  assert.strictEqual(resCheckNonAdmin.status, 403);
  const checkBody = await resCheckNonAdmin.json();
  assert.strictEqual(checkBody.isAdmin, false);
  console.log("  ✓ PASS: Unauthenticated (401) and unauthorized non-admin (403) access blocked server-side");

  // ---------------------------------------------------------------------------
  // TEST 3: Authorized Admin User Directory Listing & Metrics
  // ---------------------------------------------------------------------------
  console.log("\n[Test 3/5] Authorized Admin Directory Listing & Metrics Computation...");
  const adminToken = `mock-token-admin_navya-${adminEmail}`;
  const reqAdminUsers = new NextRequest("http://localhost:3000/api/admin/users", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  const resUsers = await getUsersHandler(reqAdminUsers);
  assert.strictEqual(resUsers.status, 200, "Authorized admin must receive HTTP 200");

  const usersData = await resUsers.json();
  assert.ok(Array.isArray(usersData.users), "Must return users array");
  assert.ok(usersData.users.length > 0, "Users list must contain registered pilots");
  assert.ok(usersData.metrics, "Must compute admin metrics");
  assert.strictEqual(typeof usersData.metrics.totalUsers, "number");
  assert.strictEqual(typeof usersData.metrics.activeUsers, "number");
  assert.strictEqual(typeof usersData.metrics.verifiedUsers, "number");

  // Check user fields schema
  const sampleUser = usersData.users[0];
  assert.ok(sampleUser.uid, "User must contain uid");
  assert.ok(sampleUser.email, "User must contain email");
  assert.ok(sampleUser.displayName, "User must contain displayName");
  assert.ok(sampleUser.creationTime, "User must contain creationTime");
  assert.strictEqual(typeof sampleUser.emailVerified, "boolean");
  assert.strictEqual(typeof sampleUser.disabled, "boolean");
  assert.strictEqual(typeof sampleUser.isActive, "boolean");
  console.log(`  ✓ PASS: Retrieved ${usersData.users.length} pilots with full metadata & metrics`);

  // ---------------------------------------------------------------------------
  // TEST 4: Search & Filtering Functionality
  // ---------------------------------------------------------------------------
  console.log("\n[Test 4/5] Pilot Directory Search & Filters...");

  // Search by email/name
  const reqSearch = new NextRequest("http://localhost:3000/api/admin/users?search=varsha", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const resSearch = await getUsersHandler(reqSearch);
  const searchData = await resSearch.json();
  assert.ok(
    searchData.users.every(
      (u: any) =>
        u.email.toLowerCase().includes("varsha") ||
        u.displayName.toLowerCase().includes("varsha") ||
        u.uid.toLowerCase().includes("varsha")
    ),
    "Search results must match query 'varsha'"
  );

  // Filter by verified status
  const reqVerifiedOnly = new NextRequest("http://localhost:3000/api/admin/users?verified=verified", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const resVerified = await getUsersHandler(reqVerifiedOnly);
  const verifiedData = await resVerified.json();
  assert.ok(
    verifiedData.users.every((u: any) => u.emailVerified === true),
    "Verified filter must only include verified pilots"
  );

  // Filter by active status
  const reqActiveOnly = new NextRequest("http://localhost:3000/api/admin/users?status=active", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const resActive = await getUsersHandler(reqActiveOnly);
  const activeData = await resActive.json();
  assert.ok(
    activeData.users.every((u: any) => u.isActive === true),
    "Active filter must only include active pilots"
  );
  console.log("  ✓ PASS: Search, verified filtering, and active status filtering confirmed");

  // ---------------------------------------------------------------------------
  // TEST 5: Detailed User Asset Inspection & Client Secret Leak Audit
  // ---------------------------------------------------------------------------
  console.log("\n[Test 5/5] Deep User Dossier Inspection & Zero Client Secret Leakage...");

  // Non-admin attempting to inspect a user's details
  const reqNonAdminDetail = new NextRequest(
    "http://localhost:3000/api/admin/users/usr_navya_431",
    { headers: { Authorization: `Bearer ${nonAdminToken}` } }
  );
  const resNonAdminDetail = await getUserDetailHandler(reqNonAdminDetail, {
    params: Promise.resolve({ uid: "usr_navya_431" }),
  });
  assert.strictEqual(
    resNonAdminDetail.status,
    403,
    "Non-admin cannot inspect another user's private data"
  );

  // Admin inspecting user details
  const reqAdminDetail = new NextRequest(
    "http://localhost:3000/api/admin/users/usr_navya_431",
    { headers: { Authorization: `Bearer ${adminToken}` } }
  );
  const resAdminDetail = await getUserDetailHandler(reqAdminDetail, {
    params: Promise.resolve({ uid: "usr_navya_431" }),
  });
  assert.strictEqual(resAdminDetail.status, 200, "Admin can inspect user data");
  const detailData = await resAdminDetail.json();
  assert.strictEqual(detailData.uid, "usr_navya_431");
  assert.ok(detailData.authUser, "Must return authUser");
  assert.ok(detailData.droneConfigurations, "Must return droneConfigurations");
  assert.ok(detailData.analyticsSummary, "Must return analyticsSummary");
  assert.ok(detailData.simulationHistory, "Must return simulationHistory");
  assert.ok(detailData.activityLogs, "Must return activityLogs");
  assert.ok(detailData.loginHistory, "Must return loginHistory");

  // Client secret leak scan
  const clientDirs = [
    path.join(ROOT, "src", "app", "admin"),
    path.join(ROOT, "src", "components", "admin"),
    path.join(ROOT, "src", "components", "dashboard"),
  ];
  const clientFiles = clientDirs.flatMap((dir) =>
    collectFilesRecursive(dir, [".ts", ".tsx", ".js", ".jsx"])
  );
  const forbiddenServerTokens = [
    "FIREBASE_SERVICE_ACCOUNT_JSON",
    "FIREBASE_ADMIN_PRIVATE_KEY",
    "getFirebaseAdminAuth",
    "getFirebaseAdminFirestore",
  ];
  for (const file of clientFiles) {
    const code = fs.readFileSync(file, "utf8");
    for (const token of forbiddenServerTokens) {
      assert.ok(
        !code.includes(token),
        `Client component ${file} must NOT contain server secret or admin method ${token}`
      );
    }
  }
  console.log("  ✓ PASS: Detailed dossier inspection and zero frontend secret leakage confirmed");

  console.log("\nALL ADMIN DASHBOARD & USER MANAGEMENT TESTS PASSED (5/5)!\n");
}

runAdminTests().catch((err) => {
  console.error("ADMIN TEST FAILURE:", err);
  process.exit(1);
});

