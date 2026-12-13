"use client";
// Demo account stored in the browser. In production, replace with real auth
// and a database (e.g. Supabase) so plans and usage are enforced server-side.
import { PLANS, type PlanId } from "./plans";
import type { Listing } from "./schema";

export interface HistoryItem {
  id: string;
  createdAt: string;
  productName: string;
  platform: string;
  listing: Listing;
}

export interface Account {
  plan: PlanId;
  usageMonth: string; // YYYY-MM
  usageCount: number;
  brandVoice: string;
  history: HistoryItem[];
}

const KEY = "listingspark.account.v1";
const thisMonth = () => new Date().toISOString().slice(0, 7);

const fresh = (): Account => ({
  plan: "free",
  usageMonth: thisMonth(),
  usageCount: 0,
  brandVoice: "",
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
  localStorage.setItem(KEY, JSON.stringify(acc));
}

export function remaining(acc: Account): number | null {
  const limit = PLANS[acc.plan].monthlyLimit;
  return limit === null ? null : Math.max(0, limit - acc.usageCount);
}
