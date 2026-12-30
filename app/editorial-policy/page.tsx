import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Editorial policy",
  description: "Our standards for research, AI assistance, fact checking, corrections and commercial disclosures.",
};

export default function EditorialPolicyPage() {
  return (
    <section className="content-page narrow">
      <span className="eyebrow">Trust and transparency</span>
      <h1>Our editorial <span className="gradient-text">standards.</span></h1>
      <p className="lead">Useful publishing depends on accuracy, transparency and a real benefit to the reader.</p>
      <h2>Research and sources</h2>
      <p>We prioritise primary documentation, official product information and other sources with direct knowledge. Important claims should be supported by sources readers can inspect. We do not present unverified claims as established facts.</p>
      <h2>AI-assisted production</h2>
      <p>AI tools may assist with topic research, outlines, drafting and editorial checks. They can make mistakes. Content must pass factual, originality, usefulness and policy checks before publication. Automation is a production aid, not a substitute for accountability.</p>
      <h2>Reviews and comparisons</h2>
      <p>We will distinguish hands-on testing from desk research. We will not claim to have tested a product, interviewed a person or measured a result unless that work actually happened. Pricing and features can change, so time-sensitive details should include a checked date.</p>
      <h2>Corrections</h2>
      <p>Material errors should be corrected promptly. Readers can report a potential error through our contact page. Substantive updates should be reflected in the article&apos;s update information.</p>
      <h2>Advertising and affiliate links</h2>
      <p>Advertising may appear on the site. Some pages may contain clearly disclosed affiliate links that can earn us a commission at no additional cost to the reader. Advertising does not buy editorial conclusions or guaranteed placement in an independent comparison.</p>
      <h2>Publication standard</h2>
      <p>We do not publish pages merely to target keyword variations. Each article should answer a real reader need and contribute original explanation, analysis, examples or utility.</p>
    </section>
  );
}
