import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { isAuthorizedAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Article = {
  title: string;
  slug: string;
  readerProblem: string;
  audience: string;
  pillar: string;
  status: string;
  sources: Array<{
    url: string;
    title: string;
    publisher: string;
    accessedAt: string;
    claims: string[];
  }>;
  draftMarkdown?: string;
  auditTrail?: Array<Record<string, unknown>>;
  revision?: number;
};

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({
      error: "AI drafting is not configured. Add OPENAI_API_KEY to the Vercel environment and redeploy.",
    }, { status: 503 });
  }

  const { id } = await context.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid article ID" }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const collection = db.collection<Article>("articles");
    const article = await collection.findOne({ _id: new ObjectId(id) });
    if (!article) return NextResponse.json({ error: "Article not found" }, { status: 404 });
    if (!article.sources?.length || !article.sources.some((source) => source.claims?.length)) {
      return NextResponse.json({
        error: "Add at least one source with specific evidence claims before generating a draft.",
      }, { status: 422 });
    }
    if (!["research_needed", "researching", "brief_ready", "needs_update", "draft", "qa_failed"].includes(article.status)) {
      return NextResponse.json({ error: "This article is not in a draftable workflow state." }, { status: 409 });
    }

    const evidence = article.sources.map((source, index) => ({
      source: index + 1,
      title: source.title,
      publisher: source.publisher,
      url: source.url,
      accessedAt: source.accessedAt,
      claims: source.claims,
    }));

    const prompt = `Write a useful, original, source-grounded article draft for White Shadow, an independent publication about practical AI and software workflows.

ARTICLE BRIEF
Title: ${article.title}
Reader problem: ${article.readerProblem}
Audience: ${article.audience}
Editorial pillar: ${article.pillar}

SUPPLIED EVIDENCE (the only factual evidence you may rely on)
${JSON.stringify(evidence, null, 2)}

STRICT RULES
- Do not claim you visited or read a source page. Only the supplied claims are available.
- Do not invent facts, statistics, quotes, dates, product features, prices, tests, or citations.
- If the evidence does not support a detail, omit it or mark it clearly as something the editor must verify.
- Add inline source markers such as [Source 1] immediately after supported factual claims.
- Include a short "What to verify before publication" section identifying gaps and time-sensitive claims.
- Be balanced, useful and specific. Avoid hype, filler, keyword stuffing and fabricated first-person experience.
- Do not state that this draft is ready to publish. It requires human fact-checking and editing.
- Return Markdown only, with a clear H1, concise introduction, helpful H2 sections, practical conclusion and verification checklist.
- Aim for 900-1,300 words only if the evidence supports that depth; never pad the article.

Generate the draft now.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 5000,
        messages: [
          { role: "system", content: "You are a cautious editorial researcher and writer. Evidence discipline is more important than completeness." },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("AI drafting provider error", response.status, errorBody.slice(0, 1000));
      return NextResponse.json({ error: "The AI provider could not generate this draft. Check the provider key, model and account limits." }, { status: 502 });
    }

    const payload = await response.json() as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const draft = payload.choices?.[0]?.message?.content?.trim();
    if (!draft || draft.length < 500 || draft.length > 80000) {
      return NextResponse.json({ error: "The AI provider returned an empty or invalid draft." }, { status: 502 });
    }

    const now = new Date();
    const event = {
      at: now,
      action: "draft_generated",
      fromStatus: article.status,
      toStatus: "draft",
      note: "AI-assisted draft generated from editor-supplied evidence claims; human verification required.",
    };

    const result = await collection.updateOne(
      { _id: new ObjectId(id), status: article.status },
      {
        $set: {
          draftMarkdown: draft,
          status: "draft",
          updatedAt: now,
          qualityNotes: [
            "AI-generated from editor-supplied evidence claims only.",
            "Source pages were not independently fetched or verified by this endpoint.",
            "Human fact-checking, source review and editorial approval are required before publication.",
          ],
        },
        $inc: { revision: 1 },
        $push: { auditTrail: { $each: [event], $slice: -100 } },
      },
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Article changed while the draft was being generated. Reload and retry." }, { status: 409 });
    }

    return NextResponse.json({
      status: "draft",
      characters: draft.length,
      message: "Draft generated. It is not published and requires human review.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Editorial draft generation failed", error);
    return NextResponse.json({ error: "Draft generation failed. Check database connectivity and try again." }, { status: 503 });
  }
}
