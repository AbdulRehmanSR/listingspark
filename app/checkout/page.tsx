"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { loadAccount, saveAccount } from "@/lib/account";
import { PLANS } from "@/lib/plans";

// MOCK CHECKOUT. No payment is taken. Replace with Stripe Checkout or
// Lemon Squeezy before launch (see README → "Going live").
export default function Checkout() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const pro = PLANS.pro;

  function subscribe(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setTimeout(() => {
      const acc = loadAccount();
      acc.plan = "pro";
      saveAccount(acc);
      router.push("/app?upgraded=1");
    }, 700);
  }

  return (
    <main className="container checkout">
      <div className="demo-banner">
        <strong>Demo checkout.</strong> No card is charged. Any details work.
      </div>
      <div className="card">
        <h2>Upgrade to {pro.name}</h2>
        <p className="muted">
          ${pro.price}/month · cancel any time
        </p>
        <ul className="checklist">
          {pro.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <form onSubmit={subscribe}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="text" defaultValue="you@example.com" />
          </div>
          <div className="field">
            <label htmlFor="card">Card number</label>
            <input id="card" type="text" defaultValue="4242 4242 4242 4242" />
          </div>
          <div className="row-2">
            <div className="field">
              <label htmlFor="exp">Expiry</label>
              <input id="exp" type="text" defaultValue="12 / 30" />
            </div>
            <div className="field">
              <label htmlFor="cvc">CVC</label>
              <input id="cvc" type="text" defaultValue="123" />
            </div>
          </div>
          <button className="btn btn-primary" style={{ width: "100%" }} disabled={busy}>
            {busy ? <span className="spinner" /> : `Subscribe for $${pro.price}/month`}
          </button>
        </form>
      </div>
    </main>
  );
}
