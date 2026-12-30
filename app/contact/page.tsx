import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the White Shadow editorial team.",
};

export default function ContactPage() {
  return (
    <section className="content-page narrow">
      <span className="eyebrow">Get in touch</span>
      <h1>We welcome <span className="gradient-text">your feedback.</span></h1>
      <p className="lead">Found an error, have a topic suggestion or want to discuss a partnership? We would like to hear from you.</p>
      <div className="contact-panel">
        <h2>Editorial and general enquiries</h2>
        <p>Send a message to <a href="mailto:hello@whiteshadow.store">hello@whiteshadow.store</a>.</p>
        <p className="fine-print">For corrections, include the page URL and the specific statement you believe needs attention.</p>
      </div>
    </section>
  );
}
