/**
 * Scent Finder: 3 answers (occasion, vibe, budget per 10ml) -> 3 suggestions from current data.
 * Pure and client-side; nothing is stored or sent anywhere.
 */
import { isAllSoldOut, pricePer10ml } from "./product";
import type { Occasion, Product, ScentType } from "./types";

export const VIBES = ["fresh", "sweet", "woody", "spicy"] as const;
export type Vibe = (typeof VIBES)[number];

export const BUDGETS = ["low", "mid", "high", "any"] as const;
export type Budget = (typeof BUDGETS)[number];

export const VIBE_SCENTS: Record<Vibe, readonly ScentType[]> = {
  fresh: ["fresh", "citrus", "aquatic", "aromatic"],
  sweet: ["sweet", "gourmand", "fruity", "amber", "floral"],
  woody: ["woody", "oud", "leather"],
  spicy: ["spicy", "amber"],
};

/** Price per 10ml: low = up to $5, mid = over $5 up to $8, high = over $8. */
export function inBudget(per10: number | null, budget: Budget): boolean {
  if (budget === "any") return true;
  if (per10 === null) return false;
  if (budget === "low") return per10 <= 5;
  if (budget === "mid") return per10 > 5 && per10 <= 8;
  return per10 > 8;
}

export interface FinderAnswers {
  occasion: Occasion;
  vibe: Vibe;
  budget: Budget;
}

type Findable = Pick<Product, "id" | "occasions" | "scentTypes" | "sizes" | "badges">;

export function scoreProduct(p: Findable, a: FinderAnswers): number {
  let score = 0;
  if (p.occasions.includes(a.occasion)) score += 3;
  else if (p.occasions.includes("versatile")) score += 1.5;

  const overlap = p.scentTypes.filter((s) => VIBE_SCENTS[a.vibe].includes(s)).length;
  if (overlap > 0) score += 2 + Math.min(overlap - 1, 2) * 0.5;

  if (inBudget(pricePer10ml(p), a.budget)) score += 2;
  if (p.badges.includes("bestseller")) score += 0.5;
  return score;
}

/**
 * Best `count` matches. Sold-out products are never suggested. Ties keep the Sheet order,
 * so there are always `count` results whenever at least `count` products are available.
 */
export function findScents<T extends Findable>(products: readonly T[], answers: FinderAnswers, count = 3): T[] {
  return products
    .map((p, index) => ({ p, index, score: scoreProduct(p, answers) }))
    .filter(({ p }) => !isAllSoldOut(p))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, count)
    .map(({ p }) => p);
}
