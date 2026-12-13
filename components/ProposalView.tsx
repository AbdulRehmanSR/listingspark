import type { AuditResult, Finding } from "@/lib/audit/types";
import type { Agency, Proposal } from "@/lib/proposal/schema";

export function ScoreDial({ score }: { score: number }) {
  const color = score >= 80 ? "#16a34a" : score >= 55 ? "#f59e0b" : "#ef4444";
  return (
    <div className="dial" style={{ background: `conic-gradient(${color} ${score * 3.6}deg, rgba(255,255,255,.25) 0)` }}>
      <div className="dial-inner">
        <div>
          <div className="dial-num" style={{ color }}>{score}</div>
          <div className="dial-label">out of 100</div>
        </div>
      </div>
    </div>
  );
}

interface Props {
  audit: AuditResult;
  proposal: Proposal;
  agency: Agency;
  accent: string;
  watermark: boolean;
}

export default function ProposalView({ audit, proposal, agency, accent, watermark }: Props) {
  const byId = new Map<string, Finding>(audit.findings.map((f) => [f.id, f]));
  const site = audit.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const date = new Date(audit.checkedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const s = audit.speed;
  const style = { ["--accent" as string]: accent } as React.CSSProperties;

  return (
    <article className="doc" style={style}>
      <header className="doc-cover">
        <div>
          <div className="doc-meta" style={{ marginBottom: 10 }}>Website growth proposal · {date}</div>
          <h1>{proposal.headline}</h1>
          <div className="doc-meta">
            Prepared for <strong>{audit.businessName}</strong> ({site})
            <br />
            by <strong>{agency.yourName ? `${agency.yourName}, ${agency.agencyName}` : agency.agencyName}</strong>
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <ScoreDial score={audit.score} />
          <div className="doc-meta" style={{ marginTop: 8, fontSize: "0.8rem" }}>Website health score</div>
        </div>
      </header>

      <div className="doc-body">
        <section className="doc-section">
          <div className="doc-kicker">Summary</div>
          <p style={{ fontSize: "1.08rem" }}>{proposal.summary}</p>
        </section>

        {(audit.screenshots.mobile || audit.screenshots.desktop || s.mobileScore !== undefined) && (
          <section className="doc-section">
            <div className="doc-kicker">How your site looks today</div>
            {(audit.screenshots.mobile || audit.screenshots.desktop) && (
              <div className="shots">
                {audit.screenshots.mobile && (
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={audit.screenshots.mobile} alt={`${audit.businessName} on a phone`} />
                    <div className="shot-label">On a phone</div>
                  </div>
                )}
                {audit.screenshots.desktop && (
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={audit.screenshots.desktop} alt={`${audit.businessName} on a computer`} />
                    <div className="shot-label">On a computer</div>
                  </div>
                )}
              </div>
            )}
            {s.mobileScore !== undefined && (
              <div className="speed-row">
                <span className="speed-chip">📱 Mobile speed: <strong>{s.mobileScore}/100</strong></span>
                {s.desktopScore !== undefined && <span className="speed-chip">💻 Desktop speed: <strong>{s.desktopScore}/100</strong></span>}
                {s.lcpSeconds !== undefined && <span className="speed-chip">⏱ Main content appears after <strong>{s.lcpSeconds}s</strong></span>}
              </div>
            )}
          </section>
        )}

        <section className="doc-section">
          <div className="doc-kicker">What we found</div>
          <h2>The problems costing you customers</h2>
          {proposal.issues.map((i, n) => {
            const f = byId.get(i.findingId);
            const sev = f?.severity ?? "medium";
            return (
              <div key={`${i.findingId}-${n}`} className={`issue ${sev}`}>
                <h3>
                  <span>{n + 1}. {i.headline}</span>
                  <span className={`sev ${sev}`}>{sev === "high" ? "High impact" : sev === "medium" ? "Medium" : "Minor"}</span>
                </h3>
                <p>{i.whyItMatters}</p>
                {f && <div className="evidence">🔎 {f.evidence}</div>}
                <div className="fixline"><strong>Fix:</strong> {i.fix}</div>
              </div>
            );
          })}
        </section>

        {audit.passes.length > 0 && (
          <section className="doc-section">
            <div className="doc-kicker">Credit where it&apos;s due</div>
            <h2>What&apos;s already working</h2>
            <div className="goodlist">
              {audit.passes.map((p) => <span key={p.id} className="good">✓ {p.title}</span>)}
            </div>
          </section>
        )}

        <section className="doc-section">
          <div className="doc-kicker">The opportunity</div>
          <p style={{ fontSize: "1.05rem" }}>{proposal.opportunity}</p>
        </section>

        <section className="doc-section">
          <div className="doc-kicker">How we can help</div>
          <h2>Options</h2>
          <div className="packages">
            {proposal.packages.slice(0, 2).map((p, idx) => (
              <div key={p.name} className={`package ${idx === 1 ? "featured" : ""}`}>
                <h3 style={{ margin: 0 }}>{p.name}</h3>
                <div className="pprice">{idx === 0 && agency.priceFrom ? `From ${agency.priceFrom}` : "Tailored quote"}</div>
                <p className="muted" style={{ margin: 0 }}>{p.description}</p>
                <ul>{p.includes.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="doc-section">
          <div className="doc-kicker">Timeline</div>
          <div className="timeline">
            {proposal.timeline.map((t) => (
              <div key={t.when + t.what}><strong>{t.when}:</strong> {t.what}</div>
            ))}
          </div>
        </section>

        <section className="doc-section cta-box">
          <h2 style={{ marginBottom: 6 }}>Next step</h2>
          <p style={{ margin: 0 }}>
            Reply to this proposal or get in touch to book a quick 15-minute call, and we&apos;ll walk you through every fix.
            {agency.contact && <><br /><strong>{agency.contact}</strong></>}
          </p>
        </section>
      </div>

      {watermark && (
        <div className="watermark">
          Made with <a href="/" target="_blank">PitchShot</a>: website proposals in 60 seconds
        </div>
      )}
    </article>
  );
}
