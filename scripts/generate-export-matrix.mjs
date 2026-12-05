// Generated report: reports/ui-redesign/export-matrix.md. Do not hand-edit.
// Run: node scripts/generate-export-matrix.mjs
// Set MATRIX_OUT_DIR to write elsewhere. Set EXPECTATIONS_DIR to read byte results from elsewhere.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const REGISTRY_URL = new URL("../src/core/registry.ts", import.meta.url);
const MANIFEST_PATH = path.join(ROOT, "src/core/surface-manifest.generated.ts");
const EXPECT_DIR = path.resolve(ROOT, process.env.EXPECTATIONS_DIR ?? "tests/e2e/fixtures");
const BASELINE_PATH = path.resolve(ROOT, process.env.BASELINE_PATH ?? "reports/ui-redesign/export-baseline-p0.json");
const OUT_DIR = path.resolve(ROOT, process.env.MATRIX_OUT_DIR ?? "reports/ui-redesign");

// Byte-result files per partition. The surface partition reads both surface files.
const PARTITION_FILES = {
  generic: ["export-expectations.json"],
  text: ["export-text-expectations.json"],
  surface: ["export-surface-expectations.json", "export-surface-text-expectations.json"],
};
const TEXT_FORMATS = new Set(["txt", "json", "csv", "md", "svg"]);
// MP4 stays hidden until a Firefox gate is approved. No tool may declare it.
// Hidden MP4 rows may sit in the generic file (rebuild pairs) or the surface file (hold pairs).
const HIDDEN_FORMATS = new Set(["mp4"]);
const HIDDEN_FILES = new Set(["generic", "surface"]);
const HIDDEN_REASON = "MP4 hidden until a Firefox gate is approved";
// NO-FIT MP4 pairs are removed, not hidden.
const NO_FIT_MP4 = new Set(["video-frames:mp4", "video-inspector:mp4", "video-thumbnails:mp4", "video-to-gif:mp4"]);
const BYTE_STATUSES = new Set(["ok", "known-bad", "blocked", "skipped"]);

class MatrixError extends Error {}
const fail = (lines) => { throw new MatrixError(lines.join("\n")); };
const key = (tool, format) => `${tool}:${format}`;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const sortRows = (rows) => rows.sort((x, y) => cmp(x.tool, y.tool) || cmp(x.format, y.format));
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|");
const table = (headers, rows) => [
  `| ${headers.join(" | ")} |`,
  `|${headers.map(() => "---").join("|")}|`,
  ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`),
].join("\n");
const bullets = (items) => (items.length ? items.map((k) => `- \`${k}\``).join("\n") : "None.");

