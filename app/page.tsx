import Link from "next/link";
import { PLANS } from "@/lib/plans";

const STEPS = [
  { t: "Paste their website", d: "Any local business, shop or startup you'd like as a client." },
  { t: "We audit it in seconds", d: "Speed, mobile, Google SEO, broken links, contact buttons, reviews, tracking and more. Real checks, real evidence." },
  { t: "Send a proposal that wins", d: "A branded PDF that shows the owner exactly what's costing them customers, plus a ready-to-send cold email." },
];

const CHECKS = [
  "Mobile page speed (Google PageSpeed)",
  "Works properly on phones",
  "Secure HTTPS",
  "Google title & description",
  "Main headline",
  "Broken links",
  "Tap-to-call & contact form",
  "Clear call-to-action",
  "Reviews & testimonials",
  "Analytics tracking",
  "Social share previews",
  "Image alt text",
  "Structured business data",
  "Sitemap for Google",
  "Out-of-date footer & favicon",
];

const FAQ = [
  { q: "Is the audit real or made up by AI?", a: "Real. PitchShot downloads the website and runs 15 checks in code (plus Google's own PageSpeed test). Every problem in the proposal comes with the evidence we measured. AI only writes the wording, and it isn't allowed to invent problems or numbers." },
  { q: "Who is PitchShot for?", a: "Freelance web designers, SEO consultants, marketing agencies and anyone who sells website or marketing services to small businesses." },
  { q: "Can I put my own branding on proposals?", a: "Yes. Your name, agency and contact details are on every proposal. Pro also lets you use your brand colour and removes the PitchShot footer." },
  { q: "Can I cancel any time?", a: "Yes. Pro is monthly with no contract." },
];

export default function Home() {
  return (
    <main>
      <section className="hero container">
        <span className="eyebrow">For freelancers & agencies</span>
        <h1>
          Paste a website. <span className="grad">Get a proposal that wins the client.</span>
        </h1>
        <p className="lead">
          PitchShot audits any business&apos;s website and turns the problems it finds into a branded, persuasive proposal
          and cold email in about 60 seconds.
        </p>
        <form className="hero-form" action="/app" method="get">
          <input name="url" type="text" inputMode="url" placeholder="Paste a prospect's website, e.g. joesplumbing.com" aria-label="Prospect website" />
          <button className="btn btn-primary btn-lg">⚡ Create proposal</button>
        </form>
        <p className="hero-note">3 free proposals every month · No credit card needed</p>
      </section>

      <section className="section container" style={{ paddingTop: 24 }}>
        <div className="card" style={{ maxWidth: 860, margin: "0 auto", padding: 0, overflow: "hidden" }}>
          <div style={{ background: "linear-gradient(135deg,#4f46e5,#1e1b4b)", color: "#fff", padding: "28px 32px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
            <div>
              <div style={{ opacity: 0.8, fontSize: "0.85rem" }}>Website growth proposal</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, letterSpacing: "-0.02em" }}>6 things costing Joe&apos;s Plumbing customers</div>
            </div>
            <div style={{ width: 86, height: 86, borderRadius: "50%", background: "conic-gradient(#ef4444 151deg, rgba(255,255,255,.25) 0)", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <div style={{ width: 68, height: 68, borderRadius: "50%", background: "#fff", color: "#ef4444", display: "grid", placeItems: "center", fontWeight: 800, fontSize: "1.5rem" }}>42</div>
            </div>
          </div>
          <div style={{ padding: "22px 32px" }}>
            {[
              ["high", "Slow to load on mobile", "Google PageSpeed mobile score: 23/100. The main content takes 7.8s to appear on a phone."],
              ["high", "Hard for visitors to get in touch", "No tap-to-call phone link and no contact form on the homepage."],
              ["medium", "No reviews or testimonials shown", "No reviews, ratings or testimonials were found on the homepage."],
            ].map(([sev, t, ev]) => (
              <div key={t} className={`issue ${sev}`}>
                <h3><span>{t}</span><span className={`sev ${sev}`}>{sev === "high" ? "High impact" : "Medium"}</span></h3>
                <div className="evidence" style={{ marginBottom: 0 }}>🔎 {ev}</div>
              </div>
            ))}
            <p className="muted" style={{ textAlign: "center", margin: "6px 0 0", fontSize: "0.85rem" }}>Example proposal: the real one is a full branded PDF with fixes, packages and a timeline.</p>
          </div>
        </div>
      </section>

      <section id="how" className="section container">
        <h2 className="section-title">How it works</h2>
        <p className="section-sub">From a cold prospect to a professional pitch in about a minute.</p>
        <div className="grid-3">
          {STEPS.map((s, i) => (
            <div key={s.t} className="card">
              <div className="step-num">{i + 1}</div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section container">
        <h2 className="section-title">15 real checks on every website</h2>
        <p className="section-sub">Not AI guesses. Every problem in your proposal comes with proof the owner can verify.</p>
        <div className="checks-grid">
          {CHECKS.map((c) => <div key={c} className="check-pill">{c}</div>)}
        </div>
      </section>

      <section id="pricing" className="section container">
        <h2 className="section-title">Pays for itself with one client</h2>
        <p className="section-sub">One won project covers years of PitchShot.</p>
        <div className="pricing">
          {Object.values(PLANS).map((p) => (
            <div key={p.id} className={`card ${p.id === "pro" ? "plan-featured" : ""}`}>
              {p.id === "pro" && <span className="badge">Most popular</span>}
              <h3>{p.name}</h3>
              <div className="price">${p.price}<small>/month</small></div>
              <ul className="checklist">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              {p.id === "pro" ? (
                <Link href="/checkout" className="btn btn-primary" style={{ width: "100%" }}>Upgrade to Pro</Link>
              ) : (
                <Link href="/app" className="btn btn-ghost" style={{ width: "100%" }}>Start free</Link>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="section container faq" style={{ maxWidth: 780 }}>
        <h2 className="section-title">Questions</h2>
        <div style={{ marginTop: 28 }}>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
