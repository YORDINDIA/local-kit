import { describe, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
import impl from "../src/features/pdf/pdf-inspector";
import { pdfFixture } from "./e2e/utils";

describe("qa pdf inspector", () => {
  it("inspects a simple generated PDF", async () => {
    const fixture = await pdfFixture(2);
    const file = new File([fixture.buffer], fixture.name, { type: fixture.mimeType });
    const result = await impl({ files: [file], options: {} }, { signal: new AbortController().signal });
    expect(result.metadata?.pages).toBe(2);
  });
});
