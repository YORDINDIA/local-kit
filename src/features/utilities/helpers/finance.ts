// Finance and amortisation helpers. Pure functions.
export interface AmortRow {
  period: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export function pmt(principal: number, annualRate: number, periods: number): number {
  if (periods <= 0) throw new Error("Term must be greater than zero.");
  const r = annualRate / 100 / 12;
  if (Math.abs(r) < 1e-12) return principal / periods;
  return (principal * r) / (1 - Math.pow(1 + r, -periods));
}

export function amortization(principal: number, annualRate: number, years: number): AmortRow[] {
  const periods = Math.max(1, Math.round(years * 12));
  const monthly = pmt(principal, annualRate, periods);
  const r = annualRate / 100 / 12;
  let balance = principal;
  const rows: AmortRow[] = [];
  for (let i = 1; i <= periods; i += 1) {
    const interest = balance * r;
    const principalPart = monthly - interest;
    balance = Math.max(0, balance - principalPart);
    rows.push({ period: i, payment: monthly, principal: principalPart, interest, balance });
  }
  return rows;
}

export function compound(principal: number, rate: number, years: number, compoundsPerYear = 12, contribution = 0): number {
  const n = Math.max(1, compoundsPerYear);
  const r = rate / 100 / n;
  const periods = Math.max(0, Math.round(years * n));
  let value = principal;
  for (let i = 0; i < periods; i += 1) {
    value = value * (1 + r) + contribution;
  }
  return value;
}

export function sip(monthly: number, annualRate: number, years: number): number {
  const r = annualRate / 100 / 12;
  const n = Math.max(1, Math.round(years * 12));
  if (Math.abs(r) < 1e-12) return monthly * n;
  return monthly * (((1 + r) ** n - 1) / r) * (1 + r);
}

export function cagr(begin: number, end: number, years: number): number {
  if (begin <= 0 || years <= 0) throw new Error("Starting value and years must be positive.");
  return ((end / begin) ** (1 / years) - 1) * 100;
}

export function discount(price: number, percent: number): { salePrice: number; savings: number } {
  const savings = (price * percent) / 100;
  return { salePrice: price - savings, savings };
}

export function tip(bill: number, percent: number, people = 1): { tip: number; total: number; perPerson: number } {
  const t = (bill * percent) / 100;
  const total = bill + t;
  return { tip: t, total, perPerson: total / Math.max(1, people) };
}

export function roi(gain: number, cost: number, years = 1): { roiPercent: number; annualized: number } {
  if (cost === 0) throw new Error("Cost must not be zero.");
  const r = ((gain - cost) / cost) * 100;
  return { roiPercent: r, annualized: years > 0 ? ((1 + r / 100) ** (1 / years) - 1) * 100 : r };
}
