import type { MenuItem, Promotion } from "./types";

export function promoMatches(item: MenuItem, promo: Promotion) {
  if (!promo.active) return false;
  if (promo.itemIds.length > 0) return promo.itemIds.includes(item.id);
  if (promo.category) return item.category === promo.category;
  return true;
}

export function discountedPrice(item: MenuItem, promotions: Promotion[]) {
  let price = item.price;
  for (const promo of promotions) {
    if (promo.kind === "featured" || !promoMatches(item, promo)) continue;
    if (promo.kind === "percent") price *= 1 - Math.min(90, Math.max(0, promo.value)) / 100;
    if (promo.kind === "amount") price = Math.max(0, price - Math.max(0, promo.value));
  }
  return Number(price.toFixed(2));
}

export function itemPromos(item: MenuItem, promotions: Promotion[]) {
  return promotions.filter((promo) => promoMatches(item, promo));
}
