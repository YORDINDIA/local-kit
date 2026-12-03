// Internal generator (excluded from the impl manifest by the helpers/ directory).
// Creates one thin default-export wrapper per implementation id.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(dirname(fileURLToPath(import.meta.url))))); // src/

const DATA = `csv-studio json-studio csv-analyzer csv-cleaner csv-chart csv-duplicates csv-missing csv-split-column csv-merge-columns csv-sort-filter csv-to-json json-to-csv json-formatter json-validator json-viewer json-schema json-diff tsv-to-csv csv-to-tsv csv-delimiter-converter csv-validator csv-formatter statistics-calculator standard-deviation percentile-calculator yaml-json json-minifier json-sort-keys json-flatten json-unflatten json-escape json-unescape json-path json-to-typescript csv-to-sql json-to-sql mock-data-generator mock-csv`.split(" ");

const TEXT = `markdown-editor markdown-preview text-cleaner text-analyzer word-counter character-counter reading-time remove-duplicate-lines sort-lines reverse-lines remove-empty-lines extract-urls extract-emails extract-hashtags extract-mentions case-converter camel-case pascal-case snake-case kebab-case slug-generator lorem-ipsum text-diff find-replace line-numbers whitespace-visualizer markdown-to-html html-to-markdown markdown-toc markdown-link-extractor markdown-formatter duplicate-word-finder repeated-phrase-finder shuffle-lines trim-whitespace remove-extra-spaces strip-html-tags smart-quotes extract-numbers extract-phone-numbers constant-case dot-case path-case lowercase uppercase title-case sentence-case sentence-counter paragraph-counter line-counter markdown-diff fancy-text-generator bold-text-generator italic-text-generator cursive-text-generator strikethrough-text upside-down-text small-caps-text bubble-text fancy-to-plain-text unicode-inspector`.split(" ");

const DEV = `regex-tester regex-library diff-checker base64 base64-decode url-encoder url-decoder html-entities html-decode nanoid-generator timestamp-converter sql-formatter sql-minifier yaml-formatter xml-formatter xml-validator cron-helper http-status mime-lookup user-agent browser-info keyboard-tester hex-encoder hex-decoder binary-converter ascii-converter octal-converter unicode-converter code-point-converter base32-encoder rot13 morse-code url-parser url-cleaner utm-cleaner query-string-builder query-string-parser utm-builder http-client curl-converter curl-generator fetch-generator axios-generator httpie-generator http-headers-reference git-commands ascii-table gitignore-generator conventional-commit git-branch-name semver-calculator semver-parser github-url-parser sql-insert-generator sql-in-clause mock-json html-formatter html-minifier css-formatter css-minifier html-playground css-playground javascript-playground regex-escape regex-splitter regex-match-extractor subnet-calculator cidr-splitter ip-range-to-cidr ipv6-calculator ip-converter chmod-calculator unix-timestamp timezone-converter`.split(" ");

const CONFIG = [
  { family: "data", ids: DATA, runner: "runDataAlias", importPath: "./helpers/shared" },
  { family: "text", ids: TEXT, runner: "runTextAlias", importPath: "./helpers/shared" },
  { family: "developer", ids: DEV, runner: "runDeveloperAlias", importPath: "./helpers/shared" },
];

for (const { family, ids, runner, importPath } of CONFIG) {
  const dir = join(root, "features", family);
  mkdirSync(dir, { recursive: true });
  for (const id of ids) {
    const actualRunner = id === "mock-json" ? "runDataTool" : runner;
    const actualImport = id === "mock-json" ? "../data/helpers/shared" : importPath;
    const source = `// Generated thin wrapper for implementation id "${id}".\n` +
      `import type { ToolImplementation } from "../../core/types";\n` +
      `import { ${actualRunner} } from "${actualImport}";\n\n` +
      `const impl: ToolImplementation = (input, context) => ${actualRunner}("${id}", input, context);\n\n` +
      `export default impl;\n`;
    writeFileSync(join(dir, `${id}.ts`), source, "utf8");
  }
}

console.log(`Generated ${DATA.length + TEXT.length + DEV.length} wrappers (data ${DATA.length}, text ${TEXT.length}, developer ${DEV.length}).`);
