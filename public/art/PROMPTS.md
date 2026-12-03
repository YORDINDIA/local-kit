# Art generation prompts

All raster art was generated with `agnes-image-2.5-flash`. Every call used the full script path `/Users/sakshammittal/.claude/skills/agnes-ai/scripts/agnes.py`, as the `agnes-ai` skill requires. No stock images, icons, or third-party artwork were used. The favicon is an original hand-written SVG.

Conversion: `cwebp -q 82` for PNG to WebP. The OG image was centre-cropped to 2400x1260 with Pillow before WebP encoding. `sips -s format webp` is not available on this macOS build (error 13, "Can't write format: org.webmproject.webp").

## Shared art system prefix (covers, empty state, OG)

Used verbatim at the start of every 1K cover prompt and the empty-state and OG prompts:

> FLAT HAND-CUT PAPER COLLAGE with fine hand-drawn ink-line detail on warm paper. Completely flat matte paper shapes, no shading, no gradients, no 3D, no glow, no photorealism. Limited palette only: warm paper E8E6E1 background, card FCFBF8, ink 1D1C1A, muted cyan 2E8F96 and signal orange FF5A1F as small accents. One centered single line-art motif, generous empty margin around it, quiet handmade workshop feeling, subtle fine paper grain. Absolutely NO text, NO letters, NO words, NO numbers, NO logos, NO purple, NO gradient blobs.

For the empty state and OG prompts, the sentence "One centered single line-art motif, generous empty margin around it," was replaced with "Quiet handmade workshop feeling, subtle fine paper grain." The full prompt text for each is given below.

## Hero — 2K, 16:9

Four variants were generated. Variant 4 was kept. Variants 1-3 were rejected and deleted.

### hero-v1 — rejected

Prefix (shared by v1-v3):

> Original editorial illustration in a hand-cut paper collage and fine ink-line drawing style on warm paper. Flat matte paper shapes with a subtle fine print dot grain, crisp thin dark ink outlines, slightly irregular handmade cut edges. Strict limited palette: warm paper E8E6E1 background, card FCFBF8, ink 1D1C1A, muted cyan 2E8F96 and signal orange FF5A1F as small accents only. Soft indirect daylight from upper left, gentle warm-brown contact shadows. Calm quiet tactile human-made workshop feeling. Absolutely no text, no letters, no words, no numbers, no logos, no purple, no gradient blobs, no glow, no 3D render, no photorealism.

Scene:

> Wide 16:9 editorial hero. A calm local-tool workshop workbench seen from a slight three-quarter angle. One clear focal object on the RIGHT third: a single upright open folder-style toolbox in warm card FCFBF8, holding a small neat set of simple hand tools: a wooden ruler, a pair of scissors, a round stamp, a paintbrush and a few folded index cards, accented with one cyan tag and one small orange wax seal. The LEFT two thirds are completely empty warm paper E8E6E1 as generous negative space for a headline overlay. A single thin shelf line and one small cyan status dot. Focal object on the right, empty space on the left.

Command: `image ... --size 2K --ratio 16:9 -o public/art/hero-v1.png`

Reason rejected: good content, but the shading reads as a 3D render rather than flat paper-cut art.

### hero-v2 — rejected

Same prefix as v1. Scene:

> Wide 16:9 editorial hero. Overhead flat-lay of a calm local-tool workbench. One clear focal object on the RIGHT side: an open folder-case toolbox in warm card FCFBF8 with a cyan tab, containing a ruler, a pencil, a compass, a small stamp and folded paper sheets, with a single orange accent. Tools are arranged tidily around it. The entire LEFT half is empty warm paper E8E6E1, generous negative space for a headline overlay. Flat even light, thin ink outlines, paper-cut shapes. No text anywhere.

Command: `image ... --size 2K --ratio 16:9 -o public/art/hero-v2.png`

Reason rejected: hard cast shadow, mostly monochrome beige, weaker orange presence.

### hero-v3 — rejected

Same prefix as v1. Scene:

> Wide 16:9 editorial hero. Side view of a calm workshop shelf. The one clear focal object sits on the RIGHT: a closed folder-style tool case standing upright in warm card FCFBF8 with a cyan label tab and a small orange dot, with a few tools peeking out: ruler, brush, stamp. Sparse shelf brackets and a single hanging tag in the background, kept minimal. The LEFT two thirds are empty warm paper E8E6E1 for headline overlay. Quiet paper-cut collage, fine ink linework, soft warm-brown shadows.

Command: `image ... --size 2K --ratio 16:9 -o public/art/hero-v3.png`

Reason rejected: cleanest line work, but the focal object is a closed folder on a shelf, not a workbench toolbox of tools.

### hero-v4 — chosen, saved as `hero.webp`

