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

type SourceRecord = {
  url: string;
  title: string;
  publisher: string;
  accessedAt: string;
  claims: string[];
};

type ArticleRecord = {
  slug: string;
  title: string;
  readerProblem: string;
  audience: string;
  pillar: string;
  status: ArticleStatus;
  sources: SourceRecord[];
  createdAt: Date;
  updatedAt: Date;
};

const allowedStatuses: ArticleStatus[] = [
  "idea", "research_needed", "brief_ready", "researching", "draft",
  "qa_failed", "awaiting_review", "approved", "published",
  "needs_update", "archived",
];

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim();
  return cleaned.length > 0 && cleaned.length <= max ? cleaned : null;
}

function parseSources(value: unknown): SourceRecord[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 30) return null;

  const sources: SourceRecord[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const source = item as Record<string, unknown>;
    const url = text(source.url, 2048);
    const title = text(source.title, 300);
    const publisher = text(source.publisher, 200);
    const accessedAt = text(source.accessedAt, 40);
    const claims = source.claims === undefined ? [] : source.claims;

    if (!url || !title || !publisher || !accessedAt ||
        !Array.isArray(claims) || claims.length > 30 ||
        !claims.every((claim) => typeof claim === "string" && claim.trim().length <= 500)) {
      return null;
    }

    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    } catch {
      return null;
    }

    sources.push({
      url,
      title,
      publisher,
      accessedAt,
      claims: claims.map((claim: string) => claim.trim()),
    });
  }

  return sources;
}

export async function GET(request: Request) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const requestedStatus = url.searchParams.get("status");
  if (requestedStatus && !allowedStatuses.includes(requestedStatus as ArticleStatus)) {
    return NextResponse.json({ error: "Invalid status filter" }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const filter: Filter<ArticleRecord> = requestedStatus
      ? { status: requestedStatus as ArticleStatus }
      : {};
    const articles = await db.collection<ArticleRecord>("articles")
      .find(filter)
      .project({
        slug: 1, title: 1, readerProblem: 1, audience: 1, pillar: 1,
        status: 1, sources: 1, draftMarkdown: 1, metaDescription: 1, outline: 1, qualityNotes: 1, reviewNote: 1, revision: 1, auditTrail: 1, createdAt: 1, updatedAt: 1,
      })
      .sort({ updatedAt: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json({ articles }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    // Log diagnostic metadata only; never log environment variables or connection credentials.
    const details = error instanceof Error
      ? {
          name: error.name,
          code: "code" in error ? String(error.code) : undefined,
          message: error.message
            .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[redacted MongoDB URI]")
            .slice(0, 500),
        }
      : { message: "Unknown database error" };
    console.error("Editorial queue database read failed", details);
    return NextResponse.json({ error: "Unable to load editorial queue" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const title = text(body.title, 180);
  const slug = text(body.slug, 180);
  const readerProblem = text(body.readerProblem, 1000);
  const audience = text(body.audience, 300);
  const pillar = text(body.pillar, 120);
  const sources = parseSources(body.sources);

  if (!title || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      !readerProblem || !audience || !pillar || !sources) {
    return NextResponse.json({
      error: "Provide a valid title, lowercase hyphenated slug, readerProblem, audience, pillar and source records.",
    }, { status: 400 });
  }

  // New records always enter the research queue; clients cannot create approved or published content.
  const now = new Date();
  const article: ArticleRecord = {
    title, slug, readerProblem, audience, pillar,
    status: "research_needed",
    sources,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const db = await getDatabase();
    const collection = db.collection<ArticleRecord>("articles");
    await collection.createIndex({ slug: 1 }, { unique: true });
    const result = await collection.insertOne(article);
    return NextResponse.json({
      id: result.insertedId.toString(),
      status: article.status,
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "An article with this slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to save article" }, { status: 503 });
  }
}
