# Protected editorial API

The first content-management increment adds a private article queue backed by the existing MongoDB Atlas database.

## Configure access

Add a new Vercel environment variable named `ADMIN_SECRET` to Production, Preview and Development. Generate a separate, high-entropy random value and store it as a sensitive environment variable. Do not reuse `CRON_SECRET`, `MONGODB_URI`, or any public variable. Redeploy after changing environment variables.

The API is server-only and requires:

```http
Authorization: Bearer YOUR_ADMIN_SECRET
```

Never put this secret in a `NEXT_PUBLIC_*` variable, source control, a URL, or a browser bundle. Do not paste it into chat.

## Endpoints

- `GET /api/admin/articles` — returns the latest 100 article records.
- `GET /api/admin/articles?status=draft` — optionally filters by a known workflow status.
- `POST /api/admin/articles` — creates an article in `research_needed`.

Example request body:

```json
{
  "title": "A simple client intake workflow for solo consultants",
  "slug": "client-intake-workflow-solo-consultants",
  "readerProblem": "New enquiries arrive through several channels and are not consistently tracked.",
  "audience": "Solo consultants",
  "pillar": "Client acquisition and intake",
  "sources": [
    {
      "url": "https://example.com/documentation",
      "title": "Official documentation",
      "publisher": "Publisher name",
      "accessedAt": "2026-12-30",
      "claims": ["Specific claim supported by this source"]
    }
  ]
}
```

The example URL is illustrative; replace it with a source actually consulted. Source records must use HTTP or HTTPS URLs.

## Safety boundaries

- All endpoints require `ADMIN_SECRET`; there is no public read or write access.
- New records are forced into `research_needed`. The create endpoint cannot approve or publish content.
- Slugs are unique; duplicate slugs return HTTP 409.
- Responses are marked `no-store`.
- This increment does not add an admin login screen, AI generation, scheduled jobs, or automatic publishing.
- Human review remains mandatory. Do not expose the secret in client-side code.

The `articles` collection and its unique slug index are created lazily on the first successful create request. No database write is performed by deployment or page rendering.
