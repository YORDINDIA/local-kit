# Images and Design implementation report

Work item: task-5. Owner: images-design. Scope: `src/features/images/**`, `src/features/design/**`, `reports/images-design-report.md`.

## Summary

The research report lists 99 Images tools and 45 Design tools. The generated catalog map groups them into 41 implementation ids owned by this task. Each of the 41 modules exists. A further 22 thin alias modules cover the single-effect slugs directly, so either catalog mapping works. Four custom React surfaces are present. All shared code lives under `helpers/` and has no default export, so the generated manifest does not register helpers as tools.

Of the 144 tool records, 138 resolve to the 41 modules in this scope. Six records belong to other agents by lead ruling. They are marked in the coverage table.

Contract used:

- One pure TS module per implementation id at `src/features/<family>/<impl-id>.ts`.
- Default export is a `ToolImplementation`.
- No DOM access at module load in `.ts` files. `OffscreenCanvas`, `createImageBitmap`, `Image` and `navigator` appear only inside functions. Camera DOM access is confined to `webcam-photo.surface.tsx`.
- Optional `*.surface.tsx` files default-export a `FeatureSurface`.
- Cancellation uses `signal` checks inside decode loops, pixel passes, chunk loops and batch loops. Progress uses `ctx.onProgress` with 0-100 values and a label.

## Implementation ids created

41 canonical modules (all present in the generated manifest):

`background-generator`, `batch-images`, `browser-mockup`, `code-to-image`, `color-tools`, `contact-sheet`, `contrast-checker`, `css-shadow`, `favicon-generator`, `font-pairing`, `gif-maker`, `image-border`, `image-color-blindness`, `image-combine`, `image-compare`, `image-compress`, `image-convert`, `image-crop`, `image-dimensions`, `image-effects`, `image-metadata`, `image-palette`, `image-redact`, `image-resize`, `image-rotate`, `image-split`, `image-to-ascii`, `image-to-base64`, `image-viewer`, `image-watermark`, `meme-generator`, `photo-editor`, `pixelate-image`, `placeholder-image`, `px-to-rem`, `remove-background`, `remove-metadata`, `screenshot-studio`, `sprite-sheet-generator`, `svg-tools`, `webcam-photo`.

Thin effect alias modules: `blur-image`, `colorize-image`, `duotone-generator`, `edge-detection`, `emboss-image`, `film-grain`, `gamma-correction`, `grayscale-image`, `halftone-generator`, `hue-shift`, `image-filters`, `invert-image`, `pixel-art-maker`, `posterize-image`, `sepia-filter`, `sharpen-image`, `solarize-image`, `threshold-image`, `vignette-effect`. They call the same `helpers/effects.ts` engine and are kept so that a raw-slug mapping also works.

Custom surfaces: `photo-editor.surface.tsx`, `image-compress.surface.tsx`, `image-compare.surface.tsx`, `webcam-photo.surface.tsx`. The UI agent registered `SURFACE_LOADERS` in `src/ui/lib/bridge.ts`, so these surfaces load through `getSurface(spec.impl)`.

Shared helpers (no default export, skipped by the manifest generator):

- `src/features/images/helpers/canvas.ts`: decode, encode, capability probe, cancellation, progress, pixel pass, data URL.
- `src/features/images/helpers/effects.ts`: 26 pixel effects, region blur/fill/pixelate.
- `src/features/images/helpers/geometry.ts`: crop, resize, rotate, flip, frames, rounded corners, circle crop, combine, split, stitch, five mockup frames.
- `src/features/images/helpers/color.ts`, `palette.ts`: colour primitives and dominant-colour extraction.
- `src/features/images/helpers/gif.ts`, `gifenc.d.ts`: GIF encode via `gifenc`, frame decode via `gifuct-js`.
- `src/features/images/helpers/ico.ts`: PNG-in-ICO container, favicon and app icon drawing.
- `src/features/images/helpers/metadata.ts`: EXIF read with `exifr`; lossless JPEG APP and PNG chunk removal.
- `src/features/images/helpers/svg.ts`: worker-safe SVG scan and safe rasterisation.
- `src/features/images/helpers/background.ts`: colour key, white removal, signature extraction, green screen.
- `src/features/images/helpers/text-overlay.ts`: meme captions, text overlays, tiled watermark.
- `src/features/images/helpers/batch.ts`: progress-aware batch loop and ZIP via `fflate`.
- `src/features/images/helpers/tool-kit.ts`: single-image and multi-image implementation factories.
- `src/features/design/helpers/color.ts`: HEX/RGB/HSL/HSV/OKLCH, harmonies, scales, WCAG, colour-blindness matrices.
- `src/features/design/helpers/css.ts`: gradients, shadows, radius, type and spacing scales, clamp, glass/neo/brutal/button/blob/noise/pattern CSS, SVG optimise and inspect.
- `src/features/design/helpers/font.ts`: font file header, table, name and maxp parsing.
- `src/features/design/helpers/render.ts`: generated wallpaper, mesh, noise and pattern rendering; code token colouring.

