import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type AlgoliaHit = {
  objectID: string;
  title?: string;
  url?: string | null;
  points?: number;
  created_at?: string;
};

const queries = [
  "AI productivity tools",
  "software automation workflow",
  "developer tools productivity",
];

function slugify(value: string): string {
  return value.toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100) || "topic";
}

async function searchStories(query: string): Promise<AlgoliaHit[]> {
  const params = new URLSearchParams({
    query,
    tags: "story",
    numericFilters: "points>=10",
    hitsPerPage: "15",
    restrictSearchableAttributes: "title",
  });
  const response = await fetch(
    `https://hn.algolia.com/api/v1/search_by_date?${params.toString()}`,
    { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000), cache: "no-store" },
  );
  if (!response.ok) throw new Error(`Topic source returned HTTP ${response.status}`);
  const data = await response.json() as { hits?: AlgoliaHit[] };
  return Array.isArray(data.hits) ? data.hits : [];
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const batches = await Promise.all(queries.map(searchStories));
    const unique = new Map<string, AlgoliaHit>();
    for (const hit of batches.flat()) {
      if (hit.objectID && hit.title?.trim()) unique.set(hit.objectID, hit);
    }

    const db = await getDatabase();
    const articles = db.collection("articles");
    await articles.createIndex({ "discovery.sourceId": 1 }, {
      unique: true,
      sparse: true,
      name: "unique_discovery_source",
    });

    let inserted = 0;
    for (const hit of unique.values()) {
      const sourceUrl = hit.url && /^https?:\/\//i.test(hit.url)
        ? hit.url
        : `https://news.ycombinator.com/item?id=${hit.objectID}`;
      const title = hit.title!.trim().slice(0, 180);
      const now = new Date();
      const result = await articles.updateOne(
        { "discovery.sourceId": hit.objectID },
        {
          $setOnInsert: {
            title,
            slug: `${slugify(title)}-${hit.objectID}`,
            readerProblem: "Potential topic discovered from a public technology discussion. Validate the reader problem and search demand before drafting.",
            audience: "Worldwide English-speaking readers interested in practical software and productivity.",
            pillar: "AI, software and digital productivity",
            status: "idea",
            sources: [{
              url: sourceUrl,
              title,
              publisher: "Hacker News",
              accessedAt: now.toISOString().slice(0, 10),
              claims: [],
            }],
            discovery: {
              provider: "Hacker News Algolia",
              sourceId: hit.objectID,
              points: typeof hit.points === "number" ? hit.points : 0,
              sourceCreatedAt: hit.created_at ?? null,
              discoveredAt: now,
              queries,
            },
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
      if (result.upsertedCount > 0) inserted += 1;
    }

    return NextResponse.json({
      ok: true,
      source: "Hacker News Algolia",
      candidatesChecked: unique.size,
      newIdeas: inserted,
      note: "Ideas only; no AI drafting, approval, or publishing is performed.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Automated topic discovery failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message.slice(0, 200) : "Unknown error",
    });
    return NextResponse.json({ error: "Topic discovery failed" }, { status: 503 });
  }
}
