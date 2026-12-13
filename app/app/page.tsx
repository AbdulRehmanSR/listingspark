"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import ProposalView, { ScoreDial } from "@/components/ProposalView";
import { loadAccount, remaining, saveAccount, type Account, type SavedProposal } from "@/lib/account";
import type { AuditResult } from "@/lib/audit/types";
import { PLANS } from "@/lib/plans";
import type { Agency, Proposal } from "@/lib/proposal/schema";

type Stage = "idle" | "auditing" | "writing" | "done";

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={async () => {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1200);
    }}>
      {done ? "Copied ✓" : label}
    </button>
  );
}

function AgencyForm({ initial, onSave }: { initial: Agency | null; onSave: (a: Agency) => void }) {
  const [a, setA] = useState<Agency>(initial ?? { agencyName: "", yourName: "", services: "", priceFrom: "", contact: "" });
  const set = (k: keyof Agency) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setA({ ...a, [k]: e.target.value });
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); onSave(a); }}>
      <h2 style={{ fontSize: "1.25rem" }}>First, your details</h2>
      <p className="muted" style={{ marginBottom: 16 }}>These go on every proposal. You only do this once.</p>
      <div className="row-2">
        <div className="field">
          <label htmlFor="agencyName">Business / agency name</label>
          <input id="agencyName" type="text" required maxLength={80} value={a.agencyName} onChange={set("agencyName")} placeholder="e.g. Brightside Web Studio" />
        </div>
        <div className="field">
          <label htmlFor="yourName">Your name <span className="hint">· optional</span></label>
          <input id="yourName" type="text" maxLength={80} value={a.yourName} onChange={set("yourName")} placeholder="e.g. Sam Carter" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="services">What you offer <span className="hint">· helps tailor the proposal</span></label>
        <textarea id="services" maxLength={600} value={a.services} onChange={set("services")} placeholder="e.g. Website redesigns, local SEO, Google Ads, speed optimisation" />
      </div>
      <div className="row-2">
        <div className="field">
          <label htmlFor="priceFrom">Projects start from <span className="hint">· optional</span></label>
          <input id="priceFrom" type="text" maxLength={20} value={a.priceFrom} onChange={set("priceFrom")} placeholder="e.g. $750" />
        </div>
        <div className="field">
          <label htmlFor="contact">Contact shown on proposals</label>
          <input id="contact" type="text" maxLength={160} value={a.contact} onChange={set("contact")} placeholder="e.g. sam@brightside.studio · +1 555 0100" />
        </div>
      </div>
      <button className="btn btn-primary">Save details</button>
    </form>
  );
}

