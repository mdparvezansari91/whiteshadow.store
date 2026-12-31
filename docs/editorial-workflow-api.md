# Editorial workflow API

The admin article queue is protected by `ADMIN_SECRET`. Send it only from a trusted server-side admin client:

```http
Authorization: Bearer <ADMIN_SECRET>
```

## Change an article's editorial status

`PATCH /api/admin/articles/{slug}`

Request body:

```json
{
  "status": "brief_ready",
  "note": "Brief checked against the editorial requirements."
}
```

The `note` is optional and limited to 1,000 characters. The API validates each transition against the workflow graph, updates the article with an optimistic status check, and appends an audit event to the article record. A stale concurrent update returns `409`.

### Allowed transitions

- `idea → research_needed | archived`
- `research_needed → brief_ready | archived`
- `brief_ready → researching | research_needed | archived`
- `researching → draft | brief_ready | qa_failed`
- `draft → awaiting_review | qa_failed | researching`
- `qa_failed → researching | draft`
- `awaiting_review → approved | draft | qa_failed`
- `approved → awaiting_review | archived`
- `published → needs_update | archived`
- `needs_update → researching | archived`
- `archived` has no outgoing transitions.

## Publication safety

This endpoint does not publish content and does not provide a transition into `published`. Human review remains mandatory. Publication integration will be implemented separately only after the research, drafting, and quality gates are in place.
