# Art manifest (P6, Agnes image generation)

Model: `agnes-image-2.5-flash`, tier 1K. Raw PNGs: `/tmp/art-raw/` (outside repo). Convert: `cwebp -q 82 -m 6`. Pixel sizes from `sips`, bytes from `stat -f %z`.
Prompt ID: no P-IDs exist in `reports/art-prompts.md`. The prompt ID below is the file slug (for example `cover-pdf`).

| File | Prompt ID | Pixels | Bytes | Status | Reason |
|---|---|---|---|---|---|
| cover-images.webp | cover-images | 864x1152 | 38472 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-pdf.webp | cover-pdf | 864x1152 | 16672 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-data.webp | cover-data | 864x1152 | 13644 | pass | Paper recoloured to #F5F4ED (corner dE76 0.32); motif unchanged (P6). Span shifts -0.031 on faint edges (fixed reference). |
| cover-developer.webp | cover-developer | 864x1152 | 16728 | pass | Frame recoloured; inner card unchanged (P6) |
| cover-text.webp | cover-text | 864x1152 | 37052 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-design.webp | cover-design | 864x1152 | 25974 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-files.webp | cover-files | 864x1152 | 18084 | pass | Folder fill is saturated; motif unchanged (P6). Check in situ at P3. |
| cover-utilities.webp | cover-utilities | 864x1152 | 23656 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-business.webp | cover-business | 864x1152 | 17806 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-social.webp | cover-social | 864x1152 | 18432 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-security.webp | cover-security | 864x1152 | 12424 | pass | Paper recoloured to #F5F4ED (corner dE76 0.51 or less); motif unchanged (P6) |
| cover-media.webp | cover-media | 864x1152 | 12590 | pass (fixed in P6) | Fixed in P6. Corner #F5F4ED, dE76 0.00. Span 0.6377 (measure.py, thr 110). |
| cover-career.webp | cover-career | 864x1152 | 15588 | pass (fixed in P6) | Fixed in P6. Corner #F5F4ED, dE76 0.00. Span 0.6990 (measure.py, thr 110). |
| hero-dark.webp | hero-dark | 1312x736 | 36042 | superseded | Attempt 0 showed numerals on the ruler. Retry 1 changed the ruler to plain tick marks and added "no numerals" to the prompt. Retry 1 passed its own check, then the dark-ground rerun (next row) overwrote its file. Not shipped. |
| hero-dark.webp | hero-dark | 1312x736 | 39032 | pass | Shipped file. Attempt 1 (dark-ground rerun, raw `/tmp/art-raw/hero-dark-dark-r1.png`). Placement relaxed by orchestrator: toolbox starts near 58% of width; left half empty; re-check in situ at P3. |
| empty-state.webp | empty-state | 1152x864 | 11160 | pass | |
| not-found.webp | not-found | 1152x864 | 8168 | pass | |
| no-match.webp | no-match | 1152x864 | 24520 | pass | |
| settings.webp | settings | 1152x864 | 7214 | pass | |
| contact.webp | contact | 1152x864 | 12458 | pass | |

Totals: 19 files, 369674 bytes (about 361 KB). Retries used: 1 (hero-dark). Quota: no 402 or 429 errors. About 20 image generations run in total, plus one rejected developer regeneration (motif span 0.6771 against 0.4329; not used).
Raw files kept: `/tmp/art-raw/hero-dark.png` (rejected attempt 0), `/tmp/art-raw/hero-dark-r1.png` (retry 1, superseded), and `/tmp/art-raw/hero-dark-dark-r1.png` (shipped).
Prior `public/art/` contents backed up to `/tmp/art-prev/`.