## Full coverage table

| Tool | Canonical slug | Impl id | Preset / owner |
| --- | --- | --- | --- |
| Photo Editor | `photo-editor` | `photo-editor` |  |
| Screenshot Studio | `screenshot-studio` | `screenshot-studio` |  |
| Image Compressor | `image-compress` | `image-compress` |  |
| Image Converter | `image-convert` | `image-convert` |  |
| Image Resizer | `image-resize` | `image-resize` |  |
| Image Cropper | `image-crop` | `image-crop` |  |
| Image Rotator | `image-rotate` | `image-rotate` |  |
| Image Metadata | `image-metadata` | `image-metadata` |  |
| Remove Metadata | `remove-metadata` | `remove-metadata` |  |
| Image Optimizer | `image-optimizer` | `image-compress` | {"format":"webp","optimize":true} |
| Batch Resize | `batch-resize` | `image-resize` | {"batch":true} |
| Batch Converter | `batch-convert` | `image-convert` | {"batch":true} |
| Batch Compressor | `batch-compress` | `image-compress` | {"batch":true} |
| Blur & Redact | `image-redact` | `image-redact` |  |
| Pixelate | `image-pixelate` | `pixelate-image` | {"scope":"selection"} |
| Image Splitter | `image-split` | `image-split` |  |
| Image Combiner | `image-combine` | `image-combine` |  |
| Contact Sheet | `contact-sheet` | `contact-sheet` |  |
| Color Extractor | `color-extractor` | `image-palette` | {"mode":"colors"} |
| Palette from Image | `image-palette` | `image-palette` |  |
| Image Dimensions | `image-dimensions` | `image-dimensions` |  |
| Image Compare | `image-compare` | `image-compare` |  |
| Image Watermark | `image-watermark` | `image-watermark` |  |
| Image Filters | `image-filters` | `image-effects` | {"effect":"image-filters"} |
| Image Effects | `image-effects` | `image-effects` |  |
| Grayscale Image | `grayscale-image` | `image-effects` | {"effect":"grayscale-image"} |
| Sepia Filter | `sepia-filter` | `image-effects` | {"effect":"sepia-filter"} |
| Invert Colors | `invert-image` | `image-effects` | {"effect":"invert-image"} |
| Duotone Effect | `duotone-generator` | `image-effects` | {"effect":"duotone-generator"} |
| Posterize Image | `posterize-image` | `image-effects` | {"effect":"posterize-image"} |
| Black & White Threshold | `threshold-image` | `image-effects` | {"effect":"threshold-image"} |
| Emboss Effect | `emboss-image` | `image-effects` | {"effect":"emboss-image"} |
| Edge Detection | `edge-detection` | `image-effects` | {"effect":"edge-detection"} |
| Photo to Pencil Sketch | `photo-to-sketch` | `image-effects` | {"effect":"photo-to-sketch"} |
| Halftone Generator | `halftone-generator` | `image-effects` | {"effect":"halftone-generator"} |
| Pixelate Image | `pixel-art-maker` | `pixelate-image` | {"scope":"full"} |
| Colorize Image | `colorize-image` | `image-effects` | {"effect":"colorize-image"} |
| Vignette | `vignette-effect` | `image-effects` | {"effect":"vignette-effect"} |
| Film Grain | `film-grain` | `image-effects` | {"effect":"film-grain"} |
| Blur Image | `blur-image` | `image-effects` | {"effect":"blur-image"} |
| Sharpen Image | `sharpen-image` | `image-effects` | {"effect":"sharpen-image"} |
| Gamma Correction | `gamma-correction` | `image-effects` | {"effect":"gamma-correction"} |
| Hue Shift | `hue-shift` | `image-effects` | {"effect":"hue-shift"} |
| Solarize | `solarize-image` | `image-effects` | {"effect":"solarize-image"} |
| Color Blindness Check (Image) | `image-color-blindness` | `image-color-blindness` |  |
| Image Viewer | `image-viewer` | `image-viewer` |  |
| Rotate, Flip & Crop (Batch) | `image-transform` | `image-rotate` | {"mode":"transform","batch":true} |
| Image Flipper | `image-flip` | `image-rotate` | {"mode":"flip","batch":false} |
| Batch Rotate | `batch-rotate` | `image-rotate` | {"mode":"batch-rotate","batch":true} |
| Batch Crop to Ratio | `batch-crop` | `image-crop` | {"batch":true} |
| Add Border & Frame | `image-border` | `image-border` |  |
| Rounded Corners | `rounded-corners` | `image-border` | {"shape":"rounded"} |
| Circle Crop | `circle-crop` | `image-border` | {"shape":"circle"} |
| Stitch Screenshots (Vertical) | `screenshot-stitch-vertical` | `image-combine` | {"axis":"vertical"} |
| Stitch Images (Side by Side) | `screenshot-stitch-horizontal` | `image-combine` | {"axis":"horizontal"} |
| Browser Mockup | `browser-mockup` | `browser-mockup` |  |
| macOS Window Frame | `macos-window-frame` | `browser-mockup` | {"frame":"macos-window-frame"} |
| Windows Window Frame | `windows-window-frame` | `browser-mockup` | {"frame":"windows-window-frame"} |
| Phone Mockup | `phone-mockup` | `browser-mockup` | {"frame":"phone-mockup"} |
| Laptop Mockup | `laptop-mockup` | `browser-mockup` | {"frame":"laptop-mockup"} |
| JPG to PNG | `jpg-to-png` | `image-convert` | {"from":"jpg","to":"png"} |
| PNG to JPG | `png-to-jpg` | `image-convert` | {"from":"png","to":"jpg"} |
| JPG to WebP | `jpg-to-webp` | `image-convert` | {"from":"jpg","to":"webp"} |
| PNG to WebP | `png-to-webp` | `image-convert` | {"from":"png","to":"webp"} |
| WebP to JPG | `webp-to-jpg` | `image-convert` | {"from":"webp","to":"jpg"} |
| WebP to PNG | `webp-to-png` | `image-convert` | {"from":"webp","to":"png"} |
| AVIF to JPG | `avif-to-jpg` | `image-convert` | {"from":"avif","to":"jpg"} |
| AVIF to PNG | `avif-to-png` | `image-convert` | {"from":"avif","to":"png"} |
| BMP to PNG | `bmp-to-png` | `image-convert` | {"from":"bmp","to":"png"} |
| GIF to PNG | `gif-to-png` | `image-convert` | {"from":"gif","to":"png"} |
| GIF Maker | `gif-maker` | `gif-maker` |  |
| Favicon Generator | `favicon-generator` | `favicon-generator` |  |
| Letter / Emoji Favicon | `text-favicon` | `favicon-generator` | {"source":"text"} |
| Image to ICO | `image-to-ico` | `favicon-generator` | {"source":"file"} |
| App Icon Generator | `app-icon-generator` | `favicon-generator` | {"source":"app"} |
| Remove Solid Background | `remove-background` | `remove-background` |  |
| Remove White Background | `remove-white-background` | `remove-background` | {"mode":"white"} |
| Signature Extractor | `signature-extractor` | `remove-background` | {"mode":"signature"} |
| Green Screen Remover | `green-screen-remover` | `remove-background` | {"mode":"green"} |
| Meme Generator | `meme-generator` | `meme-generator` |  |
| Add Caption to Image | `add-caption` | `meme-generator` | {"mode":"caption"} |
| Add Text to Image | `add-text-to-image` | `image-watermark` | {"mode":"text"} |
| Image to ASCII Art | `image-to-ascii` | `image-to-ascii` |  |
| Sprite Sheet Generator | `sprite-sheet-generator` | `sprite-sheet-generator` |  |
| Placeholder Image Generator | `placeholder-image` | `placeholder-image` |  |
| Image to Base64 | `image-to-base64` | `image-to-base64` |  |
| Batch Image Processor | `batch-images` | `batch-images` |  |
| Images to PDF | `images-to-pdf` | — | pdf-files-security (not created here) |
| PDF to Images | `pdf-to-images` | — | pdf-files-security (not created here) |
| Extract PDF Images | `pdf-images` | — | pdf-files-security (not created here) |
| SVG to PNG | `svg-to-png` | `svg-tools` | {"mode":"rasterize"} |
| Color Blindness Simulator | `color-blindness-simulator` | `image-color-blindness` | {"mode":"palette"} |
| Background Generator | `background-generator` | `background-generator` |  |
| Mesh Gradient Generator | `mesh-gradient-generator` | `background-generator` | {"mode":"mesh-gradient-generator"} |
| Pattern Generator | `pattern-generator` | `background-generator` | {"mode":"pattern-generator"} |
| Noise Texture Generator | `noise-texture-generator` | `background-generator` | {"mode":"noise-texture-generator"} |
| CSS Pattern Generator | `css-pattern-generator` | `background-generator` | {"mode":"css-pattern-generator"} |
| GIF Frame Extractor | `gif-frames` | `gif-maker` | {"source":"frames"} |
| Webcam Photo | `webcam-photo` | `webcam-photo` |  |
| Color Picker | `color-tools` | `color-tools` |  |
| Palette Generator | `palette-generator` | `color-tools` | {"mode":"palette"} |
| Gradient Generator | `gradient-generator` | `background-generator` | {"mode":"gradient-generator"} |
| Shadow Generator | `css-shadow` | `css-shadow` |  |
| Border Radius | `border-radius` | `css-shadow` | {"mode":"border-radius"} |
| Contrast Checker | `contrast-checker` | `contrast-checker` |  |
| Type Scale | `type-scale` | `css-shadow` | {"mode":"type-scale"} |
| Font Pairing | `font-pairing` | `font-pairing` |  |
| Font Preview | `font-inspector` | `font-pairing` | {"mode":"preview"} |
| SVG Viewer | `svg-tools` | `svg-tools` |  |
| SVG Optimizer | `svg-optimizer` | `svg-tools` | {"mode":"optimize"} |
| SVG to PNG | `svg-to-png` | `svg-tools` | {"mode":"rasterize"} |
| SVG Inspector | `svg-inspector` | `svg-tools` | {"mode":"inspect"} |
| Spacing Calculator | `spacing-calculator` | `css-shadow` | {"mode":"spacing-calculator"} |
| Text Shadow Generator | `text-shadow-generator` | `css-shadow` | {"mode":"text-shadow-generator"} |
| Glassmorphism Generator | `glassmorphism-generator` | `css-shadow` | {"mode":"glassmorphism-generator"} |
| Neumorphism Generator | `neumorphism-generator` | `css-shadow` | {"mode":"neumorphism-generator"} |
| Neo-Brutalism Generator | `neo-brutalism-generator` | `css-shadow` | {"mode":"neo-brutalism-generator"} |
| CSS Button Generator | `css-button-generator` | `css-shadow` | {"mode":"css-button-generator"} |
| CSS Blob Generator | `css-blob-generator` | `css-shadow` | {"mode":"css-blob-generator"} |
| CSS Noise Generator | `css-noise-generator` | `background-generator` | {"mode":"css-noise-generator"} |
| CSS clamp() Generator | `clamp-generator` | `px-to-rem` | {"mode":"clamp-generator"} |
| Responsive Font Calculator | `responsive-font-calculator` | `css-shadow` | {"mode":"responsive-font-calculator"} |
| Color Blindness Simulator | `color-blindness-simulator` | `image-color-blindness` | {"mode":"palette"} |
| Background Generator | `background-generator` | `background-generator` |  |
| Mesh Gradient Generator | `mesh-gradient-generator` | `background-generator` | {"mode":"mesh-gradient-generator"} |
| Pattern Generator | `pattern-generator` | `background-generator` | {"mode":"pattern-generator"} |
| Noise Texture Generator | `noise-texture-generator` | `background-generator` | {"mode":"noise-texture-generator"} |
| CSS Pattern Generator | `css-pattern-generator` | `background-generator` | {"mode":"css-pattern-generator"} |
| px ⇄ rem / em Converter | `px-to-rem` | `px-to-rem` |  |
| Viewport Unit Calculator | `viewport-calculator` | `px-to-rem` | {"mode":"viewport-calculator"} |
| 8px Grid Calculator | `grid-calculator` | `px-to-rem` | {"mode":"grid-calculator"} |
| Golden Ratio Calculator | `golden-ratio` | `px-to-rem` | {"mode":"golden-ratio"} |
| Color Extractor | `color-extractor` | `image-palette` | {"mode":"colors"} |
| Palette from Image | `image-palette` | `image-palette` |  |
| Favicon Generator | `favicon-generator` | `favicon-generator` |  |
| Letter / Emoji Favicon | `text-favicon` | `favicon-generator` | {"source":"text"} |
| Sprite Sheet Generator | `sprite-sheet-generator` | `sprite-sheet-generator` |  |
| Placeholder Image Generator | `placeholder-image` | `placeholder-image` |  |
| CSS Formatter | `css-formatter` | — | text-data-dev (not created here) |
| CSS Playground | `css-playground` | — | text-data-dev (not created here) |
| Code to Image | `code-to-image` | `code-to-image` |  |
| Lorem Ipsum | `lorem-ipsum` | — | text-data-dev (not created here) |
| Aspect Ratio Calculator | `aspect-ratio` | `px-to-rem` | {"mode":"aspect-ratio"} |
| DPI & Print Size | `dpi-calculator` | `px-to-rem` | {"mode":"dpi-calculator"} |

