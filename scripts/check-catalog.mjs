import { readFile } from "node:fs/promises";

const catalog = JSON.parse(await readFile(new URL("../src/sourceCatalog.json", import.meta.url), "utf8"));
const ids = new Set(catalog.map((tool) => tool.id));
if (catalog.length !== 694 || ids.size !== catalog.length) {
  throw new Error(`Expected 694 unique catalog entries, got ${catalog.length} entries and ${ids.size} IDs.`);
}
console.log(`Catalog check passed: ${catalog.length} unique tools.`);
