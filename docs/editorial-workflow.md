# Editorial production workflow

## Operating rule

AI may assist with discovery, outlining, drafting and checks. A page remains a draft until evidence and quality requirements pass. Initially, every article requires human approval before publication. No scheduled job may bypass this gate.

## Workflow states

`idea → research_needed → brief_ready → researching → draft → qa_failed | awaiting_review → approved → published → needs_update | archived`

Every state transition should record the actor or system, timestamp, prior state, new state and reason. Failed jobs must be retryable without creating duplicate articles or duplicate publication events.

## Required article record

- Stable ID and unique slug
- Working title and reader problem
- Target audience and search intent
- Editorial pillar and topic score, with evidence
- Outline and required original contribution
- Draft body and excerpt
- Status and review notes
- Author / reviewer attribution
- Created, updated, reviewed and published timestamps
- Source records and claim-to-source notes
- Tool/product names, plan tier and pricing checked date where applicable
- Disclosure flags (affiliate, sponsored, AI assistance where relevant)
- SEO title, description and canonical URL
- QA results and version history

## Research requirements

1. Start from the reader task, not a keyword alone.
2. Prefer primary sources: official product documentation, pricing pages, changelogs, standards and first-party policy pages.
3. Use independent sources for context where necessary.
4. Record source URL, publisher, access date, relevant claim and confidence.
5. Separate verified facts, estimates, opinions and illustrative examples.
6. Do not invent tests, screenshots, quotations, customer outcomes, prices or product capabilities.
7. For changing details, add a “checked on” date and a maintenance trigger.

## Draft requirements

A draft should:
- answer the reader's task directly;
- state prerequisites, costs and limitations;
- include actionable steps and expected outcomes;
- explain common errors and recovery paths;
- include an original asset, analysis, comparison method or tested workflow;
- link to relevant official documentation;
- distinguish personal testing from desk research;
- avoid unsupported superlatives and guarantees.

## Mandatory QA gates

A draft cannot be approved unless all applicable checks pass:

- **Evidence:** material factual claims have traceable support; contradictions are resolved.
- **Originality:** the article adds useful analysis, demonstration, examples or tools; it is not a paraphrase or stitched summary.
- **Completeness:** prerequisites, steps, caveats and likely failure modes are covered.
- **Accuracy:** product names, UI paths, pricing, dates and links are checked.
- **Reader value:** the article solves the stated problem without requiring unnecessary clicks.
- **Safety and privacy:** no exposed secrets, unsafe automation, deceptive claims or casual handling of sensitive customer data.
- **SEO hygiene:** one clear purpose, descriptive title, canonical URL, useful internal links and valid metadata; no keyword stuffing or doorway pages.
- **Accessibility and UX:** descriptive headings, readable tables, meaningful link text and useful alt text.
- **Disclosure:** affiliate and sponsorship relationships are clearly disclosed where applicable.

A QA score is a diagnostic, not a substitute for editorial judgement. Any critical failure blocks publication regardless of score.

## Publication controls

- Human approval is mandatory during the pilot.
- Publish only approved versions.
- Use idempotency keys for publishing jobs.
- Store an immutable version or revision record before replacing a published page.
- Revalidate links and time-sensitive facts on a schedule.
- Keep a rollback path for erroneous or policy-violating content.
- Never publish automatically because a queue item has been waiting too long.

## Initial pilot

Produce a small set of 3–5 articles across different reader tasks. Review them for factual corrections, usefulness, reader feedback and search impressions before increasing cadence. Keep a record of what was actually tested and what was only researched.
