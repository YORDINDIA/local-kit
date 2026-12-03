import alias_0 from "./percentage-calculator";
import alias_1 from "./percentage-change";
import alias_2 from "./ratio-calculator";
import alias_3 from "./cagr-calculator";
import alias_4 from "./loan-calculator";
import alias_5 from "./emi-calculator";
import alias_6 from "./discount-calculator";
import alias_7 from "./tip-calculator";
import alias_8 from "./simple-interest";
import alias_9 from "./sip-calculator";
import alias_10 from "./inflation-calculator";
import alias_11 from "./savings-goal";
import alias_12 from "./rule-of-72";
import alias_13 from "./unit-price";
import alias_14 from "./vat-calculator";
import alias_15 from "./split-bill";
import alias_16 from "./proportion-calculator";
import alias_17 from "./mortgage-calculator";
import alias_18 from "./fuel-cost-calculator";
import alias_19 from "./electricity-cost-calculator";
import alias_20 from "./salary-calculator";
import alias_21 from "./roi-calculator";
import alias_22 from "./freelance-rate-calculator";
import alias_23 from "../business/profit-margin";
import alias_24 from "../business/markup-calculator";
import alias_25 from "../business/break-even-calculator";
import alias_26 from "../business/revenue-calculator";
import alias_27 from "../business/commission-calculator";
import alias_28 from "../business/roas-calculator";
import alias_29 from "../business/conversion-rate";
import alias_30 from "../business/ctr-calculator";
import alias_31 from "../business/cpm-calculator";
import alias_32 from "../business/cpc-calculator";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "percentage-calculator": alias_0,
  "percentage-change": alias_1,
  "ratio-calculator": alias_2,
  "cagr-calculator": alias_3,
  "loan-calculator": alias_4,
  "emi-calculator": alias_5,
  "discount-calculator": alias_6,
  "tip-calculator": alias_7,
  "simple-interest": alias_8,
  "sip-calculator": alias_9,
  "inflation-calculator": alias_10,
  "savings-goal": alias_11,
  "rule-of-72": alias_12,
  "unit-price": alias_13,
  "vat-calculator": alias_14,
  "split-bill": alias_15,
  "proportion-calculator": alias_16,
  "mortgage-calculator": alias_17,
  "fuel-cost-calculator": alias_18,
  "electricity-cost-calculator": alias_19,
  "salary-calculator": alias_20,
  "roi-calculator": alias_21,
  "freelance-rate-calculator": alias_22,
  "profit-margin": alias_23,
  "markup-calculator": alias_24,
  "break-even-calculator": alias_25,
  "revenue-calculator": alias_26,
  "commission-calculator": alias_27,
  "roas-calculator": alias_28,
  "conversion-rate": alias_29,
  "ctr-calculator": alias_30,
  "cpm-calculator": alias_31,
  "cpc-calculator": alias_32,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["mode"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { compound } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const principal = num(o, "principal", 1000);
  const rate = num(o, "rate", 5);
  const years = num(o, "years", 10);
  const compounds = num(o, "compounds", 12);
  const contribution = num(o, "contribution", 0);
  const futureValue = compound(principal, rate, years, compounds, contribution);
  const invested = principal + contribution * years * compounds;
  return { principal, rate, years, compounds, contribution, futureValue: round(futureValue, 2), totalContributions: round(invested, 2), interest: round(futureValue - invested, 2) };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
