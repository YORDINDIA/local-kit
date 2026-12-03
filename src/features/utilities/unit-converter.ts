import alias_0 from "./length-converter";
import alias_1 from "./weight-converter";
import alias_2 from "./temperature-converter";
import alias_3 from "./speed-converter";
import alias_4 from "./area-converter";
import alias_5 from "./volume-converter";
import alias_6 from "./bytes-converter";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "length-converter": alias_0,
  "weight-converter": alias_1,
  "temperature-converter": alias_2,
  "speed-converter": alias_3,
  "area-converter": alias_4,
  "volume-converter": alias_5,
  "bytes-converter": alias_6,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["kind"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const TABLES: Record<string, Record<string, number>> = {
  length: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  weight: { mg: 1e-6, g: 0.001, kg: 1, oz: 0.028349523125, lb: 0.45359237, st: 6.35029318 },
  speed: { "m/s": 1, "km/h": 0.2777777778, mph: 0.44704, knot: 0.5144444444 },
  area: { "m²": 1, "km²": 1e6, "ft²": 0.09290304, acre: 4046.8564224, hectare: 10000 },
  volume: { ml: 1e-6, l: 0.001, gallon: 0.003785411784, cup: 0.0002365882365 },
  data: { B: 1, KB: 1000, MB: 1e6, GB: 1e9, KiB: 1024, MiB: 1048576, GiB: 1073741824 },
};
const impl: ToolImplementation = computed((o) => {
  const dimension = String(o.dimension ?? "length");
  const table = TABLES[dimension] ?? TABLES.length;
  const value = num(o, "value", 1);
  const from = String(o.from ?? Object.keys(table)[0]);
  const to = String(o.to ?? Object.keys(table)[1] ?? from);
  if (!(from in table) || !(to in table)) throw new Error(`Choose supported ${dimension} units.`);
  return { value, from, to, dimension, result: round((value * table[from]) / table[to], 10) };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
