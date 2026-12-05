import { describe, expect, it } from "vitest";
import impl from "./zip-tool";

const ctx = { signal: new AbortController().signal, onProgress: () => {} } as never;
const PK_MAGIC = [0x50, 0x4b, 0x03, 0x04];

async function magic(blob: Blob): Promise<number[]> {
  return Array.from(new Uint8Array(await blob.arrayBuffer()).slice(0, 4));
}

describe("zip-tool outputs named .zip", () => {
  it("writes a real ZIP for one entry", async () => {
    const result = await impl(
      { files: [new File(["hello"], "a.txt")], options: { tab: "create", archiveName: "one" } } as never,
      ctx,
    );
    const out = result.files?.[0];
    expect(out?.name).toBe("one.zip");
    expect(await magic(out!.blob)).toEqual(PK_MAGIC);
  });

  it("writes a real ZIP for two entries", async () => {
    const result = await impl(
      { files: [new File(["hello"], "a.txt"), new File(["world"], "b.txt")], options: { tab: "create", archiveName: "two" } } as never,
      ctx,
    );
    const out = result.files?.[0];
    expect(out?.name).toBe("two.zip");
    expect(await magic(out!.blob)).toEqual(PK_MAGIC);
  });

  it("writes a real ZIP for multi-entry extract", async () => {
    const created = await impl(
      { files: [new File(["hello"], "a.txt"), new File(["world"], "b.txt")], options: { tab: "create", archiveName: "src" } } as never,
      ctx,
    );
    const archive = new File([created.files![0].blob], "src.zip", { type: "application/zip" });
    const result = await impl({ files: [archive], options: { tab: "extract" } } as never, ctx);
    const out = result.files?.[0];
    expect(out?.name).toBe("extracted.zip");
    expect(await magic(out!.blob)).toEqual(PK_MAGIC);
  });
});
