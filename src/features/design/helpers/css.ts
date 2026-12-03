// Deterministic CSS/SVG generators for the design family. Pure strings, no
// DOM access and no default export.

import { sanitizeSvg, svgDimensions } from "../../images/helpers/svg";

export function num(value: unknown, fallback: number, min = -1e6, max = 1e6): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export function str(value: unknown, fallback = ""): string {
  return value === undefined || value === null ? fallback : String(value);
}

export function linearGradient(colors: string[], angle = 135): string {
  const list = colors.filter(Boolean);
  if (list.length < 2) throw new Error("Add at least two colours to a gradient.");
  const stops = list.map((color, index) => `${color} ${Math.round((index / (list.length - 1)) * 100)}%`).join(", ");
  return `linear-gradient(${Math.round(angle)}deg, ${stops})`;
}

export function radialGradient(colors: string[], shape: "circle" | "ellipse" = "circle", position = "center"): string {
  const list = colors.filter(Boolean);
  if (list.length < 2) throw new Error("Add at least two colours to a gradient.");
  const stops = list.map((color, index) => `${color} ${Math.round((index / (list.length - 1)) * 100)}%`).join(", ");
  return `radial-gradient(${shape} at ${position}, ${stops})`;
}

export function conicGradient(colors: string[], angle = 0): string {
  const list = colors.filter(Boolean);
  if (list.length < 2) throw new Error("Add at least two colours to a gradient.");
  const stops = list.map((color, index) => `${color} ${Math.round((index / list.length) * 100)}%`).join(", ");
  return `conic-gradient(from ${Math.round(angle)}deg, ${stops})`;
}

export interface ShadowLayer { x?: number; y?: number; blur?: number; spread?: number; color?: string; inset?: boolean }

export function boxShadow(layers: ShadowLayer[]): string {
  if (!layers.length) return "none";
  return layers.map((layer) => [
    layer.inset ? "inset" : "",
    `${num(layer.x, 0)}px`,
    `${num(layer.y, 8)}px`,
    `${num(layer.blur, 16)}px`,
    `${num(layer.spread, 0)}px`,
    str(layer.color, "rgba(16, 24, 40, 0.18)"),
  ].filter(Boolean).join(" ")).join(", ");
}

export function textShadow(layers: ShadowLayer[]): string {
  if (!layers.length) return "none";
  return layers.map((layer) =>
    `${num(layer.x, 2)}px ${num(layer.y, 3)}px ${num(layer.blur, 0)}px ${str(layer.color, "rgba(0,0,0,0.45)")}`).join(", ");
}

export function borderRadius(corners: { tl?: number; tr?: number; br?: number; bl?: number }, unit = "px"): string {
  const tl = num(corners.tl, 8, 0, 1e5), tr = num(corners.tr, 8, 0, 1e5);
  const br = num(corners.br, 8, 0, 1e5), bl = num(corners.bl, 8, 0, 1e5);
  if (tl === tr && tr === br && br === bl) return `${tl}${unit}`;
  return `${tl}${unit} ${tr}${unit} ${br}${unit} ${bl}${unit}`;
}

export function typeScale(base: number, ratio: number, steps = 8, unit = "rem", rootPx = 16): Array<{ step: number; px: number; css: string }> {
  const count = Math.max(1, Math.min(20, Math.round(steps)));
  const value = num(ratio, 1.25, 1.01, 3);
  return Array.from({ length: count }, (_, index) => {
    const step = index - 2;
    const px = num(base, 16, 1, 200) * value ** step;
    return { step, px: Math.round(px * 100) / 100, css: `${(px / rootPx).toFixed(3)}${unit}` };
  });
}

export function spacingScale(base = 8, steps = 8, unit = "rem", rootPx = 16): string[] {
  return Array.from({ length: Math.max(1, Math.min(24, Math.round(steps))) }, (_, index) =>
    `${(num(base, 8, 1, 100) * (index + 1) / rootPx).toFixed(3)}${unit}`);
}

export interface FluidResult { clamp: string; calc: string; minPx: number; maxPx: number; minVw: number; maxVw: number }

