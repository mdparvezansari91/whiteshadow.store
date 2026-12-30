import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// AI drafting is intentionally disabled under the project's strict zero-cost policy.
// Keep this protected response so stale clients cannot invoke a paid provider.
export async function POST(request: Request) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(
    { error: "AI drafting is disabled. Write and save drafts manually to keep this project strictly zero-cost." },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
