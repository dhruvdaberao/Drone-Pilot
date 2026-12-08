import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest, AdminAuthError } from "@/lib/firebase/admin-auth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const admin = await verifyAdminRequest(req);
    return NextResponse.json({
      isAdmin: true,
      email: admin.email,
      uid: admin.uid,
      name: admin.name,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { isAdmin: false, error: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { isAdmin: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}