export function fluidClamp(minPx: number, maxPx: number, minVw: number, maxVw: number, rootPx = 16, unit: "rem" | "px" = "rem"): FluidResult {
  const min = num(minPx, 14, 1, 500), max = num(maxPx, 32, 1, 500);
  const minViewport = num(minVw, 360, 100, 10000), maxViewport = num(maxVw, 1200, 101, 10000);
  if (maxViewport <= minViewport) throw new Error("The maximum viewport must be wider than the minimum viewport.");
  if (max <= min) throw new Error("The maximum size must be larger than the minimum size.");
  const slope = (max - min) / (maxViewport - minViewport);
  const intercept = min - slope * minViewport;
  const toUnit = (px: number) => unit === "px" ? `${px.toFixed(2)}px` : `${(px / rootPx).toFixed(4)}rem`;
  const calc = `calc(${slope.toFixed(5)} * 100vw + ${toUnit(intercept)})`;
  return {
    clamp: `clamp(${toUnit(min)}, ${calc}, ${toUnit(max)})`,
    calc,
    minPx: min, maxPx: max, minVw: minViewport, maxVw: maxViewport,
  };
}

export const FONT_PAIRS: Array<{ heading: string; body: string; mood: string; css: string }> = [
  { heading: "Fraunces, Georgia, serif", body: "DM Sans, system-ui, sans-serif", mood: "Warm editorial", css: "--font-heading: 'Fraunces', Georgia, serif;\n--font-body: 'DM Sans', system-ui, sans-serif;" },
  { heading: "Inter, system-ui, sans-serif", body: "JetBrains Mono, monospace", mood: "Technical", css: "--font-heading: 'Inter', system-ui, sans-serif;\n--font-body: 'JetBrains Mono', monospace;" },
  { heading: "Playfair Display, serif", body: "Source Sans 3, sans-serif", mood: "Classic", css: "--font-heading: 'Playfair Display', serif;\n--font-body: 'Source Sans 3', sans-serif;" },
  { heading: "Space Grotesk, sans-serif", body: "IBM Plex Sans, sans-serif", mood: "Modern product", css: "--font-heading: 'Space Grotesk', sans-serif;\n--font-body: 'IBM Plex Sans', sans-serif;" },
  { heading: "Newsreader, serif", body: "Inter, system-ui, sans-serif", mood: "Reading", css: "--font-heading: 'Newsreader', serif;\n--font-body: 'Inter', system-ui, sans-serif;" },
];

export function glassCss(options: Record<string, unknown> = {}): string {
  const blur = num(options.blur, 16, 0, 100);
  const opacity = num(options.opacity, 0.15, 0, 1);
  const radius = num(options.radius, 20, 0, 200);
  const border = str(options.borderColor, "rgba(255, 255, 255, 0.35)");
  const bg = str(options.background, `rgba(255, 255, 255, ${opacity})`);
  return [
    `background: ${bg};`,
    `backdrop-filter: blur(${blur}px) saturate(160%);`,
    `-webkit-backdrop-filter: blur(${blur}px) saturate(160%);`,
    `border: 1px solid ${border};`,
    `border-radius: ${radius}px;`,
    `box-shadow: 0 12px 40px rgba(15, 23, 42, 0.18);`,
  ].join("\n");
}

export function neoCss(options: Record<string, unknown> = {}): string {
  const mode = str(options.mode, "flat");
  const bg = str(options.background, "#e8eef5");
  const size = num(options.size, 14, 1, 80);
  const radius = num(options.radius, 18, 0, 100);
  const light = "rgba(255,255,255,0.9)", dark = "rgba(163,177,198,0.65)";
  const shadows: Record<string, string> = {
    flat: `${size}px ${size}px ${size * 2}px ${dark}, -${size}px -${size}px ${size * 2}px ${light}`,
    concave: `inset ${size}px ${size}px ${size * 2}px ${dark}, inset -${size}px -${size}px ${size * 2}px ${light}`,
    convex: `${size}px ${size}px ${size * 2}px ${dark}, -${size}px -${size}px ${size * 2}px ${light}, inset 2px 2px 4px rgba(255,255,255,0.6)`,
    pressed: `inset ${size}px ${size}px ${size * 2}px ${dark}, inset -${size}px -${size}px ${size * 2}px ${light}`,
  };
  return `background: ${bg};\nborder-radius: ${radius}px;\nbox-shadow: ${shadows[mode] ?? shadows.flat};`;
}

