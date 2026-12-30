# whiteshadow.store

A publishing platform focused on practical AI, software and digital productivity guides for a worldwide English-speaking audience.

## Product principles

- Build a durable publication, not a high-volume content farm.
- Research demand and competition before committing to a topic.
- Publish only content that adds original explanation, testing, analysis or utility.
- Keep generated content in draft until it passes evidence, quality, originality and policy checks.
- Treat advertising as a later monetisation layer, not a reason to compromise reader experience.

## Current foundation

- Next.js App Router with TypeScript.
- Responsive dark editorial design.
- Core site pages: home, guides, about, contact, editorial policy and privacy policy.
- Metadata, canonical base URL, robots.txt and sitemap.xml.
- No advertising, analytics, tracking or AI generation is enabled by default.

## Local development

1. Install Node.js 20.9 or later.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SITE_URL` to the canonical site URL.
4. Install dependencies with `npm install`.
5. Run `npm run dev`.

## Environment variables

See `.env.example`. Never commit real API keys, tokens or secrets. Set `MONGODB_URI` in Vercel as a server-only secret; the app uses the `whiteshadow` database by default (override with `MONGODB_DB`). The MongoDB client helper is in `lib/mongodb.ts` and reuses a connection pool across serverless invocations.

## Planned automation architecture

1. **Opportunity discovery:** identify reader problems and keyword clusters using permitted data sources; score intent, demand, competition, freshness, commercial fit and ability to add unique value.
2. **Editorial planning:** create briefs with audience, search intent, outline, evidence requirements, primary sources and differentiation.
3. **Research and drafting:** use AI to synthesise verified source material into original explanations; retain source URLs and checked dates.
4. **Quality gates:** check factual support, citations, originality, completeness, readability, safety, links, metadata and policy compliance.
5. **Publication:** store drafts and review states in a persistent database; publish only after all mandatory checks pass. Initially keep new content in draft for editorial approval until the workflow has demonstrated reliable quality.
6. **Distribution:** create channel-specific summaries and social assets without duplicating content or spamming.
7. **Measurement:** track Search Console impressions/clicks, analytics, engagement, ad RPM and revenue; use results to update the editorial plan.
8. **Maintenance:** periodically recheck prices, product features, links and time-sensitive claims; update or unpublish stale pages.

## Planned services

- Vercel for hosting and scheduled/serverless execution.
- MongoDB Atlas for content, source evidence and workflow state (database name: `whiteshadow`; application connection is configured through the server-only `MONGODB_URI`).
- An AI provider for research assistance, structured drafting and editorial checks (not connected yet).
- Google Search Console and privacy-conscious analytics.
- An advertising provider after site readiness and account approval.

The MongoDB application connection foundation is merged. A production deployment is READY; the protected live database health-check response is still pending. The remaining planned integrations are not connected yet. No live credentials or provider accounts are assumed.

## Launch checklist

- [ ] Connect the repository to the intended Vercel project and confirm the production domain.
- [ ] Configure persistent database and row-level security.
- [ ] Implement content workflow, audit trail and safe retry/idempotency.
- [ ] Add a small set of genuinely useful, source-backed cornerstone guides.
- [ ] Verify privacy, cookie consent and advertising disclosures for target jurisdictions.
- [ ] Configure Search Console and analytics.
- [ ] Validate mobile UX, accessibility, Core Web Vitals, sitemap and structured data.
- [ ] Apply to an ad network only when the site meets its current eligibility and quality requirements.

## Important

AI-assisted publishing does not guarantee search rankings, traffic, advertising approval or revenue. The system must not mass-publish unreviewed or low-value pages, fabricate product tests, scrape and republish other publishers' work, or generate artificial clicks/impressions.
