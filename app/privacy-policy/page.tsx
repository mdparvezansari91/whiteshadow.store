import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "Privacy information for visitors to White Shadow.",
};

export default function PrivacyPolicyPage() {
  return (
    <section className="content-page narrow">
      <span className="eyebrow">Legal information</span>
      <h1>Privacy <span className="gradient-text">policy.</span></h1>
      <p className="lead">This page explains the privacy practices that should apply when you use whiteshadow.store.</p>
      <h2>Information and site operations</h2>
      <p>Our hosting and security providers may process technical information such as IP address, browser type, device information and request logs to deliver and protect the website.</p>
      <h2>Cookies, analytics and advertising</h2>
      <p>We may use analytics and advertising services in the future. These providers may use cookies or similar technologies subject to their own policies and the consent requirements that apply in your location. We will update this policy and implement appropriate consent controls before enabling non-essential tracking or personalised advertising where consent is required.</p>
      <h2>Contact messages</h2>
      <p>If you email us, we will use the information you provide to respond and handle your enquiry. Do not send passwords, payment details or other sensitive information by email.</p>
      <h2>Your choices and rights</h2>
      <p>Privacy rights depend on where you live. You may contact us to ask about personal information associated with an enquiry. Applicable law may provide additional rights, including access, correction, deletion or objection.</p>
      <h2>Policy updates</h2>
      <p>We may update this page as site features and legal requirements change. This policy is a launch draft and must be reviewed against the actual analytics, advertising, hosting and consent configuration before production monetisation is enabled.</p>
      <p className="fine-print">Last reviewed: December 30, 2026.</p>
    </section>
  );
}
