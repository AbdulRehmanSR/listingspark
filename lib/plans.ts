export type PlanId = "free" | "pro";

export interface Plan {
  id: PlanId;
  name: string;
  price: number; // USD per month
  monthlyLimit: number | null; // null = unlimited
  variants: number; // description variants per generation
  features: string[];
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    monthlyLimit: 5,
    variants: 1,
    features: [
      "5 listings per month",
      "Shopify, Amazon, Etsy & eBay formats",
      "SEO title, bullets, meta description & tags",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 19,
    monthlyLimit: null,
    variants: 3,
    features: [
      "Unlimited listings",
      "3 description variants per product to A/B test",
      "Saved brand voice applied to every listing",
      "Full listing history",
    ],
  },
};

export const PLATFORMS = ["Shopify", "Amazon", "Etsy", "eBay"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const TONES = ["Friendly", "Premium", "Playful", "Technical", "Minimal"] as const;
export type Tone = (typeof TONES)[number];