// Copied from scripts/validate-catalog.mjs (stripRegistryTypes, loadRegistry). Do not refactor that file.
function stripRegistryTypes(source) {
  return source
    .replace(/^import type .*;\n/gm, "")
    .replace(/: CategoryId\[\]/g, "")
    .replace(/: CategoryMeta\[\]/g, "")
    .replace(/: Record<string, ToolSpec\["options"\]>/g, "")
    .replace(/: ToolSpec\[\]/g, "")
    .replace(/new Map<string, ToolSpec>\(/g, "new Map(")
    .replace(/\(id: string\): ToolSpec \| undefined/g, "(id)")
    .replace(/\(id: CategoryId\)/g, "(id)")
    .replace(/\(tool: ToolSpec\)/g, "(tool)")
    .replace(/\(a: ToolSpec, b: ToolSpec\)/g, "(a, b)")
    .replace(/: string\[\]/g, "");
}

async function loadRegistry() {
  const source = await readFile(REGISTRY_URL, "utf8");
  const js = stripRegistryTypes(source);
  if (/: (ToolSpec|CategoryId|CategoryMeta|string)\b/.test(js)) {
    throw new MatrixError("Registry has an unexpected type annotation; extend stripRegistryTypes.");
  }
  const url = `data:text/javascript;base64,${Buffer.from(js).toString("base64")}`;
  return import(url);
}

async function readJsonFile(file, label) {
  let raw;
  try {
    raw = await readFile(file, "utf8");
  } catch {
    fail([`missing ${label}: ${file}`]);
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    fail([`invalid JSON in ${label}: ${file}: ${err.message}`]);
  }
}

async function loadSurfaceImpls() {
  const src = await readFile(MANIFEST_PATH, "utf8");
  const ids = [...src.matchAll(/^\s*"([^"]+)": \(\) => import\(/gm)].map((m) => m[1]);
  if (ids.length === 0) fail([`no surface loaders found in ${MANIFEST_PATH}`]);
  return new Set(ids);
}

function indexByteRows(label, data) {
  const map = new Map();
  const bad = [];
  for (const row of data.pairs ?? []) {
    if (typeof row.tool !== "string" || typeof row.format !== "string") bad.push(`${label}: row without tool or format`);
    if (!BYTE_STATUSES.has(row.status)) bad.push(`${label}: unknown status "${row.status}" for ${row.tool}:${row.format}`);
    const k = key(row.tool, row.format);
    if (map.has(k)) bad.push(`${label}: duplicate row ${k}`);
    map.set(k, row);
  }
  if (bad.length) fail(bad);
  return map;
}

async function main() {
  const registry = await loadRegistry();
  const surfaceImpls = await loadSurfaceImpls();

  // 1. Declared pairs, each in exactly one partition.
  const declared = new Map();
  const mp4Declared = [];
  let registryTotal = 0;
  for (const t of registry.TOOLS) {
    for (const f of t.exports ?? []) {
      registryTotal += 1;
      const k = key(t.id, f);
      if (HIDDEN_FORMATS.has(f)) { mp4Declared.push(k); continue; }
      if (declared.has(k)) fail([`duplicate declared pair: ${k}`]);
      const partition = surfaceImpls.has(t.impl) ? "surface" : TEXT_FORMATS.has(f) ? "text" : "generic";
      declared.set(k, { tool: t.id, format: f, input: t.input, partition });
    }
  }
  if (mp4Declared.length) fail(["MP4 declared while hidden:", ...mp4Declared.map((k) => `  ${k}`)]);

  // 2. Byte results, one file per partition.
  const files = {};
  for (const [p, names] of Object.entries(PARTITION_FILES)) {
    const docs = await Promise.all(names.map((name) => readJsonFile(path.join(EXPECT_DIR, name), `${p} byte results`)));
    files[p] = indexByteRows(p, { pairs: docs.flatMap((doc) => doc.pairs ?? []) });
  }

  // 3. Coverage: no pair in two files, no orphan row, every declared pair has a row in its partition.
  const problems = [];
  const foundIn = new Map();
  for (const [p, map] of Object.entries(files)) for (const k of map.keys()) {
    foundIn.set(k, [...(foundIn.get(k) ?? []), p]);
  }
  for (const [k, ps] of foundIn) if (ps.length > 1) problems.push(`pair appears in two partitions: ${k} (${ps.join(", ")})`);
  const hiddenRows = new Map(); // key -> { file, row }
  for (const [p, map] of Object.entries(files)) for (const [k, row] of map) {
    const d = declared.get(k);
    if (!d) {
      if (NO_FIT_MP4.has(k)) continue;
      if (HIDDEN_FILES.has(p) && HIDDEN_FORMATS.has(row.format)) { hiddenRows.set(k, { file: p, row }); continue; }
      problems.push(`${p} byte row matches no declared pair: ${k}`);
    } else if (d.partition !== p) {
      problems.push(`pair ${k} is declared as ${d.partition} but has a row in the ${p} file`);
    }
  }
  for (const [k, d] of declared) {
    if (!files[d.partition].has(k)) problems.push(`declared ${d.partition} pair has no row in its partition: ${k}`);
  }
  if (problems.length) fail(["Byte coverage gaps:", ...problems.map((m) => `  ${m}`)]);

  const counts = Object.fromEntries(Object.keys(PARTITION_FILES).map((p) => [p, [...declared.values()].filter((d) => d.partition === p).length]));
  const sum = counts.generic + counts.text + counts.surface;
  if (sum !== registryTotal) fail([`count check failed: generic ${counts.generic} + text ${counts.text} + surface ${counts.surface} = ${sum} != registry ${registryTotal}`]);

  // 4. Baseline (repo file).
  const base = await readJsonFile(BASELINE_PATH, "baseline");
  const p0ByKey = new Map();
  for (const r of base.rows) {
    const k = key(r.tool, r.format);
    if (p0ByKey.has(k)) fail([`duplicate baseline row: ${k}`]);
    p0ByKey.set(k, r);
  }
  const changeIntoKey = new Map();
  for (const r of base.rows.filter((x) => x.p0Action === "change")) {
    if (!r.changeTarget) fail([`baseline change row without target: ${key(r.tool, r.format)}`]);
    changeIntoKey.set(key(r.tool, r.changeTarget), r);
  }
  const p0KeepTools = new Set(base.rows.filter((r) => r.p0Action === "keep").map((r) => r.tool));

  // 5. Join declared pairs to the baseline and to byte rows.
  const used = new Set();
  const rowsBy = { generic: [], text: [], surface: [] };
  for (const [k, d] of declared) {
    const fx = files[d.partition].get(k);
    let p0Label;
    let p4Action;
    if (p0ByKey.has(k)) {
      const p0 = p0ByKey.get(k);
      used.add(k);
      p0Label = p0.p0Action;
      p4Action = p0.p0Action === "rebuild" || p0.p0Action === "hold" ? p0.p0Action : "keep";
    } else if (changeIntoKey.has(k)) {
      const c = changeIntoKey.get(k);
      used.add(key(c.tool, c.format));
      p0Label = `change (from ${c.format})`;
      p4Action = "change";
    } else {
      p0Label = "none (new)";
      p4Action = "new";
    }
    rowsBy[d.partition].push({
      tool: d.tool, format: d.format, input: fx.input ?? d.input, partition: d.partition,
      byteStatus: `${fx.status} (${fx.stage})`, status: fx.status, p0Label, p4Action,
      p0Remove: p0ByKey.get(k)?.p0Action === "remove",
    });
  }
  for (const p of Object.keys(rowsBy)) sortRows(rowsBy[p]);

  const hidden = [];
  for (const [k, { file, row }] of hiddenRows) {
    const p0 = p0ByKey.get(k);
    if (p0) used.add(k);
    const rebuild = p0?.p0Action === "rebuild";
    hidden.push({
      tool: row.tool, format: row.format, input: row.input, byteStatus: `${row.status} (${row.stage})`, status: row.status,
      p0Label: p0 ? p0.p0Action : "none", p4Action: rebuild ? "rebuild (hidden)" : "hidden", p0Rebuild: rebuild, file,
    });
  }
  sortRows(hidden);

  const removed = base.rows
    .filter((r) => !used.has(key(r.tool, r.format)) && !hiddenRows.has(key(r.tool, r.format)))
    .map((r) => ({ tool: r.tool, format: r.format, p0Label: r.p0Action, kind: r.kind }));
  sortRows(removed);

  // 6. Counts and reconciliation.
  const all = [...rowsBy.generic, ...rowsBy.text, ...rowsBy.surface];
  const actionCount = (action) => all.filter((r) => r.p4Action === action).length;
  const statusCount = (rows) => {
    const c = { ok: 0, "known-bad": 0, blocked: 0, skipped: 0 };
    for (const r of rows) c[r.status] += 1;
    return c;
  };
  const sc = statusCount([...all, ...hidden]);
  const toolsOf = (rows) => new Set(rows.map((r) => r.tool)).size;
  const A = all.filter((r) => r.p0Remove);
  const B = all.filter((r) => r.format === "zip" && r.p0Label === "none (new)" && p0KeepTools.has(r.tool));
  const C = hidden.filter((r) => r.p0Rebuild);
  const D = all.filter((r) => r.p0Label === "none (new)");
  const dBinHtml = D.filter((r) => r.partition === "generic").length;
  const dText = D.filter((r) => r.partition === "text").length;
  const dSurf = D.filter((r) => r.partition === "surface").length;
  const dSurfText = D.filter((r) => r.partition === "surface" && TEXT_FORMATS.has(r.format)).length;
  const hiddenGeneric = hidden.filter((r) => r.file === "generic").length;
  const hiddenSurface = hidden.filter((r) => r.file === "surface").length;
  const htmlDeclared = all.filter((r) => r.format === "html").length;
  const fmt = (r) => key(r.tool, r.format);
  const cols = ["Tool", "Format", "Input", "Byte status", "Baseline action", "Current action"];
  const toCells = (r) => [r.tool, r.format, r.input, r.byteStatus, r.p0Label, r.p4Action];

  const md = [];
  md.push("# Export matrix", "");
  md.push("Source: `scripts/generate-export-matrix.mjs` from four inputs: declared export pairs in `src/core/registry.ts`, the byte results in `tests/e2e/fixtures/export-expectations.json` (generic), `tests/e2e/fixtures/export-text-expectations.json` (text), and `tests/e2e/fixtures/export-surface-expectations.json` (surface), and the baseline in `reports/ui-redesign/export-baseline-p0.json`. Command: `node scripts/generate-export-matrix.mjs`. Do not edit by hand.", "");
  md.push("## Summary", "");
  md.push(`- Registry declared pairs: ${registryTotal} = generic ${counts.generic} + text ${counts.text} + surface ${counts.surface}. Check: pass.`);
  md.push(`- Declared pairs by partition: generic ${counts.generic} on ${toolsOf(rowsBy.generic)} tools, text ${counts.text} on ${toolsOf(rowsBy.text)} tools, surface ${counts.surface} on ${toolsOf(rowsBy.surface)} tools.`);
  md.push(`- Hidden MP4: ${hidden.length} on ${toolsOf(hidden)} tools (not declared): generic file ${hiddenGeneric}, surface file ${hiddenSurface}.`);
  md.push(`- Byte status, all rows including hidden: ok ${sc.ok}, known-bad ${sc["known-bad"]}, blocked ${sc.blocked}, skipped ${sc.skipped}.`);
  md.push(`- HTML pairs declared: ${htmlDeclared}.`, "");
  md.push("## Reconciliation with the approved matrix", "");
  md.push(`- Baseline rows: generic ${base.rows.filter((r) => r.kind === "generic").length}, surface ${base.rows.filter((r) => r.kind === "surface").length}, html ${base.rows.filter((r) => r.kind === "html").length}.`);
  md.push(`- Current state, declared pairs: keep ${actionCount("keep")}, rebuild ${actionCount("rebuild")}, change ${actionCount("change")}, hold ${actionCount("hold")}, new relative to the baseline ${actionCount("new")}.`);
  md.push(`- Current state, removed: remove ${removed.length} (baseline pairs no longer declared, excluding hidden MP4).`);
  md.push(`- Current state, hidden MP4: rebuild (hidden) ${hidden.filter((r) => r.p4Action === "rebuild (hidden)").length}, hidden ${hidden.filter((r) => r.p4Action === "hidden").length}.`);
  md.push(`- D (declared pairs absent from the baseline matrix; baseline change targets count as present): ${D.length} = new binary and html ${dBinHtml}, new text ${dText} (non-surface), new surface ${dSurf} (${dSurfText} of them text formats).`, "");
  md.push(`### A. Remove pairs still declared (${A.length})`, "", bullets(A.map(fmt)), "");
  md.push(`### B. Keep tools now declared as zip (${B.length})`, "", bullets(B.map(fmt)), "");
  md.push(`### C. MP4 rebuild pairs now hidden (${C.length})`, "", bullets(C.map(fmt)), "");
  md.push(`### D. Declared pairs new relative to the baseline (${D.length})`, "", bullets(D.map(fmt)), "");
  md.push("## Generic pairs", "", table(cols, rowsBy.generic.map(toCells)), "");
  md.push("## Text pairs", "", table(cols, rowsBy.text.map(toCells)), "");
  md.push("## Surface pairs", "", table(cols, rowsBy.surface.map(toCells)), "");
  md.push("## Hidden pairs", "", table([...cols, "Reason"], hidden.map((r) => [...toCells(r), HIDDEN_REASON])), "");
  md.push("## Removed pairs", "", removed.length ? table(["Tool", "Format", "Baseline action", "Current state"], removed.map((r) => [r.tool, r.format, r.p0Label, "not declared"])) : "None.", "");

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, "export-matrix.md"), md.join("\n"));
  console.log(`export-matrix: wrote ${path.join(OUT_DIR, "export-matrix.md")} (generic ${counts.generic}, text ${counts.text}, surface ${counts.surface}, hidden ${hidden.length} [generic ${hiddenGeneric}, surface ${hiddenSurface}], removed ${removed.length}, D ${D.length})`);
}

main().catch((err) => {
  if (err instanceof MatrixError) console.error(`export-matrix: ${err.message}`);
  else console.error(`export-matrix: unexpected error: ${err?.stack ?? err}`);
  process.exit(1);
});
