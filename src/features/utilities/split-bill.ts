import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const bill = num(o, "bill", 120);
  const tipPercent = num(o, "tipPercent", 15);
  const people = Math.max(1, Math.round(num(o, "people", 3)));
  const tax = num(o, "tax", 0);
  const tip = (bill * tipPercent) / 100;
  const total = bill + tax + tip;
  return { bill, tipPercent, people, tax: round(tax, 2), tip: round(tip, 2), total: round(total, 2), perPerson: round(total / people, 2), roundedPerPerson: round(Math.ceil((total / people) * 100) / 100, 2) };
});
export default impl;
