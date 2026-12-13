export type PlanId = "free" | "pro";

export interface Plan {
  id: PlanId;
  name: string;
  price: number; // USD per month
  monthlyLimit: number | null; // proposals per month, null = unlimited
  features: string[];
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    monthlyLimit: 3,
    features: [
      "3 proposals per month",
      "Full 15-point website audit",
      "Proposal PDF + cold email",
      "Includes a small 'Made with PitchShot' footer",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 49,
    monthlyLimit: null,
    features: [
      "Unlimited proposals",
      "Your brand colour, no PitchShot footer",
      "Follow-up email for every prospect",
      "Saved history of every proposal",
    ],
  },
};
