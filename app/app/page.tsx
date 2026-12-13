"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadAccount, remaining, saveAccount, type Account, type HistoryItem } from "@/lib/account";
import { PLANS, PLATFORMS, TONES, type Platform, type Tone } from "@/lib/plans";
import type { Listing } from "@/lib/schema";

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
    >
      {done ? "Copied ✓" : "Copy"}
    </button>
  );
}

function Block({ title, copy, children }: { title: string; copy: string; children: React.ReactNode }) {
  return (
    <div className="output-block">
      <div className="output-head">
        <h3>{title}</h3>
        <CopyButton text={copy} />
      </div>
      {children}
    </div>
  );
}

export default function AppPage() {
  const [acc, setAcc] = useState<Account | null>(null);
  const [productName, setProductName] = useState("");
  const [details, setDetails] = useState("");
  const [audience, setAudience] = useState("");
  const [platform, setPlatform] = useState<Platform>("Shopify");
  const [tone, setTone] = useState<Tone>("Friendly");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listing, setListing] = useState<Listing | null>(null);
  const [demo, setDemo] = useState(false);
  const [variant, setVariant] = useState(0);
  const [upgraded, setUpgraded] = useState(false);

  useEffect(() => {
    setAcc(loadAccount());
    setUpgraded(new URLSearchParams(window.location.search).has("upgraded"));
  }, []);

  if (!acc) return null;
  const plan = PLANS[acc.plan];
  const left = remaining(acc);
  const outOfCredits = left === 0;

  function update(next: Account) {
    saveAccount(next);
    setAcc(next);
  }

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (!acc || outOfCredits) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName,
          details,
          audience,
          platform,
          tone,
          brandVoice: acc.plan === "pro" ? acc.brandVoice : "",
          variants: plan.variants,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setListing(data.listing);
      setDemo(data.demo);
      setVariant(0);
      const item: HistoryItem = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        productName,
        platform,
        listing: data.listing,
      };
      update({ ...acc, usageCount: acc.usageCount + 1, history: [item, ...acc.history].slice(0, 50) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const description = listing?.descriptions[variant] ?? "";
  const fullListing = listing
    ? [listing.title, description, listing.bullets.map((b) => `• ${b}`).join("\n"), `Tags: ${listing.tags.join(", ")}`].join(
        "\n\n",
      )
    : "";

  return (
    <main className="container">
      <div className="usage-bar">
        <span>
          <span className={`pill ${acc.plan === "pro" ? "pill-pro" : ""}`}>{plan.name}</span>{" "}
          {left === null ? "Unlimited listings" : `${left} of ${plan.monthlyLimit} free listings left this month`}
        </span>
        {acc.plan === "free" ? (
          <Link href="/checkout" className="btn btn-primary btn-sm">
            Upgrade to Pro: ${PLANS.pro.price}/mo
          </Link>
        ) : (
          <button className="btn btn-ghost btn-sm" onClick={() => update({ ...acc, plan: "free" })}>
            Cancel Pro (demo)
          </button>
        )}
      </div>

      {upgraded && acc.plan === "pro" && (
        <div className="alert alert-info">Welcome to Pro! You now have unlimited listings, 3 variants and brand voice.</div>
      )}

      <div className="app-layout">
        <form className="card" onSubmit={generate}>
          <div className="field">
            <label htmlFor="name">Product name</label>
            <input id="name" type="text" value={productName} onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Ceramic pour-over coffee set" required minLength={2} maxLength={120} />
          </div>
          <div className="field">
            <label htmlFor="details">
              Product details <span className="hint">· features, materials, sizes</span>
            </label>
            <textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)}
              placeholder="handmade stoneware, dripper + 400ml carafe, matte sand glaze, dishwasher safe"
              required minLength={5} maxLength={2000} />
          </div>
          <div className="field">
            <label htmlFor="audience">
              Ideal customer <span className="hint">· optional</span>
            </label>
            <input id="audience" type="text" value={audience} onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. home baristas, gift shoppers" maxLength={200} />
          </div>
          <div className="row-2">
            <div className="field">
              <label htmlFor="platform">Marketplace</label>
              <select id="platform" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
                {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="tone">Tone</label>
              <select id="tone" value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
                {TONES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className={`field ${acc.plan === "free" ? "locked" : ""}`}>
            <label htmlFor="voice">
              Brand voice <span className="hint">· {acc.plan === "pro" ? "saved for every listing" : "Pro feature"}</span>
            </label>
            <textarea id="voice" value={acc.brandVoice} disabled={acc.plan === "free"} style={{ minHeight: 70 }}
              onChange={(e) => update({ ...acc, brandVoice: e.target.value })} maxLength={1000}
              placeholder="e.g. Warm and down-to-earth. Short sentences. We say 'folks', never 'consumers'." />
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {outOfCredits ? (
            <Link href="/checkout" className="btn btn-primary" style={{ width: "100%" }}>
              You&apos;ve used your free listings. Upgrade for unlimited
            </Link>
          ) : (
            <button className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
              {loading ? <><span className="spinner" /> Writing your listing…</> : "✦ Generate listing"}
            </button>
          )}
        </form>

        <section>
          <div className="card">
            {!listing ? (
              <div className="empty">
                <h3>Your listing will appear here</h3>
                <p>Fill in the product details and hit Generate.</p>
              </div>
            ) : (
              <>
                {demo && (
                  <div className="alert alert-info">
                    Demo mode: this is sample copy. Add an <code>ANTHROPIC_API_KEY</code> to generate real AI listings.
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
                  <CopyButton text={fullListing} />
                </div>
                <Block title="Title" copy={listing.title}>
                  <div className="output-text"><strong>{listing.title}</strong></div>
                </Block>
                <Block title="Description" copy={description}>
                  {listing.descriptions.length > 1 && (
                    <div className="tabs">
                      {listing.descriptions.map((_, i) => (
                        <button key={i} type="button" className={`tab ${i === variant ? "active" : ""}`}
                          onClick={() => setVariant(i)}>
                          Variant {i + 1}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="output-text">{description}</div>
                  {acc.plan === "free" && (
                    <p className="muted" style={{ fontSize: "0.85rem", marginTop: 8 }}>
                      Want 3 variants to A/B test? <Link href="/checkout">Upgrade to Pro</Link>
                    </p>
                  )}
                </Block>
                <Block title="Bullet points" copy={listing.bullets.map((b) => `• ${b}`).join("\n")}>
                  <div className="output-text">{listing.bullets.map((b) => `• ${b}`).join("\n")}</div>
                </Block>
                <Block title="Meta description" copy={listing.metaDescription}>
                  <div className="output-text">{listing.metaDescription}</div>
                </Block>
                <Block title="Tags" copy={listing.tags.join(", ")}>
                  <div className="tags">
                    {listing.tags.map((t) => <span key={t} className="tag">{t}</span>)}
                  </div>
                </Block>
              </>
            )}
          </div>

          {acc.history.length > 0 && (
            <div className="card" style={{ marginTop: 20 }}>
              <h3 style={{ fontSize: "1rem" }}>Recent listings</h3>
              {(acc.plan === "pro" ? acc.history : acc.history.slice(0, 3)).map((h) => (
                <div key={h.id} className="history-item">
                  <span>
                    {h.productName} <span className="muted">· {h.platform}</span>
                  </span>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setListing(h.listing); setVariant(0); }}>
                    Open
                  </button>
                </div>
              ))}
              {acc.plan === "free" && acc.history.length > 3 && (
                <p className="muted" style={{ fontSize: "0.85rem", margin: "10px 0 0" }}>
                  Full history is a Pro feature.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
