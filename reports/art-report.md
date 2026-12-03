# Artwork report — local.kit

Date: 2026-12-03. Owner: artwork agent (shared task `task-8`). Scope: `public/art/**` and this report.

## Summary

Original artwork was generated with `agnes-image-2.5-flash` through the `agnes-ai` skill script. The set contains one hero, twelve category covers, one empty-state image, one open-graph image, and one hand-written SVG favicon. Every raster variant was opened and inspected before acceptance. Rejected variants were deleted. Final art size is 447,577 bytes (0.43 MB), well below the 4 MB budget.

No generated text appears in any accepted image. No third-party artwork, stock image, logo, or copied brand element was used.

## Files

| File | Bytes | Pixels | Role |
|---|---:|---|---|
| `hero.webp` | 96,982 | 2624x1472 | Home hero; 16:9 |
| `cover-images.webp` | 14,378 | 1152x864 | Images category cover |
| `cover-pdf.webp` | 16,572 | 1152x864 | PDF category cover |
| `cover-data.webp` | 10,314 | 1152x864 | Data category cover |
| `cover-developer.webp` | 14,648 | 1152x864 | Developer category cover |
| `cover-text.webp` | 25,898 | 1152x864 | Text category cover |
| `cover-design.webp` | 21,632 | 1152x864 | Design category cover |
| `cover-files.webp` | 27,280 | 1152x864 | Files category cover |
| `cover-utilities.webp` | 17,396 | 1152x864 | Utilities category cover |
| `cover-business.webp` | 15,580 | 1152x864 | Business category cover |
| `cover-social.webp` | 21,292 | 1152x864 | Social category cover |
| `cover-security.webp` | 17,640 | 1152x864 | Security category cover |
| `cover-media.webp` | 16,664 | 1152x864 | Media category cover |
| `empty.webp` | 33,026 | 1152x864 | Empty state |
| `og.webp` | 97,582 | 2400x1260 | Open graph; 2x of 1200x630 |
| `favicon.svg` | 693 | 64x64 viewBox | Site mark |

Total: 16 files, 447,577 bytes (0.43 MB). Source PNGs and preview files were deleted. The full prompt log is in `public/art/PROMPTS.md`.

## Visual rationale

### Hero

The hero shows a calm workbench with one focal object: an open folder-style toolbox on the right. Inside are a ruler, scissors, a stamp, a brush, and folded cards. A cyan handle and one orange dot give the two accent notes. The left two thirds are empty warm paper. This gives a clean overlay area for the headline.

Four variants were generated. Variant 1 had the correct objects but a rendered, shaded look. Variant 2 was an overhead flat-lay with a hard cast shadow and weak orange presence. Variant 3 had the cleanest line work but showed a closed folder on a shelf, not a workbench toolbox. Variant 4 used a stricter flat paper-cut prompt and matched the design direction best. Variant 4 was kept.

### Category covers

Each cover uses one distinct line-art motif, centred on warm paper with a wide empty margin:

- `images`: framed sun-and-hills ink drawing with a cyan crop bracket.
- `pdf`: stacked sheets with a folded corner, blank ruled lines, cyan tab, orange wax seal.
- `data`: ink grid with three bars in cyan, orange, and ink.
- `developer`: large angle brackets and a slash, with a cyan cursor mark and orange dot.
- `text`: open notebook with blank ruled lines and a fountain pen nib.
- `design`: fan of five paper swatches with a compass and triangle ruler.
- `files`: folder with blank sheets, tied with a cyan string and an orange dot.
- `utilities`: blank calculator with one cyan key and one orange key, plus a ruler.
- `business`: blank perforated slip with an orange coin.
- `social`: three speech bubbles with cyan dots and orange heart outlines.
- `security`: padlock with cyan shackle and orange keyhole on a paper tag.
- `media`: film strip with sprocket holes, one cyan frame, one orange frame, and a play triangle.

All twelve share the same paper-cut shapes and ink line weight. They read as one family when shown in the category grid. Blank lines, tick marks, and symbols were used instead of letters, so no image carries text.

### Empty state and OG

The empty-state image shows one empty folder-case on a workbench, a cyan status dot above it, and a small orange corner tab. It signals a ready workspace with no files, without a message or label.

The OG image repeats the workbench and toolbox motif at 2K and keeps the left half empty for a title overlay. It was centre-cropped from 2624x1472 to 2400x1260 to match the 1200x630 social aspect at 2x scale. The focal toolbox remains fully inside the crop.

### Favicon

The favicon is a hand-written SVG mark. It shows a rounded paper card with a folder-case, a cyan handle, and one orange dot. It uses only design tokens and stays legible at small sizes. It contains no text. The SVG was rendered with `rsvg-convert` and inspected at 512x512 before acceptance.

## Match to design tokens

| Token | Value | Use in art |
|---|---|---|
| Warm paper frame | `#E8E6E1` | Background of all images; open space in hero and OG |
| Card | `#FCFBF8` | Toolbox bodies, sheets, swatches, favicon card |
| Inset | `#EFEBE3` | Folded-paper interiors and the folder body in the favicon |
| Ink | `#1D1C1A` | All outlines, ruled lines, brackets, and grid lines |
| Local-status cyan | `#2E8F96` | Small status dots, tabs, handles, brackets, one accent bar |
| Signal orange | `#FF5A1F` | One dot or seal per image; accent bar and coin |
| Warm brown shadow | low-saturation brown | Only in the hero, empty state, and OG contact shadows |

The art follows the workbench world in `DESIGN.md`: simple local tools, paper-cut shapes, ink hairlines, and quiet composition. There are no gradient blobs, purple, glow, floating 3D objects, or fake app windows. The cyan mark in the images is small and reads as a status accent, not decoration.

## Quality checks

Every generated PNG was opened with `read_image` and reviewed for: text or logos, palette drift, style consistency, one clear motif, and composition. The cropped OG and the rendered favicon were also inspected. The OG ruler was zoomed to confirm its marks are tick marks and decorative curls, not readable text.

Accepted variants met all checks. No accepted image contains text.

## Failures and resolutions

1. **WebP conversion with `sips` failed.** `sips -s format webp` returned error 13 ("Can't write format: org.webmproject.webp") on this macOS build. The first hero conversion produced no file, and the draft PNGs had already been removed. The hero was regenerated with the identical prompt. Conversion moved to `cwebp -q 82`, with Pillow used for the OG crop and encode. All later conversions succeeded.
2. **First `images` cover used an off-palette colour.** The model filled the sun with bright yellow. The cover was regenerated with an explicit instruction that the sun be an unfilled ink outline, never a yellow or coloured disc. The second version passed.
3. **Hero variants 1-3 rejected** for rendered shading, hard shadow with weak orange, and wrong focal object. Variant 4 was accepted.

No API quota errors or HTTP 402/429 responses occurred. All calls used `agnes-image-2.5-flash` at 1K or 2K.

## Notes for integration

- Use `hero.webp` at full width in the home hero. The headline goes in the left open area.
- Use `cover-<category>.webp` on the folder-style category cards. All files use the exact category slugs from the catalog.
- Use `empty.webp` for the empty file state and `og.webp` for `og:image`.
- Reference `favicon.svg` from the site head. The file is world-readable (0644).
- No 1:1 cover variants were produced. The 4:3 files have a wide margin and crop cleanly to square if a square slot is needed later.
