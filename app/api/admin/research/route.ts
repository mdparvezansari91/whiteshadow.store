import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { isAuthorizedAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type HNComment = {
  id?: number;
  author?: string | null;
  points?: number;
  text?: string | null;
  created_at?: string;
  type?: string;
};

type HNItem = {
  id?: number;
  title?: string;
  url?: string | null;
  points?: number;
  children?: HNComment[];
};

type ResearchCandidate = {
  _id: ObjectId;
  title: string;
  discovery?: { sourceId?: string };
};

function cleanComment(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ").trim().slice(0, 500);
}

async function researchItem(article: ResearchCandidate) {
  const sourceId = article.discovery?.sourceId;
  if (!sourceId || !/^\d{1,15}$/.test(sourceId)) {
    return { ok: false as const, reason: "No valid Hacker News source ID" };
  }

  const response = await fetch(`https://hn.algolia.com/api/v1/items/${sourceId}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(4500),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Hacker News returned HTTP ${response.status}`);

  const item = await response.json() as HNItem;
  if (!item || typeof item.id !== "number") {
    return { ok: false as const, reason: "The source item is no longer available" };
  }

  const discussionUrl = `https://news.ycombinator.com/item?id=${sourceId}`;
  const comments = (Array.isArray(item.children) ? item.children : [])
    .filter((comment) => comment && comment.type === "comment" && typeof comment.text === "string" && comment.text.trim())
    .sort((a, b) => (b.points ?? 0) - (a.points ?? 0))
    .slice(0, 5)
    .map((comment) => ({
      id: comment.id ?? null,
      author: (comment.author ?? "unknown").slice(0, 80),
      points: typeof comment.points === "number" ? comment.points : 0,
      text: cleanComment(comment.text ?? ""),
      createdAt: comment.created_at ?? null,
    }));

  const fetchedAt = new Date();
  const research = {
    provider: "Hacker News Algolia public API",
    fetchedAt,
    discussionUrl,
    discussionTitle: item.title ?? article.title,
    points: typeof item.points === "number" ? item.points : 0,
    commentCount: Array.isArray(item.children) ? item.children.length : 0,
    topComments: comments,
    caveat: "Community discussion signals only. Comments are opinions, not independently verified facts. Verify every factual claim against primary sources before drafting.",
  };

  const db = await getDatabase();
  await db.collection("articles").updateOne(
    { _id: article._id, "discovery.sourceId": sourceId },
    { $set: { research, updatedAt: fetchedAt } },
  );

  return { ok: true as const, title: article.title, points: research.points, commentsCollected: comments.length };
}

export async function POST(request: Request) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let articleId: string | undefined;
  try {
    const body = await request.json().catch(() => ({})) as { articleId?: unknown };
    if (body.articleId !== undefined) {
      if (typeof body.articleId !== "string" || !/^[a-f\d]{24}$/i.test(body.articleId)) {
        return NextResponse.json({ error: "Invalid article ID" }, { status: 400 });
      }
      articleId = body.articleId;
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const collection = db.collection<ResearchCandidate>("articles");
    const candidates = articleId
      ? await collection.find({
          _id: new ObjectId(articleId),
          status: { $in: ["idea", "research_needed", "researching"] },
          "discovery.sourceId": { $exists: true },
        }).project({ title: 1, discovery: 1 }).limit(1).toArray()
      : await collection.find({
          status: { $in: ["idea", "research_needed"] },
          "discovery.sourceId": { $exists: true },
        }).project({ title: 1, discovery: 1 })
          .sort({ "discovery.discoveredAt": 1 }).limit(5).toArray();

    let completed = 0;
    let failed = 0;
    const results: Array<{ title: string; ok: boolean; detail?: string; commentsCollected?: number }> = [];

    for (const article of candidates as ResearchCandidate[]) {
      try {
        const result = await researchItem(article);
        if (result.ok) {
          completed += 1;
          results.push({ title: result.title, ok: true, commentsCollected: result.commentsCollected });
        } else {
          failed += 1;
          results.push({ title: article.title, ok: false, detail: result.reason });
        }
      } catch (error) {
        failed += 1;
        results.push({
          title: article.title,
          ok: false,
          detail: error instanceof Error ? error.message.slice(0, 160) : "Source research failed",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      candidatesChecked: candidates.length,
      completed,
      failed,
      results,
      note: "Research records discussion metrics and community viewpoints only. It does not verify claims, change editorial status, draft, approve, or publish.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Automated source research failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message.slice(0, 200) : "Unknown error",
    });
    return NextResponse.json({ error: "Source research failed" }, { status: 503 });
  }
}
