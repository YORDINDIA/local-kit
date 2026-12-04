# Tool count: 546 tools, 694 source rows

## Result

- Public tool count: 546 tools.
- Source rows in `src/sourceCatalog.json`: 694.
- `npm run check:catalog` passes with both figures.

## Why the numbers differ

1. Each source row is one tool in one category.
2. 124 tools appear in two categories. 12 tools appear in three categories.
3. Each extra category adds one row: 546 + 124 + (12 x 2) = 694.

The validator counts unique slugs. A slug is the row `id` without its category prefix (`scripts/validate-catalog.mjs:1692`). The check at `scripts/validate-catalog.mjs:1696` requires 694 rows and 546 slugs.

## Other references

- `scripts/check-catalog.mjs` asserts 694 entries with unique IDs. No npm script runs it. Owner decision needed: fix it or delete it.
- `reports/audit-existing.md` line 14 says "750 tools" and describes 162 seeds plus 588 source-only entries. That figure does not match the current count of 546. The archived copy in this folder is unchanged.
- The tool registry is `src/core/registry.ts`, with one line per tool.
