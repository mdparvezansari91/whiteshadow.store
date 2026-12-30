import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About White Shadow",
  description: "Learn about White Shadow and our approach to practical technology publishing.",
};

export default function AboutPage() {
  return (
    <section className="content-page narrow">
      <span className="eyebrow">About us</span>
      <h1>Technology should make life <span className="gradient-text">simpler.</span></h1>
      <p className="lead">White Shadow is an independent digital publication focused on practical AI, software and productivity.</p>
      <h2>What we are here to do</h2>
      <p>We help readers understand unfamiliar tools, compare realistic options and build workflows that solve everyday problems. Our goal is to make complex digital topics approachable without hiding important trade-offs.</p>
      <h2>How we work</h2>
      <p>Research and automation can help us work efficiently, but they do not replace responsibility for accuracy. We aim to verify important claims, link to primary sources where possible, clearly label commercial relationships and correct material errors.</p>
      <p>White Shadow may earn revenue through advertising and, where clearly disclosed, affiliate links. Commercial relationships do not determine our conclusions.</p>
    </section>
  );
}
