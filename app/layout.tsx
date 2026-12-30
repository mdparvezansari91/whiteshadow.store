import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "White Shadow — Practical AI & Software Guides",
    template: "%s | White Shadow",
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    title: "White Shadow — Work smarter. Choose better tools.",
    description: site.description,
    url: site.url,
  },
  twitter: {
    card: "summary_large_image",
    title: "White Shadow — Practical AI & Software Guides",
    description: site.description,
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="site-shell">
          <header className="site-header">
            <Link className="brand" href="/" aria-label="White Shadow home">
              <span className="brand-mark">W</span>
              <span>white<span className="brand-light">shadow</span></span>
            </Link>
            <nav aria-label="Main navigation">
              <Link href="/guides">Guides</Link>
              <Link href="/about">About</Link>
              <Link href="/editorial-policy">Our standards</Link>
            </nav>
          </header>
          <main>{children}</main>
          <footer className="site-footer">
            <div>
              <Link className="footer-brand" href="/">whiteshadow.store</Link>
              <p>{site.description}</p>
            </div>
            <div className="footer-links">
              <Link href="/about">About</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/editorial-policy">Editorial policy</Link>
              <Link href="/privacy-policy">Privacy</Link>
            </div>
            <small>© {new Date().getFullYear()} White Shadow. All rights reserved.</small>
          </footer>
        </div>
      </body>
    </html>
  );
}