> FLAT HAND-CUT PAPER COLLAGE illustration, completely flat with no shading and no gradients, layered cut-paper shapes with visible slightly rough paper edges, fine dark ink outlines drawn by hand. Limited flat palette only: warm paper E8E6E1, card FCFBF8, ink 1D1C1A, muted cyan 2E8F96, signal orange FF5A1F. Wide 16:9 editorial hero. A calm workshop workbench: on the RIGHT third one clear focal object, an open folder-style toolbox made of flat card FCFBF8 with a cyan tab, containing a few simple cut-paper tools: a ruler, scissors, a round stamp, a brush and folded index cards, with one small orange dot. Everything is flat matte paper, no 3D, no cast shadows. The LEFT two thirds are entirely empty warm paper E8E6E1 for a headline overlay. Quiet, spare, handmade. Absolutely no text, no letters, no numbers, no logos, no purple, no gradient blobs, no glow, no photorealism.

Command: `image ... --size 2K --ratio 16:9 -o public/art/hero-v4.png` then `cwebp -q 82 public/art/hero-v4.png -o public/art/hero.webp`. Result: 2624x1472, 96,982 bytes. The first conversion attempt failed because `sips` cannot write WebP and the drafts had already been removed; this variant was regenerated with the identical prompt and converted with `cwebp`.

## Category covers — 1K, 4:3

Every cover used the shared art system prefix above plus the scene text below. Command pattern: `image ... --size 1K --ratio 4:3 -o public/art/cover-<category>.png`, then `cwebp -q 82` to `cover-<category>.webp`. Results: 1152x864 each.

| Category | Scene text (appended to shared prefix) | Result |
|---|---|---|
| `images` | "Square-ish 4:3 category cover. Motif: a single paper photo frame containing a landscape drawn ONLY in thin ink outlines: a sun as an unfilled outline circle with short rays, and two simple hills. The sun must be an unfilled ink outline, never a yellow or colored disc. A small cyan crop-corner bracket and one orange dot beside the frame. Use only the listed palette. Simple, iconic, centered." | Accepted after regeneration |
| `pdf` | "Square-ish 4:3 category cover. Motif: a small stack of two folded paper document sheets, the top sheet with a folded corner and simple blank ruled ink lines, closed with a small orange wax seal and one cyan tab. Simple, iconic, centered." | Accepted |
| `data` | "Square-ish 4:3 category cover. Motif: a paper spreadsheet grid drawn in thin ink lines with three simple bar chart columns, one cyan bar, one orange bar, one ink bar, and a few empty grid cells. Simple, iconic, centered." | Accepted |
| `developer` | "Square-ish 4:3 category cover. Motif: a pair of large hand-drawn angle brackets and a forward slash made of ink lines, with a small cyan cursor mark and one orange dot. Pure abstract symbol, no code, no characters. Simple, iconic, centered." | Accepted |
| `text` | "Square-ish 4:3 category cover. Motif: an open paper notebook page with blank ruled ink lines and a single fountain pen nib resting across it, with one small orange dot. Simple, iconic, centered." | Accepted |
| `design` | "Square-ish 4:3 category cover. Motif: a hand-cut color palette fan of five paper chips, one cyan, one orange, the rest warm paper and ink, beside a small ink-line compass and a triangular ruler. Simple, iconic, centered." | Accepted |
| `files` | "Square-ish 4:3 category cover. Motif: a single warm card file folder with a tab, slightly open, with two blank paper sheets peeking out, fastened with a small cyan string tie and one orange dot. Simple, iconic, centered." | Accepted |
| `utilities` | "Square-ish 4:3 category cover. Motif: a simple pocket calculator drawn in thin ink lines with blank round keys, one cyan key and one orange key, and a short ink-line ruler below it. All keys blank, no digits. Simple, iconic, centered." | Accepted |
| `business` | "Square-ish 4:3 category cover. Motif: a blank paper invoice slip with a perforated stub and one flat orange coin beside it, drawn in thin ink lines, entirely blank with no writing. Simple, iconic, centered." | Accepted |
| `social` | "Square-ish 4:3 category cover. Motif: three overlapping paper speech-bubble cards drawn as ink outlines with one small cyan dot and one orange heart outline inside them, absolutely no letters or words. Simple, iconic, centered." | Accepted |
| `security` | "Square-ish 4:3 category cover. Motif: a simple padlock drawn in ink line with a muted cyan shackle, a warm card body and one signal orange keyhole dot, resting on a small paper tag. Simple, iconic, centered." | Accepted |
| `media` | "Square-ish 4:3 category cover. Motif: a short paper film strip with small sprocket holes along both edges and a single ink-line play triangle in the middle frame, one cyan frame and one orange frame. Simple, iconic, centered." | Accepted |

Rejected `images` draft, first generation:

> Square-ish 4:3 category cover. Motif: a single paper photo frame with a cut-paper landscape of a sun and two hills, with a small cyan crop-corner bracket and one orange dot beside it. Simple, iconic, centered.

