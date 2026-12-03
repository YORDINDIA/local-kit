import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const impl: ToolImplementation = computed((o, text) => {
  const raw = String(o.items ?? text ?? "");
  const rows = raw.split(/\r?\n/u).map((line) => line.trim()).filter(Boolean).map((line) => {
    const parts = line.split(/[|,]/u).map((part) => part.trim());
    const price = Number(parts[1]); const quantity = Number(parts[2]);
    return { name: parts[0] || "Item", price: price || 0, quantity: quantity || 1, unitPrice: (price || 0) / Math.max(1e-9, quantity || 1) };
  });
  const best = rows.reduce((lowest, row) => (!lowest || row.unitPrice < lowest.unitPrice ? row : lowest), null as (typeof rows)[number] | null);
  return { count: rows.length, bestValue: best?.name ?? "", rows, unit: String(o.unit ?? "g") };
});
export default impl;