export function neoBrutalCss(options: Record<string, unknown> = {}): string {
  const border = num(options.border, 3, 1, 20);
  const offset = num(options.offset, 6, 0, 40);
  const color = str(options.borderColor, "#111111");
  const bg = str(options.background, "#fffdf6");
  const shadow = str(options.shadowColor, "#111111");
  return `background: ${bg};\nborder: ${border}px solid ${color};\nborder-radius: ${num(options.radius, 0, 0, 50)}px;\nbox-shadow: ${offset}px ${offset}px 0 ${shadow};\ntransition: transform 120ms ease, box-shadow 120ms ease;`;
}

export function buttonCss(variant: string, options: Record<string, unknown> = {}): string {
  const bg = str(options.background, "#155e75");
  const color = str(options.color, "#ffffff");
  const radius = num(options.radius, 10, 0, 100);
  const padding = `${num(options.paddingY, 12, 0, 100)}px ${num(options.paddingX, 22, 0, 100)}px`;
  const border = `${num(options.border, 1, 0, 20)}px solid ${str(options.borderColor, bg)}`;
  let base = `padding: ${padding};\nborder: ${border};\nborder-radius: ${radius}px;\nfont: 600 15px/1.2 system-ui, sans-serif;\ncursor: pointer;`;
  let hover = "";
  if (variant === "outline") {
    base = base.replace(`background:`, "").replace(`border: ${border};`, `border: ${border};`) + `\nbackground: transparent;\ncolor: ${bg};`;
    hover = `background: ${bg};\ncolor: #ffffff;`;
  } else if (variant === "soft") {
    base += `\nbackground: ${bg}22;\ncolor: ${bg};`;
    hover = `background: ${bg}33;`;
  } else if (variant === "neo-brutal") {
    base += `\nbackground: ${bg};\ncolor: ${color};\nbox-shadow: 5px 5px 0 #111;`;
    hover = `transform: translate(3px, 3px);\nbox-shadow: 2px 2px 0 #111;`;
  } else {
    base += `\nbackground: ${bg};\ncolor: ${color};`;
    hover = `filter: brightness(1.12);`;
  }
  return `${base}\n\n.button:hover {\n${hover}\n}\n\n.button:focus-visible {\noutline: 3px solid ${bg}88;\noutline-offset: 3px;\n}`;
}

export function blobCss(seed = 1, points = 8): string {
  const random = seeded(seed);
  const values = Array.from({ length: points }, () => `${(30 + random() * 40).toFixed(1)}%`);
  const a = values[0], b = values[1], c = values[2], d = values[3];
  const e = values[4], f = values[5], g = values[6], h = values[7] ?? values[0];
  return `border-radius: ${a} ${100 - Number.parseFloat(a)}% ${b} ${100 - Number.parseFloat(b)}% / ${c} ${d} ${100 - Number.parseFloat(d)}% ${100 - Number.parseFloat(c)}%;\n/* organic variant */\nborder-radius: ${a} ${b} ${c} ${d} / ${e} ${f} ${g} ${h};`;
}

