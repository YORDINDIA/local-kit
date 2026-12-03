// Unit conversion tables. Values are relative to a canonical base per dimension.
export type FactorTable = Record<string, number>;

export const length: FactorTable = {
  mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, nmi: 1852,
  micron: 1e-6, nm: 1e-9, angstrom: 1e-10, fathom: 1.8288, furlong: 201.168, mil: 2.54e-5,
};
export const weight: FactorTable = {
  mg: 1e-6, g: 0.001, kg: 1, t: 1000, tonne: 1000, ug: 1e-9, ct: 0.0002,
  oz: 0.028349523125, lb: 0.45359237, st: 6.35029318, us_ton: 907.18474, uk_ton: 1016.0469088, grain: 6.479891e-5,
};
export const temperature = {
  c: (v: number) => v,
  f: (v: number) => (v * 9) / 5 + 32,
  k: (v: number) => v + 273.15,
  r: (v: number) => (v + 273.15) * 1.8,
};
export const temperatureFrom = {
  c: (v: number) => v,
  f: (v: number) => ((v - 32) * 5) / 9,
  k: (v: number) => v - 273.15,
  r: (v: number) => v / 1.8 - 273.15,
};
export const speed: FactorTable = {
  "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knot: 0.5144444444444445, "ft/s": 0.3048, mach: 343,
};
export const area: FactorTable = {
  "mm²": 1e-6, "cm²": 1e-4, "m²": 1, "km²": 1e6, "in²": 0.00064516, "ft²": 0.09290304,
  "yd²": 0.83612736, acre: 4046.8564224, hectare: 10000, "mi²": 2589988.110336,
};
export const volume: FactorTable = {
  ml: 1e-6, l: 0.001, "m³": 1, "cm³": 1e-6, "mm³": 1e-9, tsp: 4.92892159375e-6, tbsp: 1.478676478125e-5,
  floz: 2.95735295625e-5, cup: 0.0002365882365, pint: 0.000473176473, quart: 0.000946352946,
  gallon: 0.003785411784, "in³": 1.6387064e-5, "ft³": 0.028316846592,
};
export const bytes: FactorTable = {
  b: 1, B: 1, byte: 1, kb: 1000, kB: 1000, mb: 1e6, MB: 1e6, gb: 1e9, GB: 1e9, tb: 1e12, TB: 1e12, pb: 1e15, PB: 1e15,
  kib: 1024, KiB: 1024, mib: 1048576, MiB: 1048576, gib: 1073741824, GiB: 1073741824, tib: 1099511627776, TiB: 1099511627776,
  bit: 0.125,
};

export function convert(value: number, from: string, to: string, table: FactorTable): number {
  const a = table[from];
  const b = table[to];
  if (a === undefined || b === undefined) throw new Error(`Unsupported unit "${a === undefined ? from : to}".`);
  return (value * a) / b;
}

export function convertTemperature(value: number, from: string, to: string): number {
  const toCelsius = temperatureFrom[from as keyof typeof temperatureFrom];
  const fromCelsius = temperature[to as keyof typeof temperature];
  if (!toCelsius || !fromCelsius) throw new Error("Unsupported temperature unit.");
  return fromCelsius(toCelsius(value));
}

export function unitOptions(table: FactorTable): Array<{ value: string; label: string }> {
  return Object.keys(table).map((key) => ({ value: key, label: key }));
}
