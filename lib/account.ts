"use client";
// Demo account stored in the browser. Before charging real customers, move
// this to real auth + a database so plans and limits are enforced server-side.
import { PLANS, type PlanId } from "./plans";
import type { AuditResult } from "./audit/types";
import type { Agency, Proposal } from "./proposal/schema";

export interface SavedProposal {
  id: string;
  createdAt: string;
  audit: AuditResult; // screenshots stripped to save space
  proposal: Proposal;
}

export interface Account {
  plan: PlanId;
  usageMonth: string;
  usageCount: number;
  agency: Agency | null;
  brandColor: string;
  history: SavedProposal[];
}

const KEY = "pitchshot.account.v1";
const thisMonth = () => new Date().toISOString().slice(0, 7);
const fresh = (): Account => ({
  plan: "free",
  usageMonth: thisMonth(),
  usageCount: 0,
  agency: null,
  brandColor: "#4f46e5",
  history: [],
});

export function loadAccount(): Account {
  if (typeof window === "undefined") return fresh();
  try {
    const acc = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") } as Account;
    if (acc.usageMonth !== thisMonth()) {
      acc.usageMonth = thisMonth();
      acc.usageCount = 0;
    }
    return acc;
  } catch {
    return fresh();
  }
}

export function saveAccount(acc: Account): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(acc));
  } catch {
    // Storage full: drop the oldest history and retry once.
    localStorage.setItem(KEY, JSON.stringify({ ...acc, history: acc.history.slice(0, 5) }));
  }
}

export function remaining(acc: Account): number | null {
  const limit = PLANS[acc.plan].monthlyLimit;
  return limit === null ? null : Math.max(0, limit - acc.usageCount);
}
