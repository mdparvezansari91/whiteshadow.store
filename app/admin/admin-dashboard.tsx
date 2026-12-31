"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Article = {
  _id: string;
  title: string;
  slug: string;
  readerProblem: string;
  audience: string;
  pillar: string;
  status: string;
  sources: Array<{ url: string; title: string; publisher: string; accessedAt: string; claims: string[] }>;
  research?: {
    provider: string;
    fetchedAt: string;
    discussionUrl: string;
    discussionTitle: string;
    points: number;
    commentCount: number;
    topComments: Array<{ id: number | null; author: string; points: number; text: string; createdAt: string | null }>;
    caveat: string;
  };
  draftMarkdown?: string;
  metaDescription?: string;
  reviewNote?: string;
  qualityNotes?: string[];
  updatedAt?: string;
};

const statuses = ["idea", "research_needed", "brief_ready", "researching", "draft", "qa_failed", "awaiting_review", "approved", "needs_update", "archived"];
const today = () => new Date().toISOString().slice(0, 10);
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function AdminDashboard() {
  const [token, setToken] = useState("");
  const [connected, setConnected] = useState(false);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [problem, setProblem] = useState("");
  const [audience, setAudience] = useState("Worldwide English-speaking readers");
  const [pillar, setPillar] = useState("Practical AI and software workflows");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [publisher, setPublisher] = useState("");
  const [claim, setClaim] = useState("");
  const [draft, setDraft] = useState("");
  const [reviewNote, setReviewNote] = useState("");

  const selected = useMemo(() => articles.find((item) => item._id === selectedId) ?? null, [articles, selectedId]);

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const response = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.headers ?? {}),
      },
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }, [token]);

  const refresh = useCallback(async () => {
    if (!token) return;
    setBusy("refresh");
    setError("");
    try {
      const query = filter === "all" ? "" : `?status=${encodeURIComponent(filter)}`;
      const data = await request(`/api/admin/articles${query}`);
      const rows = Array.isArray(data.articles) ? data.articles : [];
      setArticles(rows);
      setConnected(true);
      if (selectedId && !rows.some((row: Article) => row._id === selectedId)) setSelectedId("");
    } catch (err) {
      setConnected(false);
      setError(err instanceof Error ? err.message : "Could not connect");
    } finally {
      setBusy("");
    }
  }, [filter, request, selectedId, token]);

  useEffect(() => {
    if (connected && token) void refresh();
    // Refresh only when the filter changes after a successful connection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  useEffect(() => {
    if (selected) setDraft(selected.draftMarkdown ?? "");
  }, [selected]);

  async function connect(event: FormEvent) {
    event.preventDefault();
    await refresh();
  }

  async function createArticle(event: FormEvent) {
    event.preventDefault();
    setBusy("create"); setError(""); setNotice("");
    try {
      const sources = sourceUrl.trim() ? [{
        url: sourceUrl.trim(),
        title: sourceTitle.trim(),
        publisher: publisher.trim(),
        accessedAt: today(),
        claims: claim.trim() ? [claim.trim()] : [],
      }] : [];
      const data = await request("/api/admin/articles", {
        method: "POST",
        body: JSON.stringify({ title, slug: slug || slugify(title), readerProblem: problem, audience, pillar, sources }),
      });
      setNotice(`Article added to research queue (${data.status}).`);
      setTitle(""); setSlug(""); setProblem(""); setSourceUrl(""); setSourceTitle(""); setPublisher(""); setClaim("");
      await refresh();
      if (data.id) setSelectedId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create article");
    } finally { setBusy(""); }
  }


  async function runDiscovery() {
    setBusy("discover"); setError(""); setNotice("");
    try {
      const data = await request("/api/admin/discover", { method: "POST", body: JSON.stringify({}) });
      setNotice(`Discovery complete: checked ${data.candidatesChecked} topics and added ${data.newIdeas} new ideas. Existing ideas were left unchanged.`);
      setFilter("idea");
      const refreshed = await request("/api/admin/articles?status=idea");
      setArticles(Array.isArray(refreshed.articles) ? refreshed.articles : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Topic discovery failed");
    } finally { setBusy(""); }
  }

  async function runResearch() {
    setBusy("research"); setError(""); setNotice("");
    try {
      const data = await request("/api/admin/research", { method: "POST", body: JSON.stringify({}) });
      setNotice(`Source research complete: checked ${data.candidatesChecked} ideas, collected ${data.completed} discussion records; ${data.failed} could not be researched. No statuses were changed.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Source research failed");
    } finally { setBusy(""); }
  }

  async function saveDraft() {
    if (!selected) return;
    setBusy("save"); setError(""); setNotice("");
    try {
      await request(`/api/admin/articles/${selected._id}`, {
        method: "PATCH", body: JSON.stringify({ draftMarkdown: draft }),
      });
      setNotice("Draft saved.");
      await refresh();
      setSelectedId(selected._id);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save draft"); }
    finally { setBusy(""); }
  }

  async function changeStatus(status: string) {
    if (!selected) return;
    setBusy("status"); setError(""); setNotice("");
    try {
      const payload: Record<string, string> = { status };
      if (status === "approved") payload.reviewNote = reviewNote;
      await request(`/api/admin/articles/${selected._id}`, { method: "PATCH", body: JSON.stringify(payload) });
      setNotice(`Status changed to ${status}.`);
      await refresh();
      setSelectedId(selected._id);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not change status"); }
    finally { setBusy(""); }
  }

  const allowedNext: Record<string, string[]> = {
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

  if (!connected) {
    return (
      <section className="admin-wrap">
        <div className="admin-heading"><span className="eyebrow">Private workspace</span><h1>Editorial <span className="gradient-text">control room</span></h1><p>Connect with your administrator key to manage the private article pipeline. The key stays in this page's memory and is not saved to browser storage.</p></div>
        <form className="admin-panel admin-login" onSubmit={connect}>
          <label htmlFor="admin-token">ADMIN_SECRET</label>
          <input id="admin-token" type="password" autoComplete="current-password" value={token} onChange={(e) => setToken(e.target.value)} required placeholder="Paste your administrator secret" />
          <button className="admin-button" disabled={!token || busy === "refresh"}>{busy === "refresh" ? "Connecting…" : "Connect securely"}</button>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <p className="admin-hint">Your secret is sent only in the Authorization header to this site's protected API. Never share it in chat or add it to public code.</p>
        </form>
      </section>
    );
  }

  return (
    <section className="admin-wrap">
      <div className="admin-topline"><div><span className="eyebrow">Private workspace · Connected</span><h1>Editorial <span className="gradient-text">control room</span></h1><p>Research, draft and review. Nothing is published from this dashboard.</p></div><button className="admin-button admin-button-quiet" onClick={() => { setConnected(false); setToken(""); setArticles([]); setSelectedId(""); }}>Lock workspace</button></div>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-panel">
        <div className="admin-panel-title"><h2>Automatic topic discovery</h2><span>Free · Hacker News</span></div>
        <p className="admin-hint">Search current public discussions and add promising topics to the idea queue. This does not write, approve or publish articles.</p>
        <button className="admin-button" onClick={() => void runDiscovery()} disabled={!!busy}>{busy === "discover" ? "Discovering topics…" : "Run discovery now"}</button>
        <div className="admin-panel-title"><h2>Automated source research</h2><span>Free · Public discussion data</span></div>
        <p className="admin-hint">Collect discussion metrics and up to five highly rated community comments for up to five queued ideas. Comments are opinions, not verified facts. No article status changes.</p>
        <button className="admin-button admin-button-secondary" onClick={() => void runResearch()} disabled={!!busy}>{busy === "research" ? "Researching ideas…" : "Research up to 5 ideas"}</button>
      </div>
      <div className="admin-grid">
        <div className="admin-column">
          <div className="admin-panel">
            <div className="admin-panel-title"><h2>New article brief</h2><span>01 · Queue</span></div>
            <form onSubmit={createArticle} className="admin-form">
              <label>Working title<input value={title} onChange={(e) => { setTitle(e.target.value); if (!slug) setSlug(slugify(e.target.value)); }} required maxLength={180} /></label>
              <label>Slug<input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} required maxLength={180} /></label>
              <label>Reader problem<textarea value={problem} onChange={(e) => setProblem(e.target.value)} required maxLength={1000} rows={3} /></label>
              <label>Audience<input value={audience} onChange={(e) => setAudience(e.target.value)} required maxLength={300} /></label>
              <label>Editorial pillar<input value={pillar} onChange={(e) => setPillar(e.target.value)} required maxLength={120} /></label>
              <details className="admin-source-details"><summary>Add an evidence source (recommended)</summary>
                <label>Source URL<input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://" /></label>
                <label>Source title<input value={sourceTitle} onChange={(e) => setSourceTitle(e.target.value)} /></label>
                <label>Publisher<input value={publisher} onChange={(e) => setPublisher(e.target.value)} /></label>
                <label>Evidence claim<textarea value={claim} onChange={(e) => setClaim(e.target.value)} rows={3} placeholder="Record a specific fact you verified in this source." /></label>
              </details>
              <button className="admin-button" disabled={busy === "create"}>{busy === "create" ? "Adding…" : "Add to research queue"}</button>
            </form>
          </div>
          <div className="admin-panel">
            <div className="admin-panel-title"><h2>Article queue</h2><button className="admin-text-button" onClick={() => void refresh()}>Refresh ↻</button></div>
            <label className="admin-filter">Filter<select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            {articles.length === 0 ? <p className="admin-hint">No articles in this view yet. Add a brief to get started.</p> : <div className="admin-list">{articles.map((article) => <button key={article._id} className={`admin-list-item ${selectedId === article._id ? "is-selected" : ""}`} onClick={() => setSelectedId(article._id)}><span><strong>{article.title}</strong><small>{article.pillar}</small></span><em>{article.status.replaceAll("_", " ")}</em></button>)}</div>}
          </div>
        </div>
        <div className="admin-column">
          <div className="admin-panel admin-detail">
            <div className="admin-panel-title"><h2>Draft & review</h2><span>02 · Editorial</span></div>
            {!selected ? <p className="admin-hint">Select an article from the queue to edit its draft, generate a first pass or move it through review.</p> : <>
              <h3>{selected.title}</h3><p className="admin-meta">{selected.slug} · {selected.sources?.length ?? 0} source(s) · {selected.status.replaceAll("_", " ")}</p>
              <div className="admin-source-list"><strong>Evidence supplied</strong>{selected.sources?.length ? selected.sources.map((source, i) => <div key={source.url + i}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a><small>{source.publisher} · {(source.claims ?? []).length} claim(s)</small></div>) : <p>No source records. Add source claims before generating.</p>}</div>
              {selected.research ? <div className="admin-source-list">
                <strong>Automated discussion research</strong>
                <p><a href={selected.research.discussionUrl} target="_blank" rel="noreferrer">{selected.research.discussionTitle || "Open Hacker News discussion"}</a></p>
                <small>{selected.research.points} points · {selected.research.commentCount} comments · collected {new Date(selected.research.fetchedAt).toLocaleString()}</small>
                <p className="admin-hint">{selected.research.caveat}</p>
                {selected.research.topComments.map((comment, i) => <div key={comment.id ?? i}><strong>{comment.author} · {comment.points} points</strong><p>{comment.text}</p></div>)}
              </div> : <p className="admin-hint">No automated discussion research collected for this idea yet. Use “Research up to 5 ideas” above.</p>}
              <div className="admin-actions"><p className="admin-hint">AI generation is disabled to keep this project strictly zero-cost. Write or paste your draft below, then save it manually.</p></div>
              <label className="admin-draft-label">Draft Markdown<textarea className="admin-draft" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Generate a draft from supplied evidence or write/edit it here." /></label>
              <button className="admin-button admin-button-secondary" onClick={() => void saveDraft()} disabled={!!busy || !draft.trim()}>Save draft</button>
              {selected.qualityNotes?.length ? <div className="admin-warning"><strong>Editorial checks</strong><ul>{selected.qualityNotes.map((note, i) => <li key={i}>{note}</li>)}</ul></div> : null}
              <div className="admin-review">
                <label>Human review note<textarea rows={3} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} placeholder="Record what was checked, corrected and approved. Required for approval." /></label>
                <div className="admin-status-actions">{(allowedNext[selected.status] ?? []).map((status) => <button key={status} className={status === "approved" ? "admin-button" : "admin-button admin-button-quiet"} onClick={() => void changeStatus(status)} disabled={!!busy || (status === "approved" && reviewNote.trim().length < 20)}>{status.replaceAll("_", " ")}</button>)}</div>
              </div>
              <p className="admin-hint">Approval is an editorial decision only. Publishing is intentionally not available here.</p>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}