export default function AppPage() {
  const [acc, setAcc] = useState<Account | null>(null);
  const [editingAgency, setEditingAgency] = useState(false);
  const [url, setUrl] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState("");
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [demo, setDemo] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setAcc(loadAccount());
    const params = new URLSearchParams(window.location.search);
    if (params.get("url")) setUrl(params.get("url")!);
    if (params.has("upgraded")) setNotice("Welcome to Pro! Unlimited proposals, your brand colour and no PitchShot footer.");
  }, []);

  if (!acc) return null;
  const plan = PLANS[acc.plan];
  const left = remaining(acc);
  const isPro = acc.plan === "pro";
  const busy = stage === "auditing" || stage === "writing";

  function update(next: Account) {
    saveAccount(next);
    setAcc(next);
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!acc?.agency || busy) return;
    if (left === 0) return;
    setError("");
    setAudit(null);
    setProposal(null);
    setStage("auditing");
    try {
      const r1 = await fetch("/api/audit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const d1 = await r1.json();
      if (!r1.ok) throw new Error(d1.error ?? "Couldn't check that website.");
      const a: AuditResult = d1.audit;
      setAudit(a);
      setStage("writing");
      const { screenshots: _omit, ...auditForAi } = a;
      void _omit;
      const r2 = await fetch("/api/proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit: auditForAi, agency: acc.agency }),
      });
      const d2 = await r2.json();
      if (!r2.ok) throw new Error(d2.error ?? "Couldn't write the proposal.");
      setProposal(d2.proposal);
      setDemo(d2.demo);
      setStage("done");
      const saved: SavedProposal = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        audit: { ...a, screenshots: {} },
        proposal: d2.proposal,
      };
      update({ ...acc, usageCount: acc.usageCount + 1, history: [saved, ...acc.history].slice(0, 30) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStage("idle");
    }
  }

  function openSaved(h: SavedProposal) {
    setAudit(h.audit);
    setProposal(h.proposal);
    setStage("done");
    setDemo(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const step = (s: Stage, label: string, order: number) => {
    const idx = { idle: -1, auditing: 0, writing: 1, done: 2 }[stage];
    const cls = idx > order ? "done" : idx === order ? "active" : "";
    return (
      <div className={`progress-step ${cls}`}>
        {idx > order ? "✓" : idx === order ? <span className="spinner" /> : "○"} {label}
      </div>
    );
  };

  return (
    <main className="container">
      <div className="topbar no-print">
        <span>
          <span className={`pill ${isPro ? "pill-pro" : ""}`}>{plan.name}</span>{" "}
          {left === null ? "Unlimited proposals" : `${left} of ${plan.monthlyLimit} free proposals left this month`}
        </span>
        <span style={{ display: "flex", gap: 8 }}>
          {acc.agency && !editingAgency && (
            <button className="btn btn-ghost btn-sm" onClick={() => setEditingAgency(true)}>Edit my details</button>
          )}
          {isPro ? (
            <button className="btn btn-ghost btn-sm" onClick={() => update({ ...acc, plan: "free" })}>Cancel Pro (demo)</button>
          ) : (
            <Link href="/checkout" className="btn btn-primary btn-sm">Upgrade to Pro: ${PLANS.pro.price}/mo</Link>
          )}
        </span>
      </div>

      {notice && <div className="alert alert-info no-print">{notice}</div>}

      {!acc.agency || editingAgency ? (
        <AgencyForm initial={acc.agency} onSave={(agency) => { update({ ...acc, agency }); setEditingAgency(false); }} />
      ) : (
        <div className="card no-print">
          <h2 style={{ fontSize: "1.3rem" }}>Paste a prospect&apos;s website</h2>
          <form className="url-bar" onSubmit={run}>
            <input type="text" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="e.g. joesplumbing.com" required disabled={busy} aria-label="Prospect website" />
            {left === 0 ? (
              <Link href="/checkout" className="btn btn-primary">Upgrade for more</Link>
            ) : (
              <button className="btn btn-primary" disabled={busy}>
                {busy ? <><span className="spinner" /> Working…</> : "⚡ Create proposal"}
              </button>
            )}
          </form>
          {left === 0 && <p className="muted" style={{ margin: "10px 0 0" }}>You&apos;ve used this month&apos;s free proposals. Pro gives you unlimited.</p>}
          {isPro && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
              <label htmlFor="brand" className="muted" style={{ fontSize: "0.9rem" }}>Proposal brand colour</label>
              <input id="brand" type="color" value={acc.brandColor} onChange={(e) => update({ ...acc, brandColor: e.target.value })} />
            </div>
          )}
          {stage !== "idle" && stage !== "done" && (
            <div className="progress">
              {step("auditing", "Checking the website: speed, mobile, SEO, links, trust signals", 0)}
              {step("writing", "Writing your personalised proposal and cold email", 1)}
            </div>
          )}
          {audit && stage === "writing" && (
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16 }}>
              <div style={{ background: "#1e1b4b", borderRadius: "50%", padding: 4 }}><ScoreDial score={audit.score} /></div>
              <div>
                <strong>{audit.businessName}</strong> scored {audit.score}/100
                <br />
                <span className="muted">{audit.findings.length} problems found. Writing the proposal…</span>
              </div>
            </div>
          )}
          {error && <div className="alert alert-error">{error}</div>}
        </div>
      )}

      {audit && proposal && acc.agency && (
        <div className="result-layout">
          <div>
            {demo && (
              <div className="alert alert-info no-print">
                Demo mode: the website audit is real, but the proposal text is a template. Add an <code>ANTHROPIC_API_KEY</code> for AI-tailored writing.
              </div>
            )}
            <ProposalView audit={audit} proposal={proposal} agency={acc.agency} accent={isPro ? acc.brandColor : "#4f46e5"} watermark={!isPro} />
          </div>
          <aside className="side">
            <div className="card">
              <h3 style={{ fontSize: "1rem" }}>Send it</h3>
              <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => window.print()}>⬇ Download PDF</button>
              <p className="muted" style={{ fontSize: "0.8rem", margin: "8px 0 0" }}>In the print window, choose &quot;Save as PDF&quot;.</p>
            </div>
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>Cold email</h3>
                <CopyButton text={`Subject: ${proposal.email.subject}\n\n${proposal.email.body}`} />
              </div>
              <div className="email-box"><strong>Subject: {proposal.email.subject}</strong>{"\n\n"}{proposal.email.body}</div>
            </div>
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>Follow-up (day 3)</h3>
                {isPro && <CopyButton text={`Subject: ${proposal.followUp.subject}\n\n${proposal.followUp.body}`} />}
              </div>
              {isPro ? (
                <div className="email-box"><strong>Subject: {proposal.followUp.subject}</strong>{"\n\n"}{proposal.followUp.body}</div>
              ) : (
                <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
                  Most deals close on the follow-up. <Link href="/checkout">Upgrade to Pro</Link> to unlock it.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}

      {acc.history.length > 0 && (
        <div className="card no-print" style={{ marginTop: 24 }}>
          <h3 style={{ fontSize: "1rem" }}>Your proposals</h3>
          {(isPro ? acc.history : acc.history.slice(0, 3)).map((h) => (
            <div key={h.id} className="history-item">
              <span>
                <strong>{h.audit.businessName}</strong> <span className="muted">· score {h.audit.score} · {new Date(h.createdAt).toLocaleDateString()}</span>
              </span>
              <button className="btn btn-ghost btn-sm" onClick={() => openSaved(h)}>Open</button>
            </div>
          ))}
          {!isPro && acc.history.length > 3 && <p className="muted" style={{ fontSize: "0.85rem", margin: "10px 0 0" }}>Full history is a Pro feature.</p>}
        </div>
      )}
    </main>
  );
}
