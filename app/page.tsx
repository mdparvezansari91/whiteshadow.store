import Link from "next/link";

const pillars = [
  {
    number: "01",
    title: "Understand the options",
    description:
      "Plain-English explainers that make software features, plans and trade-offs easier to understand.",
  },
  {
    number: "02",
    title: "Build better workflows",
    description:
      "Practical, step-by-step ways to use digital tools to save time and reduce repetitive work.",
  },
  {
    number: "03",
    title: "Choose with confidence",
    description:
      "Decision frameworks and comparison guides focused on real needs—not hype or empty rankings.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="status-dot" /> Independent digital guides</span>
          <h1>Make technology<br /><span className="gradient-text">work for you.</span></h1>
          <p className="hero-description">
            Clear explanations, useful workflows and thoughtful guides to AI
            and software—so you can spend less time comparing tools and more
            time doing meaningful work.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/guides">Explore our guides <span aria-hidden="true">↗</span></Link>
            <Link className="text-link" href="/about">How we work <span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <div className="hero-art" aria-label="Abstract illustration of connected digital workflows">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="core"><span>W</span><small>WORK<br />SMARTER</small></div>
          <span className="orbit-node node-one">AI</span>
          <span className="orbit-node node-two">↗</span>
          <span className="orbit-node node-three">✳</span>
          <span className="orbit-node node-four">⌘</span>
        </div>
      </section>

      <section className="trust-strip" aria-label="Our approach">
        <span>Practical over promotional</span><i />
        <span>Clarity over complexity</span><i />
        <span>Useful by design</span>
      </section>

      <section className="section section-intro">
        <div className="section-heading">
          <span className="eyebrow">A better way to navigate digital work</span>
          <h2>Less noise. <span className="muted-heading">More useful insight.</span></h2>
          <p>Technology changes quickly. Good decisions start with information you can actually use.</p>
        </div>
        <div className="pillar-grid">
          {pillars.map((pillar) => (
            <article className="pillar-card" key={pillar.number}>
              <span className="card-number">{pillar.number}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="editorial-note">
        <div>
          <span className="eyebrow">Our editorial promise</span>
          <h2>Useful first.<br />Always.</h2>
        </div>
        <div className="editorial-copy">
          <p>
            We aim to publish information that helps readers make a decision,
            solve a problem or understand a tool. We distinguish researched
            facts from opinion, identify sources and explain meaningful
            limitations.
          </p>
          <Link className="text-link" href="/editorial-policy">Read our editorial standards <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="closing-cta">
        <span className="eyebrow">Start with a clearer view</span>
        <h2>Find the tools and ideas<br />that move your work forward.</h2>
        <Link className="button button-light" href="/guides">Browse the guides <span aria-hidden="true">↗</span></Link>
      </section>
    </>
  );
}
