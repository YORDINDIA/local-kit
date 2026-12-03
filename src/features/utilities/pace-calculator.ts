import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const distanceKm = num(o, "distanceKm", 42.195);
  const hours = num(o, "hours", 3); const minutes = num(o, "minutes", 30); const seconds = num(o, "seconds", 0);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  const paceSecondsPerKm = totalSeconds / Math.max(1e-9, distanceKm);
  const speedKmh = distanceKm / (totalSeconds / 3600);
  const predict = (d: number) => round(paceSecondsPerKm * d, 0);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  return { distanceKm, totalSeconds, pacePerKm: fmt(paceSecondsPerKm), pacePerMile: fmt(paceSecondsPerKm * 1.609344), speedKmh: round(speedKmh, 3), predict5k: fmt(predict(5)), predict10k: fmt(predict(10)), predictHalf: fmt(predict(21.0975)), predictFull: fmt(predict(42.195)) };
});
export default impl;
