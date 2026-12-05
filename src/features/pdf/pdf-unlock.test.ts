import { describe, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
import type { ToolRunContext, ToolRunInput } from "../../core/types";
import impl from "./pdf-unlock";

async function run(options: Record<string, unknown>, bytes: Uint8Array) {
  const file = new File([bytes as BlobPart], "sample.pdf", { type: "application/pdf" });
  const input = { files: [file], options } as unknown as ToolRunInput;
  const ctx = { signal: new AbortController().signal } as unknown as ToolRunContext;
  return impl(input, ctx);
}

describe("pdf-unlock encryption modes", () => {
  it("protect returns a real encrypted PDF with the suffix -protected", async () => {
    const doc = await PDFDocument.create();
    doc.addPage().drawText("hello");
    const source = await doc.save();
    const result = await run({ mode: "protect", password: "pw-123" }, source);
    const file = result.files?.[0];
    expect(result.files).toHaveLength(1);
    expect(file?.name).toBe("sample-protected.pdf");
    if (!file) throw new Error("No output file.");
    const bytes = new Uint8Array(await file.blob.arrayBuffer());
    expect(Buffer.from(bytes.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
    expect(Buffer.from(bytes).toString("latin1")).toMatch(/\/Encrypt\b/);
  });

  it("rejects an unknown mode", async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    await expect(run({ mode: "nope" }, await doc.save())).rejects.toThrow(/Unknown PDF protection mode/);
  });
});
