import { NextResponse } from "next/server";
import type { Filter } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { isAuthorizedAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ArticleStatus =
  | "idea"
  | "research_needed"
  | "brief_ready"
  | "researching"
  | "draft"
  | "qa_failed"
  | "awaiting_review"
  | "approved"
  | "published"
  | "needs_update"
  | "archived";

type AuditEvent = {
  actor: "admin";
  action: "status_changed";
  from: ArticleStatus;
  to: ArticleStatus;
  note?: string;
  at: Date;
};

type ArticleRecord = {
  slug: string;
  status: ArticleStatus;
  updatedAt: Date;
  auditTrail?: AuditEvent[];
};

const transitions: Record<ArticleStatus, ArticleStatus[]> = {
  idea: ["research_needed", "archived"],
  research_needed: ["brief_ready", "archived"],
  brief_ready: ["researching", "research_needed", "archived"],
  researching: ["draft", "brief_ready", "qa_failed"],
  draft: ["awaiting_review", "qa_failed", "researching"],
  qa_failed: ["researching", "draft"],
  awaiting_review: ["approved", "draft", "qa_failed"],
  approved: ["awaiting_review", "archived"],
  published: ["needs_update", "archived"],
  needs_update: ["researching", "archived"],
  archived: [],
};

function isStatus(value: unknown): value is ArticleStatus {
  return typeof value === "string" && Object.hasOwn(transitions, value);
}

function parseNote(value: unknown): string | undefined | null {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim().length > 1000) return null;
  return value.trim();
}

type RouteContext = { params: Promise<{ slug: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isStatus(body.status)) {
    return NextResponse.json({ error: "A valid target status is required" }, { status: 400 });
  }
  const note = parseNote(body.note);
  if (note === null) {
    return NextResponse.json({ error: "Note must be 1,000 characters or fewer" }, { status: 400 });
  }

  const { slug } = await context.params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: "Invalid article slug" }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const collection = db.collection<ArticleRecord>("articles");
    const current = await collection.findOne(
      { slug } as Filter<ArticleRecord>,
      { projection: { slug: 1, status: 1 } },
    );

    if (!current) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    if (!transitions[current.status].includes(body.status)) {
      return NextResponse.json({
        error: "This editorial status transition is not allowed",
        currentStatus: current.status,
        requestedStatus: body.status,
      }, { status: 409 });
    }

    const now = new Date();
    const event: AuditEvent = {
      actor: "admin",
      action: "status_changed",
      from: current.status,
      to: body.status,
      ...(note ? { note } : {}),
      at: now,
    };

    const result = await collection.updateOne(
      { slug, status: current.status },
      {
        $set: { status: body.status, updatedAt: now },
        $push: { auditTrail: event },
      },
    );

    if (result.modifiedCount !== 1) {
      return NextResponse.json({
        error: "Article changed during this request; reload and try again",
      }, { status: 409 });
    }

    return NextResponse.json({
      slug,
      previousStatus: current.status,
      status: body.status,
      updatedAt: now.toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to update editorial status" }, { status: 503 });
  }
}
