import { NextResponse } from "next/server";
import { execFile } from "child_process";
import path from "path";
import util from "util";

const execFileAsync = util.promisify(execFile);

export const dynamic = "force-dynamic";

export async function GET() {
  // 1. Try FastAPI backend on port 8000 first
  try {
    const upstreamRes = await fetch("http://127.0.0.1:8000/api/users/count", {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });
    if (upstreamRes.ok) {
      const data = await upstreamRes.json();
      return NextResponse.json(data, {
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }
  } catch {
    // If backend is not running or unreachable, fallback to querying SQLite directly
  }

  // 2. Direct local SQLite query fallback via Python
  try {
    const pythonExe = path.join(process.cwd(), "backend", ".venv", "Scripts", "python.exe");
    const script = `
import sqlite3, os
db_path = os.path.join(os.getcwd(), 'backend', 'data', 'drone_pilot.db')
if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute('SELECT COUNT(*) FROM users')
    print(cur.fetchone()[0])
else:
    print(0)
`;
    const { stdout } = await execFileAsync(pythonExe, ["-c", script], {
      cwd: process.cwd(),
      timeout: 3000,
    });
    const count = parseInt(stdout.trim(), 10) || 0;
    return NextResponse.json({ totalUsers: count }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    console.warn("[API /api/users/count] Fallback count error:", err);
    return NextResponse.json({ totalUsers: 0 }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }
}