## Browser capability gates and fallbacks

| Capability | Gate | Fallback or error | Used by |
| --- | --- | --- | --- |
| `OffscreenCanvas` | `makeCanvas()` prefers it | DOM `document.createElement('canvas')` on the main thread; clear error when neither exists | all canvas tools |
| `createImageBitmap` | `decodeImage()` | `<img>` + object URL on the main thread; clear error in a worker without `<img>` | all decoders |
| Canvas `convertToBlob` / `toBlob` | `canvasToBlob()` | Honest `This browser cannot encode X` error | all encoders |
| WebP export | `getCapabilities().encode.webp` probe | `image-compress` falls back to JPEG with a visible notice when `allowFallback` is not false; other tools throw | compress, convert, batch-images, placeholder |
| AVIF export | same probe | Same fallback or explicit error | convert, compress, placeholder |
| GIF export | no canvas dependency; `gifenc` | Error if zero frames or more than 600 frames | gif-maker |
| GIF decode | `parseGIF` + `decompressFrames` | `Cannot read ... as a GIF. The file is corrupt or not a GIF.` | gif-maker frames mode |
| SVG decode | `createImageBitmap(svgBlob, resize)`, then `<img>` | Error when neither path can decode SVG in a worker | svg-tools rasterise |
| SVG safety | `sanitizeSvg()` before preview or rasterise | Removes DOCTYPE, script/foreignObject/style/animate elements, event attributes, `javascript:` and remote URLs; reports removed items | svg-tools |
| EXIF | `exifr.parse()` | `image-metadata` prints a clear no-EXIF message and still reports dimensions | image-metadata |
| Metadata strip | JPEG/PNG chunk parser | JPEG/PNG strip without re-encoding; other formats get an explicit error that tells the user to convert first | remove-metadata |
| Camera | surface calls `getUserMedia` | Surface shows permission/context error and offers upload | webcam-photo |
| Worker safety | no module-level DOM | DOM calls only inside functions; camera UI only in `.surface.tsx` | all modules |

