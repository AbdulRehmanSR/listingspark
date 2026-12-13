import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "PitchShot: turn any website into a winning client proposal",
  description:
    "Paste a prospect's website. PitchShot audits it for speed, mobile, SEO, broken links and trust signals, then writes a branded proposal and cold email in about a minute.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container no-print">
          <nav className="nav">
            <Link href="/" className="logo">
              <span className="logo-mark">⚡</span> PitchShot
            </Link>
            <div className="nav-links">
              <Link href="/#how">How it works</Link>
              <Link href="/#pricing">Pricing</Link>
              <Link href="/app" className="btn btn-primary btn-sm">Open app</Link>
            </div>
          </nav>
        </div>
        {children}
        <footer className="footer no-print">
          <div className="container">© {new Date().getFullYear()} PitchShot. Find the problems. Win the client.</div>
        </footer>
      </body>
    </html>
  );
}
