import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o, text) => {
  const pairs = list(o, "items").map((row) => row.split(/[|,:;]/u).map((part) => Number(part.trim()))).filter((row) => row.length >= 2 && Number.isFinite(row[0]) && Number.isFinite(row[1]));
  const fallback = numbersFromText(text);
  const source = pairs.length ? pairs : fallback.reduce<number[][]>((acc, value, index) => { if (index % 2 === 0) acc.push([value, 1]); else acc[acc.length - 1][1] = value; return acc; }, []);
  if (!source.length) throw new Error("Enter value and weight pairs, one per line.");
  const totalWeight = source.reduce((sum, row) => sum + row[1], 0);
  if (totalWeight === 0) throw new Error("Total weight must not be zero.");
  return { pairs: source.length, totalWeight: round(totalWeight, 8), weightedSum: round(source.reduce((sum, row) => sum + row[0] * row[1], 0), 8), weightedAverage: round(source.reduce((sum, row) => sum + row[0] * row[1], 0) / totalWeight, 8) };
});
export default impl;