Reason rejected: the model filled the sun with bright yellow, outside the limited palette. Regenerated with the explicit "unfilled ink outline, never a yellow or colored disc" constraint.

## Empty state — 1K, 4:3

Prompt:

> FLAT HAND-CUT PAPER COLLAGE with fine hand-drawn ink-line detail on warm paper. Completely flat matte paper shapes, no shading, no gradients, no 3D, no glow, no photorealism. Limited palette only: warm paper E8E6E1 background, card FCFBF8, ink 1D1C1A, muted cyan 2E8F96 and signal orange FF5A1F as small accents. Quiet handmade workshop feeling, subtle fine paper grain. Absolutely NO text, NO letters, NO words, NO numbers, NO logos, NO purple, NO gradient blobs. 4:3 empty-state illustration. A calm empty workbench: one open empty folder-case in warm card FCFBF8 sits alone in the centre, completely empty inside, with a single small muted cyan status dot floating just above it and one tiny signal orange corner tab. A few faint ink-line shelf marks behind. Lots of warm paper empty space, quiet and uncluttered, a feeling of ready-to-begin. Simple iconic composition.

Command: `image ... --size 1K --ratio 4:3 -o public/art/empty.png`, then `cwebp -q 82` to `empty.webp`. Result: 1152x864, 33,026 bytes. Accepted.

## OG image — 2K, 16:9 source, 1200x630 aspect output

Prompt:

> FLAT HAND-CUT PAPER COLLAGE with fine hand-drawn ink-line detail on warm paper. Completely flat matte paper shapes, no shading, no gradients, no 3D, no glow, no photorealism. Limited palette only: warm paper E8E6E1 background, card FCFBF8, ink 1D1C1A, muted cyan 2E8F96 and signal orange FF5A1F as small accents. Quiet handmade workshop feeling, subtle fine paper grain. Absolutely NO text, NO letters, NO words, NO numbers, NO logos, NO purple, NO gradient blobs. Wide 16:9 open-graph illustration for a local browser toolbox. A calm workbench with one clear focal object on the RIGHT: a neat open folder-style toolbox in warm card FCFBF8 containing a few simple cut-paper tools, a ruler, scissors, a stamp and folded cards, with a cyan tab and one small orange dot. The LEFT half is empty warm paper E8E6E1 as generous space for a title overlay. Balanced, graphic, centred vertically, no cropping of the focal object.

Command: `image ... --size 2K --ratio 16:9 -o public/art/og.png`. Source: 2624x1472. Pillow centre crop to 2400x1260 (2x of 1200x630), then `WEBP quality=82 method=6` to `og.webp`. Result: 2400x1260, 97,582 bytes. Accepted. The ruler shows only tick marks and small decorative curls; no legible text.

## Favicon — original SVG, not AI-generated

`favicon.svg` is a hand-written 64x64 viewBox mark. It uses the paper frame `#E8E6E1`, card `#FCFBF8`, ink `#1D1C1A`, cyan handle `#2E8F96`, and one signal orange dot `#FF5A1F`. No text. It was rendered with `rsvg-convert` and inspected at 512x512 before acceptance. 693 bytes.

## Final file list

| File | Bytes | Pixels |
|---|---:|---|
| `hero.webp` | 96,982 | 2624x1472 |
| `cover-images.webp` | 14,378 | 1152x864 |
| `cover-pdf.webp` | 16,572 | 1152x864 |
| `cover-data.webp` | 10,314 | 1152x864 |
| `cover-developer.webp` | 14,648 | 1152x864 |
| `cover-text.webp` | 25,898 | 1152x864 |
| `cover-design.webp` | 21,632 | 1152x864 |
| `cover-files.webp` | 27,280 | 1152x864 |
| `cover-utilities.webp` | 17,396 | 1152x864 |
| `cover-business.webp` | 15,580 | 1152x864 |
| `cover-social.webp` | 21,292 | 1152x864 |
| `cover-security.webp` | 17,640 | 1152x864 |
| `cover-media.webp` | 16,664 | 1152x864 |
| `empty.webp` | 33,026 | 1152x864 |
| `og.webp` | 97,582 | 2400x1260 |
| `favicon.svg` | 693 | 64x64 viewBox |

Total art: 447,577 bytes (0.43 MB). All PNG drafts and temporary preview files were deleted. No files outside `public/art/` were changed by this task, except this report at `reports/art-report.md`.

## Lead addition: cover-career.webp

Generated with agnes-image-2.5-flash, 1K, 4:3, prompt requiring a plain compass, blank map and briefcase tag with no text. First variant contained compass letters and was rejected; regenerated with an explicit no-glyph rule. Converted with `cwebp -q 82`. 28,896 bytes, 1152x864.
