import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const distance = num(o, "distanceKm", 300);
  const economy = num(o, "economy", 7);
  const price = num(o, "pricePerLitre", 1.8);
  const litres = (distance / 100) * economy;
  return { distanceKm: distance, economyLPer100Km: economy, pricePerLitre: price, litres: round(litres, 3), cost: round(litres * price, 2), costPerKm: round((litres * price) / Math.max(1e-9, distance), 4) };
});
export default impl;
