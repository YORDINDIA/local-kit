import { describe, expect, it } from "vitest";
import impl from "../src/features/data/csv-studio";

describe("QA CSV delimiter regression", () => {
  it("auto delimiter parses a simple comma-separated CSV", async () => {
    const result = await impl(
      { text: "name,age\nAlice,30\nBob,25\n", options: { view: "json", delimiter: "auto" } },
      { signal: new AbortController().signal },
    );
    expect(result.json, JSON.stringify(result.json)).toEqual([
      { name: "Alice", age: "30" },
      { name: "Bob", age: "25" },
    ]);
  });
});
