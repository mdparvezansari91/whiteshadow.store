# Protected editorial API

The editorial API stores research records, working drafts, review decisions and a bounded audit trail in MongoDB Atlas. Every endpoint is server-only and requires an administrator bearer token.

## Configure access

Set `ADMIN_SECRET` in Vercel Production, Preview and Development. Use a high-entropy random value stored as a sensitive environment variable. Keep it separate from `CRON_SECRET` and `MONGODB_URI`. Redeploy after changing environment variables.

Send the token only in the HTTP authorization header:

```http
Authorization: Bearer YOUR_ADMIN_SECRET
```

Never put this secret in a `NEXT_PUBLIC_*` variable, source control, a URL, or a browser bundle. Do not paste it into chat.

## Endpoints

- `GET /api/admin/articles` — returns the latest 100 records, including draft and review metadata.
- `GET /api/admin/articles?status=draft` — filters by a known workflow status.
- `POST /api/admin/articles` — creates a record in `research_needed`. The caller cannot choose an approval or publication state.
- `PATCH /api/admin/articles/{id}` — updates article metadata, source evidence, outline, draft Markdown and editorial status.

The PATCH endpoint accepts `title`, `readerProblem`, `audience`, `pillar`, `sources`, `outline`, `draftMarkdown`, `metaDescription`, `qualityNotes`, `reviewNote` and `status`. Fields not supplied remain unchanged.

### Review workflow

Allowed status transitions are intentionally explicit:

- `idea → research_needed → researching → brief_ready → researching`
- `researching → draft → awaiting_review`
- `draft → qa_failed`, then back to `researching` or `draft`
- `awaiting_review → approved` or `needs_update`
- `approved → needs_update` or `archived`

A draft can enter `awaiting_review` only when it contains at least 500 characters and one recorded source. Approval requires a human review note of at least 20 characters. Updates use an optimistic status check to reject concurrent edits. Each change appends an audit event; the latest 100 events are retained on the record.

Example PATCH body:

```json
{
  "draftMarkdown": "# Working title\n\nA source-backed draft...",
  "metaDescription": "A concise, accurate description of this guide.",
  "outline": ["The reader problem", "Options and trade-offs", "Step-by-step workflow"],
  "sources": [
    {
      "url": "https://example.com/documentation",
      "title": "Official documentation",
      "publisher": "Publisher name",
      "accessedAt": "2026-12-30",
      "claims": ["A specific claim supported by the source"]
    }
  ],
  "status": "awaiting_review"
}
```

Replace the illustrative source with material actually consulted. Sources must use HTTP or HTTPS URLs.

## Safety boundaries

- All endpoints require `ADMIN_SECRET`; there is no public read or write access.
- New records always enter `research_needed`.
- `published` is not an accepted status and this API has no public publishing endpoint.
- Approval records a human decision; it does not publish an article.
- Slugs are unique; duplicate slugs return HTTP 409.
- Responses are marked `no-store`.
- Audit history is capped at the latest 100 events per article.
- There is no admin login screen, AI generation, scheduled research, or automatic publishing in this increment. No AI provider key is assumed to exist.
- Human review remains mandatory. Never expose the secret in client-side code.

The `articles` collection and unique slug index are created lazily by the first successful create request. Deployment and page rendering do not write to MongoDB.


## Admin dashboard and AI-assisted drafting

Open `/admin` on the deployed site. The dashboard is intentionally not linked from public navigation and is marked `noindex`. Enter the `ADMIN_SECRET` to connect. The key is kept in page memory only, sent in the Authorization header, and cleared when the workspace is locked or the page is reloaded.

The dashboard supports creating article briefs, reviewing the private queue, editing Markdown drafts, and moving articles through the existing editorial status transitions. It does not expose a publishing action.

### AI draft generation

Set `OPENAI_API_KEY` as a server-only Vercel environment variable and optionally set `OPENAI_MODEL` (default: `gpt-4o-mini`). Redeploy after adding or changing either value. Never use a `NEXT_PUBLIC_*` name for the key.

The `POST /api/admin/articles/{id}/generate` endpoint requires the admin bearer token and an article with at least one source containing explicit evidence claims. It sends the article brief and editor-entered claims to the configured OpenAI chat-completions endpoint. It does not fetch source pages or independently verify the claims. Generated drafts are saved with an audit event and editorial warnings; they remain in the `draft` state and require human fact-checking, source review and approval.

AI output can be inaccurate. Verify every factual statement against the original source pages, correct unsupported claims, check current product details, and add missing evidence before moving a draft to review. If no AI key is configured, the rest of the admin dashboard and manual drafting still work.