All decoders wrap failures with the file name and the reason: corrupt file, empty file, unsupported format, or zero dimensions. No tool returns placeholder or echo output.

## Tests

Tests are kept inside this write scope under `helpers/*.test.ts` and `src/features/design/impls.test.ts`.

| Suite | Cases | Result |
| --- | --- | --- |
| `src/features/images/helpers/pipeline.test.ts` | clamp, format and number parsing, ratio, invert, threshold, posterize, colour-blind matrix, unknown effect | passed |
| `src/features/images/helpers/safety.test.ts` | SVG script/event/remote/DOCTYPE removal, invalid root, dimensions, JPEG APP1 strip, PNG text chunk strip | passed |
| `src/features/design/helpers/color.test.ts` | hex/HSL/HSV/OKLCH round-trip, WCAG reference ratios, harmonies, colour-blind simulation | passed |
| `src/features/design/helpers/css.test.ts` | clamp formula and bound errors, shadows, patterns, blob, noise, SVG minify | passed |
| `src/features/design/impls.test.ts` | colour tools, palette mode, WCAG, all 9 `px-to-rem` presets, all 11 `css-shadow` presets, fonts, cancellation, honest no-canvas errors | passed |

Command: `npx vitest run src/features/images/helpers/pipeline.test.ts src/features/images/helpers/safety.test.ts src/features/design/helpers/color.test.ts src/features/design/helpers/css.test.ts src/features/design/impls.test.ts`

