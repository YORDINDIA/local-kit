import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { formatMismatch } from "./export-helpers";

// Byte checks for surface-module pairs (matrix section "Surface pairs").
// Each pair drives the surface module through its run control, then reads the download control's bytes.
// Only pairs that produced real bytes in the surface audit (audit-run.jsonl) have a check here.
// Pairs with no reachable download control are listed in the surface report as open gaps. They have no skip.

type Pair = { id: string; format: "pdf" | "wav"; run: string; download: string };

const PAIRS: Pair[] = [
  ...["invoice-generator", "receipt-generator", "quote-generator", "bill-generator", "expense-report", "packing-slip", "invoice-hours", "purchase-order", "proforma-invoice", "credit-note"].map(
    (id): Pair => ({ id, format: "pdf", run: "Generate PDF", download: "Download PDF" }),
  ),
  { id: "frequency-sweep", format: "wav", run: "Render WAV", download: "Download WAV" },
  { id: "binaural-beats", format: "wav", run: "Render WAV", download: "Download WAV" },
  { id: "dtmf-generator", format: "wav", run: "Render WAV", download: "Download WAV" },
  { id: "tone-generator", format: "wav", run: "Render WAV", download: "Download WAV" },
  { id: "noise-generator", format: "wav", run: "Render WAV", download: "Download WAV" },
  { id: "metronome", format: "wav", run: "Render WAV", download: "Download WAV" },
];

for (const pair of PAIRS) {
  test(`${pair.id} -> ${pair.format} (surface)`, async ({ page }, testInfo) => {
    await page.goto(`/tools/${pair.id}/`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: pair.run }).first().click();
    const download = page.getByRole("button", { name: pair.download }).first();
    await expect(download, `surface download control: ${pair.download}`).toBeVisible({ timeout: 30000 });
    testInfo.annotations.push({ type: "reached", description: "byte-check" });
    const [event] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), download.click()]);
    const path = await event.path();
    if (!path) throw new Error("Download produced no file path");
    expect(event.suggestedFilename().endsWith(`.${pair.format}`), "file extension").toBe(true);
    expect(formatMismatch(pair.format, readFileSync(path))).toBeNull();
  });
}
