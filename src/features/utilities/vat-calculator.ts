import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

const impl: ToolImplementation = computed((o) => {
  const amount = num(o, "amount", 100);
  const rate = num(o, "rate", 20);
  const mode = String(o.mode ?? "add");
  if (mode === "remove") {
    const net = amount / (1 + rate / 100);
    return { mode, amount, rate, net: round(net, 2), tax: round(amount - net, 2), gross: round(amount, 2) };
  }
  const tax = (amount * rate) / 100;
  return { mode, amount, rate, net: round(amount, 2), tax: round(tax, 2), gross: round(amount + tax, 2) };
});
export default impl;