Result: 5 files, 27 tests passed.

`npx tsc --noEmit -p tsconfig.app.json` reports no errors in `src/features/images` or `src/features/design`. Other agents' files had unrelated path errors during the run; they were reported to those agents and were outside this write scope.

`CORE_MANIFEST_OUT=/tmp/dsh-manifest-check node scripts/generate-impl-manifest.mjs` reports 447 impl loaders, 4 main-thread impls and 14 surface loaders, exit 0. All 41 impl ids and all 4 surfaces in this report appear in the generated manifest.

The tests found and fixed two real defects:

1. `sanitizeSvg()` used global regular expressions with `RegExp.test()`, which advanced `lastIndex` and skipped the first external URL. It also stripped `<script>` tags but left their text body. The fix uses `String.match()` and paired-tag removal.
2. `stripJpegMetadata()` dropped the EOI marker when the last metadata segment was removed. The fix copies the remaining tail bytes.

## Gaps and handoffs

- Six tool records are owned elsewhere by lead ruling: `images-to-pdf`, `pdf-to-images`, `pdf-images` (pdf-files-security); `css-formatter`, `css-playground`, `lorem-ipsum` (text-data-dev). Their spec `impl` fields must point to those owners.
- Integration note from the catalog agent: lead will repoint `gif-frames`, `aspect-ratio` and `dpi-calculator` to the media agent. My `gif-maker` handles `source: "frames"` and my `px-to-rem` handles the `aspect-ratio` and `dpi-calculator` presets, but those three records will use the media modules in the shipped registry until lead applies the repoint. The extra media/utilities files do not create duplicate impl ids.
- `px-to-rem` was briefly duplicated by a utilities module. The media agent deleted it after notice. Manifest generation now succeeds.
- Font preview cannot render a user font inside a canvas without registering it with `FontFace`; the surface shows a fallback family. The inspector still reports real tables, family, style and glyph count.
- GIF encoding uses a quantiser without dithering. Photographic sequences get flatter colour than vector frames. This is a library limitation, not fake output.
- Green-screen and solid-background removal are colour-key algorithms. They do not use a machine-learning matting model; complex hair and transparent subjects need manual region work.
- `webcam-photo` needs a secure context. The surface reports the browser error instead of returning a fake frame.
- EXIF GPS display uses the raw `exifr` values; it does not convert coordinates to a map location.
- The `photo-editor` surface exposes crop, rotation, resize, filter, text and frame controls. It does not expose every region-level redact control; the dedicated redact tool does.
