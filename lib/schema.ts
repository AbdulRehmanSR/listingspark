import { z } from "zod";
import { PLATFORMS, TONES } from "./plans";

export const GenerateRequestSchema = z.object({
  productName: z.string().trim().min(2).max(120),
  details: z.string().trim().min(5).max(2000),
  audience: z.string().trim().max(200).optional().default(""),
  platform: z.enum(PLATFORMS),
  tone: z.enum(TONES),
  brandVoice: z.string().trim().max(1000).optional().default(""),
  variants: z.number().int().min(1).max(3),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const ListingSchema = z.object({
  title: z.string().describe("SEO-optimised product title within the platform's length conventions"),
  descriptions: z
    .array(z.string())
    .describe("Product description variants, each 2-4 short paragraphs separated by blank lines"),
  bullets: z.array(z.string()).describe("4-6 benefit-led bullet points, no leading bullet characters"),
  metaDescription: z.string().describe("Search meta description, at most 155 characters"),
  tags: z.array(z.string()).describe("8-13 lowercase search tags/keywords"),
});
export type Listing = z.infer<typeof ListingSchema>;
