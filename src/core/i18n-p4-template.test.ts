import { describe, expect, it } from "vitest";
import { DICTIONARIES, SUPPORTED_LOCALES, t } from "./i18n";

// Keys added for the template workspace. Each must exist in every locale and keep the EN placeholders.
const P4_KEYS = [
  "tool.runner.unavailable", "tool.runner.fallbackError", "tool.notice.noTextToCopy", "tool.notice.copyBlocked",
  "tool.notice.emptyOutput", "tool.notice.saveFailed", "tool.notice.fileFallback", "tool.notice.noFile",
  "tool.notice.formatUnavailable", "tool.inputHint.folder", "tool.inputHint.file", "tool.inputHint.files",
  "tool.howTo.openTool", "tool.howTo.typeText", "tool.howTo.dropFolder", "tool.howTo.dropFiles",
  "tool.howTo.optionsWorkbench", "tool.howTo.optionsPanel", "tool.howTo.runStep", "tool.related.alsoNeed",
  "tool.dropzone.hint", "tool.folderButton", "tool.files.more", "tool.files.selectedOne", "tool.files.selectedMany",
  "tool.output.noActions", "tool.placeholder.running", "tool.placeholder.idle", "tool.controls", "tool.runsLocally",
  "tool.accepts", "tool.preview.resultAlt", "tool.preview.htmlTitle", "tool.preview.pdfTitle", "tool.preview.noImage",
  "tool.preview.downloadPdf", "tool.preview.rowsShown", "tool.preview.noChartData", "tool.preview.noColor",
  "tool.preview.downloadMedia", "tool.preview.noDownloadable", "tool.preview.complete", "tool.preview.noText",
  "tool.export.readFailed", "tool.export.noCanvas", "tool.export.cannotSave", "tool.export.convertedDetail",
];

const placeholders = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("template keys", () => {
  it("lists 47 keys", () => {
    expect(P4_KEYS).toHaveLength(47);
  });

  for (const locale of SUPPORTED_LOCALES) {
    it(`defines every key in ${locale} with the EN placeholders`, () => {
      for (const key of P4_KEYS) {
        const value = DICTIONARIES[locale][key];
        expect(value, `${locale} ${key}`).toBeTruthy();
        expect(placeholders(value), `${locale} ${key}`).toEqual(placeholders(DICTIONARIES.en[key]));
      }
    });
  }

  it("interpolates a variable in a non-English locale", () => {
    expect(t("tool.notice.formatUnavailable", "de", { format: "PNG" })).toContain("PNG");
  });
});
