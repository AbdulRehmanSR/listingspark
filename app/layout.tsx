import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ListingSpark: AI product descriptions that sell",
  description:
    "Turn rough product notes into SEO-ready titles, descriptions, bullet points and tags for Shopify, Amazon, Etsy and eBay in seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <nav className="nav">
            <Link href="/" className="logo">
              <span className="logo-mark">✦</span> ListingSpark
            </Link>
            <div className="nav-links">
              <Link href="/#how">How it works</Link>
              <Link href="/#pricing">Pricing</Link>
              <Link href="/app" className="btn btn-primary btn-sm">
                Open app
              </Link>
            </div>
          </nav>
        </div>
        {children}
        <footer className="footer">
          <div className="container">© {new Date().getFullYear()} ListingSpark. Write less, sell more.</div>
        </footer>
      </body>
    </html>
  );
}