function seeded(seed: number): () => number {
  let state = Math.abs(Math.round(seed) || 1) % 2147483647;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export function noiseSvg(options: Record<string, unknown> = {}): string {
  const frequency = num(options.frequency, 0.75, 0.01, 4);
  const octaves = Math.max(1, Math.min(8, Math.round(num(options.octaves, 3, 1, 8))));
  const seed = Math.round(num(options.seed, 1, 0, 9999));
  const opacity = num(options.opacity, 0.35, 0, 1);
  const type = str(options.type, "fractalNoise");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">\n  <filter id="n">\n    <feTurbulence type="${type}" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch"/>\n    <feColorMatrix type="saturate" values="0"/>\n  </filter>\n  <rect width="100%" height="100%" filter="url(#n)" opacity="${opacity}"/>\n</svg>`;
}

export function patternCss(type: string, colors: string[], size = 24): string {
  const list = colors.filter(Boolean);
  if (!list.length) throw new Error("Add at least one colour to the pattern.");
  const a = list[0], b = list[1] ?? "transparent";
  const s = num(size, 24, 2, 500);
  switch (type) {
    case "dots":
      return `background-color: ${a};\nbackground-image: radial-gradient(${b} 22%, transparent 23%);\nbackground-size: ${s}px ${s}px;`;
    case "grid":
      return `background-color: ${a};\nbackground-image: linear-gradient(${b} 1px, transparent 1px), linear-gradient(90deg, ${b} 1px, transparent 1px);\nbackground-size: ${s}px ${s}px;`;
    case "stripes":
      return `background: repeating-linear-gradient(45deg, ${a} 0 ${s / 2}px, ${b} ${s / 2}px ${s}px);`;
    case "checks":
      return `background-color: ${a};\nbackground-image: linear-gradient(45deg, ${b} 25%, transparent 25%), linear-gradient(-45deg, ${b} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${b} 75%), linear-gradient(-45deg, transparent 75%, ${b} 75%);\nbackground-size: ${s}px ${s}px;\nbackground-position: 0 0, 0 ${s / 2}px, ${s / 2}px -${s / 2}px, -${s / 2}px 0;`;
    case "waves":
      return `background: radial-gradient(circle at 100% 50%, transparent 20%, ${a} 21%, ${a} 34%, transparent 35%, transparent), radial-gradient(circle at 0% 50%, transparent 20%, ${b} 21%, ${b} 34%, transparent 35%, transparent) ${s / 2}px ${s / 2}px;\nbackground-color: ${a};\nbackground-size: ${s}px ${s}px;`;
    default:
      throw new Error(`Unknown pattern "${type}". Choose dots, grid, stripes, checks or waves.`);
  }
}

export function meshGradientCss(colors: string[], layers = 4): string {
  const list = colors.filter(Boolean);
  if (list.length < 2) throw new Error("Add at least two colours to the mesh gradient.");
  const random = seeded(list.join("").length + layers);
  const gradients = Array.from({ length: Math.max(2, Math.min(12, Math.round(layers))) }, (_, index) => {
    const x = Math.round(random() * 100), y = Math.round(random() * 100);
    const color = list[index % list.length];
    return `radial-gradient(at ${x}% ${y}%, ${color} 0%, transparent 60%)`;
  });
  return `background-color: ${list[0]};\nbackground-image: ${gradients.join(", ")};`;
}

export function backgroundCss(type: string, options: Record<string, unknown> = {}): string {
  const colors = Array.isArray(options.colors) ? options.colors.map(String) : ["#ff8a5b", "#3b82f6", "#111827"];
  switch (type) {
    case "mesh": return meshGradientCss(colors, num(options.layers, 4));
    case "linear": return `background: ${linearGradient(colors, num(options.angle, 135))};`;
    case "radial": return `background: ${radialGradient(colors)};`;
    case "conic": return `background: ${conicGradient(colors, num(options.angle, 0))};`;
    case "pattern": return patternCss(str(options.pattern, "dots"), colors, num(options.size, 24));
    case "noise": {
      const svg = noiseSvg(options);
      return `background-image: url("data:image/svg+xml,${encodeURIComponent(svg)}");\nbackground-color: ${colors[0]};`;
    }
    default: throw new Error(`Unknown background type "${type}".`);
  }
}

export interface SvgOptimizeResult { svg: string; originalBytes: number; optimizedBytes: number; savedPercent: number; removed: string[] }

export function optimizeSvg(source: string): SvgOptimizeResult {
  const raw = String(source ?? "");
  if (!/<svg[\s>]/i.test(raw)) throw new Error("The file has no <svg> root element.");
  const { svg, report } = sanitizeSvg(raw);
  if (!report.valid) throw new Error(report.error ?? "Invalid SVG.");
  let output = svg
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\sxmlns:(inkscape|sodipodi)="[^"]*"/g, "")
    .replace(/\s(inkscape|sodipodi):[\w-]+="[^"]*"/g, "")
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .trim();
  output = output.replace(/<metadata\b[^>]*>[\s\S]*?<\/metadata>/gi, "");
  output = output.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "");
  output = output.replace(/<desc\b[^>]*>[\s\S]*?<\/desc>/gi, "");
  const originalBytes = new TextEncoder().encode(raw).length;
  const optimizedBytes = new TextEncoder().encode(output).length;
  return {
    svg: output,
    originalBytes,
    optimizedBytes,
    savedPercent: originalBytes ? Math.round(((originalBytes - optimizedBytes) / originalBytes) * 1000) / 10 : 0,
    removed: [...report.removed, "comments", "editor metadata", "collapsed whitespace"],
  };
}

export function inspectSvg(source: string) {
  const { report } = sanitizeSvg(source);
  const dimensions = svgDimensions(source);
  return {
    valid: report.valid,
    error: report.error,
    warnings: report.warnings,
    removed: report.removed,
    elements: report.elements,
    dimensions,
    bytes: new TextEncoder().encode(source).length,
  };
}
