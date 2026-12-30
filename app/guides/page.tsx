import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Guides",
  description: "Practical guides to choosing and using AI and software tools.",
};

export default function GuidesPage() {
  return (
    <section className="content-page">
      <span className="eyebrow">The knowledge library</span>
      <h1>Guides that help<br /><span className="gradient-text">you move forward.</span></h1>
      <p className="lead">
        We are building a focused library of practical explainers, workflow
        tutorials and evidence-led software comparisons.
      </p>
      <div className="empty-library">
        <span className="empty-icon">✳</span>
        <h2>Our first guides are in the works.</h2>
        <p>We are prioritising topics where we can offer clear, original and genuinely useful answers.</p>
        <Link className="text-link" href="/editorial-policy">How we select and review topics <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}
