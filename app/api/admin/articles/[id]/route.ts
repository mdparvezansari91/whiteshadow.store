import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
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
  | "needs_update"
  | "archived";

type SourceRecord = {
  url: string;
  title: string;
  publisher: string;
  accessedAt: string;
  claims: string[];
};

type AuditEvent = {
  at: Date;
  action: "updated" | "status_changed";
  fromStatus: ArticleStatus;
  toStatus: ArticleStatus;
  note?: string;
};

type ArticleRecord = {
  title: string;
  slug: string;
  readerProblem: string;
  audience: string;
  pillar: string;
  status: ArticleStatus;
  sources: SourceRecord[];
  draftMarkdown?: string;
  metaDescription?: string;
  outline?: string[];
  qualityNotes?: string[];
  reviewNote?: string;
  revision?: number;
  auditTrail?: AuditEvent[];
  updatedAt: Date;
};

const transitions: Record<ArticleStatus, ArticleStatus[]> = {
  idea: ["research_needed", "archived"],
  research_needed: ["researching", "archived"],
  brief_ready: ["researching", "archived"],
  researching: ["brief_ready", "draft", "qa_failed", "archived"],
  draft: ["researching", "awaiting_review", "qa_failed", "archived"],
  qa_failed: ["researching", "draft", "archived"],
  awaiting_review: ["approved", "needs_update", "archived"],
  approved: ["needs_update", "archived"],
  needs_update: ["researching", "draft", "archived"],
  archived: [],
};

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const result = value.trim();
  return result.length > 0 && result.length <= max ? result : null;
}

function cleanStringArray(value: unknown, maxItems: number, maxLength: number): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  if (!value.every((item) => typeof item === "string" && item.trim().length > 0 && item.trim().length <= maxLength)) {
    return null;
  }
  return value.map((item: string) => item.trim());
}

function cleanSources(value: unknown): SourceRecord[] | null {
  if (!Array.isArray(value) || value.length > 30) return null;
  const sources: SourceRecord[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const source = item as Record<string, unknown>;
    const url = cleanText(source.url, 2048);
    const title = cleanText(source.title, 300);
    const publisher = cleanText(source.publisher, 200);
    const accessedAt = cleanText(source.accessedAt, 40);
    const claims = source.claims === undefined ? [] : cleanStringArray(source.claims, 30, 500);

    if (!url || !title || !publisher || !accessedAt || !claims) return null;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    } catch {
      return null;
    }
    sources.push({ url, title, publisher, accessedAt, claims });
  }
  return sources;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid article ID" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  const allowedFields = ["title", "readerProblem", "audience", "pillar"] as const;
  const limits = { title: 180, readerProblem: 1000, audience: 300, pillar: 120 } as const;

  for (const field of allowedFields) {
    if (field in body) {
      const value = cleanText(body[field], limits[field]);
      if (!value) return NextResponse.json({ error: `Invalid ${field}` }, { status: 400 });
      update[field] = value;
    }
  }

  if ("draftMarkdown" in body) {
    if (typeof body.draftMarkdown !== "string" || body.draftMarkdown.trim().length > 80000) {
      return NextResponse.json({ error: "draftMarkdown must be text no longer than 80,000 characters" }, { status: 400 });
    }
    update.draftMarkdown = body.draftMarkdown.trim();
  }
  if ("metaDescription" in body) {
    const value = cleanText(body.metaDescription, 320);
    if (!value) return NextResponse.json({ error: "Invalid metaDescription" }, { status: 400 });
    update.metaDescription = value;
  }
  if ("outline" in body) {
    const value = cleanStringArray(body.outline, 30, 300);
    if (!value) return NextResponse.json({ error: "Invalid outline" }, { status: 400 });
    update.outline = value;
  }
  if ("qualityNotes" in body) {
    const value = cleanStringArray(body.qualityNotes, 30, 500);
    if (!value) return NextResponse.json({ error: "Invalid qualityNotes" }, { status: 400 });
    update.qualityNotes = value;
  }
  if ("sources" in body) {
    const value = cleanSources(body.sources);
    if (!value) return NextResponse.json({ error: "Invalid sources" }, { status: 400 });
    update.sources = value;
  }

  const requestedStatus = body.status;
  if (requestedStatus !== undefined &&
      !["idea", "research_needed", "brief_ready", "researching", "draft", "qa_failed", "awaiting_review", "approved", "needs_update", "archived"].includes(String(requestedStatus))) {
    return NextResponse.json({ error: "Invalid status. Publishing is not available through this API." }, { status: 400 });
  }

  const note = body.reviewNote === undefined ? undefined : cleanText(body.reviewNote, 2000);
  if (body.reviewNote !== undefined && !note) {
    return NextResponse.json({ error: "Invalid reviewNote" }, { status: 400 });
  }
  if (note) update.reviewNote = note;

  if (Object.keys(update).length === 0 && requestedStatus === undefined) {
    return NextResponse.json({ error: "No editable fields supplied" }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const collection = db.collection<ArticleRecord>("articles");
    const current = await collection.findOne({ _id: new ObjectId(id) });
    if (!current) return NextResponse.json({ error: "Article not found" }, { status: 404 });

    const nextStatus = requestedStatus as ArticleStatus | undefined;
    if (nextStatus && nextStatus !== current.status && !transitions[current.status].includes(nextStatus)) {
      return NextResponse.json({
        error: `Transition from ${current.status} to ${nextStatus} is not allowed`,
      }, { status: 409 });
    }

    const effectiveDraft = typeof update.draftMarkdown === "string"
      ? update.draftMarkdown
      : current.draftMarkdown ?? "";
    const effectiveSources = Array.isArray(update.sources)
      ? update.sources as SourceRecord[]
      : current.sources;

    if (nextStatus === "awaiting_review" &&
        (effectiveDraft.length < 500 || effectiveSources.length === 0)) {
      return NextResponse.json({
        error: "A review-ready draft needs at least 500 characters and one recorded source.",
      }, { status: 422 });
    }
    if (nextStatus === "approved" && (!note || note.length < 20)) {
      return NextResponse.json({
        error: "Approval requires a reviewNote of at least 20 characters documenting the human review.",
      }, { status: 422 });
    }

    const finalStatus = nextStatus ?? current.status;
    const event: AuditEvent = {
      at: new Date(),
      action: finalStatus === current.status ? "updated" : "status_changed",
      fromStatus: current.status,
      toStatus: finalStatus,
      ...(note ? { note } : {}),
    };

    const result = await collection.updateOne(
      { _id: new ObjectId(id), status: current.status },
      {
        $set: { ...update, status: finalStatus, updatedAt: event.at },
        $inc: { revision: 1 },
        $push: { auditTrail: { $each: [event], $slice: -100 } },
      },
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Article changed concurrently; reload and retry" }, { status: 409 });
    }

    return NextResponse.json({
      id,
      status: finalStatus,
      revision: (current.revision ?? 0) + 1,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to update article" }, { status: 503 });
  }
}
