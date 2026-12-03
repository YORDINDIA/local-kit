import type { ToolImplementation } from "../../core/types";
import { loadPdf, readBytes, requireFiles } from "./helpers/pdf";
import { inspectStructure } from "./helpers/inspect";

function paperName(width: number, height: number): string {
  const pts = [
    ["A4", 595, 842], ["Letter", 612, 792], ["Legal", 612, 1008],
    ["A3", 842, 1191], ["A5", 420, 595], ["Tabloid", 792, 1224],
  ] as const;
  for (const [name, w, h] of pts) {
    if (Math.abs(width - w) < 3 && Math.abs(height - h) < 3) return name;
    if (Math.abs(width - h) < 3 && Math.abs(height - w) < 3) return `${name} (landscape)`;
  }
  return "Custom";
}

const impl: ToolImplementation = async (input, ctx) => {
  const doc = await loadPdf(await readBytes(requireFiles(input)[0], ctx));
  const report = await inspectStructure(doc, ctx);
  const rows = report.pageSizes.map((p) =>
    `| ${p.page} | ${p.width} | ${p.height} | ${paperName(p.width, p.height)} | ${p.rotation}° | ${p.cropBox} |`,
  ).join("\n");
  return {
    text: `| Page | Width (pt) | Height (pt) | Paper | Rotation | CropBox |\n| --- | --- | --- | --- | --- | --- |\n${rows}`,
    json: report.pageSizes.map((p) => ({ ...p, paper: paperName(p.width, p.height) })),
    metadata: { pages: report.pages },
  };
};
export default impl;
