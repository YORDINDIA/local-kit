# Media, Utilities, Business and Social implementation report

Scope: `src/features/media/**`, `src/features/utilities/**`, `src/features/business/**`, `src/features/social/**`, and this report. Task `task-7`.

## Summary

- Research rows covered: **196** (Media 41, Utilities 90, Business 32, Social 33).
- Local `.ts` modules in the four families: **157** (156 tool implementations plus one ambient type declaration for `gifenc`).
- Rows served by a local module: **170**; alias rows routed to a canonical impl: **17**; cross-family canonical routes: **9**; unresolved gaps: **0**.
- All 18 canonical impl ids owned by this task are dispatchers: they read the preset key (`mode`, `op`, `kind`, `platform`, `source`, `format`) supplied by the registry and call the matching real implementation. No echo stubs remain in these families.
- `npm run typecheck` reports no errors from these four families. The 17 focused unit tests pass. See Tests and Gaps for details.

## Coverage tables

### Media (41)

| Tool | Impl id | Status | Implementation / route |
| --- | --- | --- | --- |
| Audio Inspector | `audio-inspector` | Local; canonical dispatcher for 2 aliases via `op` | `src/features/media/audio-inspector.ts` |
| Waveform Viewer | `audio-waveform` | Local | `src/features/media/audio-waveform.ts` |
| Audio Trimmer | `audio-trimmer` | Local; canonical dispatcher for 11 aliases via `op` | `src/features/media/audio-trimmer.ts` |
| Video Metadata | `video-inspector` | Local; canonical dispatcher for 11 aliases via `op` | `src/features/media/video-inspector.ts` |
| Video Frame Extractor | `video-frames` | Local | `src/features/media/video-frames.ts` |
| Video Thumbnails | `video-thumbnails` | Local | `src/features/media/video-thumbnails.ts` |
| Video to GIF | `video-to-gif` | Local | `src/features/media/video-to-gif.ts` |
| GIF Frame Extractor | `gif-frames` | Local | `src/features/media/gif-frames.ts` |
| Audio Spectrogram | `audio-spectrogram` | Local | `src/features/media/audio-spectrogram.ts` |
| Extract Audio from Video | `extract-audio` | Local | `src/features/media/extract-audio.ts` |
| Change Audio Volume | `audio-volume` | Local | `src/features/media/audio-volume.ts` |
| Audio Fade In / Out | `audio-fade` | Local | `src/features/media/audio-fade.ts` |
| Trim Video | `video-trim` | Local | `src/features/media/video-trim.ts` |
| Crop Video | `video-crop` | Local | `src/features/media/video-crop.ts` |
| Compress Video | `video-compress` | Local | `src/features/media/video-compress.ts` |
| Resize Video | `video-resize` | Local | `src/features/media/video-resize.ts` |
| Remove Audio from Video | `mute-video` | Local | `src/features/media/mute-video.ts` |
| Images to GIF | `gif-maker-media` | Local; canonical dispatcher for 1 aliases via `source` | `src/features/media/gif-maker-media.ts` |
| Screen Recorder | `screen-recorder` | Local; canonical dispatcher for 2 aliases via `mode` | `src/features/media/screen-recorder.ts` |
| Webcam Recorder | `webcam-recorder` | Local | `src/features/media/webcam-recorder.ts` |
| Voice Recorder | `voice-recorder` | Local | `src/features/media/voice-recorder.ts` |
| Webcam Photo | `webcam-photo` | Routed | canonical impl owned by images-design |
| Change Audio Speed | `audio-speed` | Local | `src/features/media/audio-speed.ts` |
| Change Tempo (Keep Pitch) | `audio-tempo` | Local | `src/features/media/audio-tempo.ts` |
| Pitch Shifter | `audio-pitch` | Local | `src/features/media/audio-pitch.ts` |
| Reverse Audio | `reverse-audio` | Local | `src/features/media/reverse-audio.ts` |
| Normalize Audio | `normalize-audio` | Local | `src/features/media/normalize-audio.ts` |
| Remove Silence | `remove-silence` | Local | `src/features/media/remove-silence.ts` |
| Stereo ↔ Mono | `stereo-to-mono` | Local | `src/features/media/stereo-to-mono.ts` |
| Audio to WAV Converter | `audio-converter` | Local | `src/features/media/audio-converter.ts` |
| Audio Joiner | `audio-joiner` | Local | `src/features/media/audio-joiner.ts` |
| Tone Generator | `tone-generator` | Local; canonical dispatcher for 5 aliases via `mode` | `src/features/media/tone-generator.ts` |
| White / Pink / Brown Noise | `noise-generator` | Local | `src/features/media/noise-generator.ts` |
| Frequency Sweep | `frequency-sweep` | Local | `src/features/media/frequency-sweep.ts` |
| Binaural Beats | `binaural-beats` | Local | `src/features/media/binaural-beats.ts` |
| DTMF Tone Generator | `dtmf-generator` | Local | `src/features/media/dtmf-generator.ts` |
| Metronome | `metronome` | Local | `src/features/media/metronome.ts` |
| Rotate / Flip Video | `video-rotate` | Local | `src/features/media/video-rotate.ts` |
| Change Video Speed | `video-speed` | Local | `src/features/media/video-speed.ts` |
| Video Converter (WebM / MP4) | `video-converter` | Local | `src/features/media/video-converter.ts` |
| GIF Maker | `gif-maker` | Routed | canonical impl owned by images-design |

### Utilities (90)

| Tool | Impl id | Status | Implementation / route |
| --- | --- | --- | --- |
| Unix Timestamp | `unix-timestamp` | Alias | impl `timestamp-converter` (owner: text-data-dev) |
| Aspect Ratio Calculator | `aspect-ratio` | Local | `src/features/utilities/aspect-ratio.ts` |
| Unit Converter | `unit-converter` | Local; canonical dispatcher for 7 aliases via `kind` | `src/features/utilities/unit-converter.ts` |
| Length Converter | `length-converter` | Local | `src/features/utilities/length-converter.ts` |
| Weight Converter | `weight-converter` | Local | `src/features/utilities/weight-converter.ts` |
| Temperature Converter | `temperature-converter` | Local | `src/features/utilities/temperature-converter.ts` |
| Speed Converter | `speed-converter` | Local | `src/features/utilities/speed-converter.ts` |
| Area Converter | `area-converter` | Local | `src/features/utilities/area-converter.ts` |
| Volume Converter | `volume-converter` | Local | `src/features/utilities/volume-converter.ts` |
| Bytes Converter | `bytes-converter` | Local | `src/features/utilities/bytes-converter.ts` |
| Percentage Calculator | `percentage-calculator` | Local | `src/features/utilities/percentage-calculator.ts` |
| Percentage Change | `percentage-change` | Local | `src/features/utilities/percentage-change.ts` |
| Ratio Calculator | `ratio-calculator` | Local | `src/features/utilities/ratio-calculator.ts` |
| Compound Interest | `compound-interest` | Local; canonical dispatcher for 33 aliases via `mode` | `src/features/utilities/compound-interest.ts` |
| CAGR Calculator | `cagr-calculator` | Local | `src/features/utilities/cagr-calculator.ts` |
| Loan Calculator | `loan-calculator` | Local | `src/features/utilities/loan-calculator.ts` |
| EMI Calculator | `emi-calculator` | Local | `src/features/utilities/emi-calculator.ts` |
| Discount Calculator | `discount-calculator` | Local | `src/features/utilities/discount-calculator.ts` |
| Tip Calculator | `tip-calculator` | Local | `src/features/utilities/tip-calculator.ts` |
| Time Calculator | `time-calculator` | Local; canonical dispatcher for 9 aliases via `mode` | `src/features/utilities/time-calculator.ts` |
| Date Difference | `date-difference` | Local | `src/features/utilities/date-difference.ts` |
| Time Zone Converter | `timezone-converter` | Routed | canonical impl owned by text-data-dev |
| DPI & Print Size | `dpi-calculator` | Local | `src/features/utilities/dpi-calculator.ts` |
| Resolution Calculator | `resolution-calculator` | Local | `src/features/utilities/resolution-calculator.ts` |
| Scientific Calculator | `scientific-calculator` | Local; canonical dispatcher for 11 aliases via `mode` | `src/features/utilities/scientific-calculator.ts` |
| Simple Interest | `simple-interest` | Local | `src/features/utilities/simple-interest.ts` |
| SIP Calculator | `sip-calculator` | Local | `src/features/utilities/sip-calculator.ts` |
| Inflation Calculator | `inflation-calculator` | Local | `src/features/utilities/inflation-calculator.ts` |
| Savings Goal Calculator | `savings-goal` | Local | `src/features/utilities/savings-goal.ts` |
| Rule of 72 | `rule-of-72` | Local | `src/features/utilities/rule-of-72.ts` |
| Unit Price Comparison | `unit-price` | Local | `src/features/utilities/unit-price.ts` |
| VAT / GST / Sales Tax | `vat-calculator` | Local | `src/features/utilities/vat-calculator.ts` |
| Average Calculator | `average-calculator` | Local | `src/features/utilities/average-calculator.ts` |
| Weighted Average | `weighted-average` | Local | `src/features/utilities/weighted-average.ts` |
| Prime Number Checker | `prime-checker` | Local | `src/features/utilities/prime-checker.ts` |
| GCD & LCM Calculator | `gcd-lcm` | Local | `src/features/utilities/gcd-lcm.ts` |
| Factorial Calculator | `factorial-calculator` | Local | `src/features/utilities/factorial-calculator.ts` |
| Exponent & Root Calculator | `exponent-calculator` | Local | `src/features/utilities/exponent-calculator.ts` |
| Logarithm Calculator | `logarithm-calculator` | Local | `src/features/utilities/logarithm-calculator.ts` |
| Modulo Calculator | `modulo-calculator` | Local | `src/features/utilities/modulo-calculator.ts` |
| Quadratic Equation Solver | `quadratic-solver` | Local | `src/features/utilities/quadratic-solver.ts` |
| Fraction Calculator | `fraction-calculator` | Local | `src/features/utilities/fraction-calculator.ts` |
| Split Bill Calculator | `split-bill` | Local | `src/features/utilities/split-bill.ts` |
| Proportion Calculator | `proportion-calculator` | Local | `src/features/utilities/proportion-calculator.ts` |
| Mortgage Calculator | `mortgage-calculator` | Local | `src/features/utilities/mortgage-calculator.ts` |
| World Clock | `world-clock` | Local | `src/features/utilities/world-clock.ts` |
| QR Code Generator | `qr-generator` | Local; canonical dispatcher for 3 aliases via `kind` | `src/features/utilities/qr-generator.ts` |
| Wi-Fi QR Code | `wifi-qr` | Local | `src/features/utilities/wifi-qr.ts` |
| Contact QR Code (vCard) | `vcard-qr` | Local | `src/features/utilities/vcard-qr.ts` |
| QR Code Scanner | `qr-scanner` | Local | `src/features/utilities/qr-scanner.ts` |
| Barcode Generator | `barcode-generator` | Local; canonical dispatcher for 2 aliases via `format` | `src/features/utilities/barcode-generator.ts` |
| EAN-13 Barcode | `ean-barcode` | Local | `src/features/utilities/ean-barcode.ts` |
| UPC-A Barcode | `upc-barcode` | Local | `src/features/utilities/upc-barcode.ts` |
| Week Number | `week-number` | Local | `src/features/utilities/week-number.ts` |
| ISO 8601 Formatter | `iso-8601-formatter` | Local | `src/features/utilities/iso-8601-formatter.ts` |
| Relative Time | `relative-time` | Local | `src/features/utilities/relative-time.ts` |
| Countdown | `countdown-timer` | Local | `src/features/utilities/countdown-timer.ts` |
| Duration Calculator | `duration-calculator` | Local | `src/features/utilities/duration-calculator.ts` |
| Working Days Calculator | `working-days` | Local | `src/features/utilities/working-days.ts` |
| Add / Subtract Days | `add-days` | Local | `src/features/utilities/add-days.ts` |
| Random Number Generator | `random-number` | Local; canonical dispatcher for 4 aliases via `mode` | `src/features/utilities/random-number.ts` |
| Random Color Generator | `random-color` | Local | `src/features/utilities/random-color.ts` |
| Random Name Generator | `random-name` | Local | `src/features/utilities/random-name.ts` |
| Random Picker | `random-picker` | Local | `src/features/utilities/random-picker.ts` |
| Dice Roller & Coin Flip | `dice-roller` | Local | `src/features/utilities/dice-roller.ts` |
| Number Base Converter | `number-base-converter` | Local | `src/features/utilities/number-base-converter.ts` |
| Roman Numeral Converter | `roman-numerals` | Local | `src/features/utilities/roman-numerals.ts` |
| Number to Words | `number-to-words` | Local | `src/features/utilities/number-to-words.ts` |
| Amount in Words (Cheque Writer) | `amount-in-words` | Local | `src/features/utilities/amount-in-words.ts` |
| Stopwatch | `stopwatch` | Local; canonical dispatcher for 2 aliases via `mode` | `src/features/utilities/stopwatch.ts` |
| Countdown Timer | `timer` | Local | `src/features/utilities/timer.ts` |
| Pomodoro Timer | `pomodoro-timer` | Local | `src/features/utilities/pomodoro-timer.ts` |
| BMI Calculator | `bmi-calculator` | Local; canonical dispatcher for 3 aliases via `mode` | `src/features/utilities/bmi-calculator.ts` |
| Calorie Calculator (TDEE) | `calorie-calculator` | Local | `src/features/utilities/calorie-calculator.ts` |
| Age Calculator | `age-calculator` | Local | `src/features/utilities/age-calculator.ts` |
| Fuel Cost Calculator | `fuel-cost-calculator` | Local | `src/features/utilities/fuel-cost-calculator.ts` |
| Electricity Cost Calculator | `electricity-cost-calculator` | Local | `src/features/utilities/electricity-cost-calculator.ts` |
| Running Pace Calculator | `pace-calculator` | Local | `src/features/utilities/pace-calculator.ts` |
| Statistics Calculator | `statistics-calculator` | Routed | canonical impl owned by text-data-dev |
| Timestamp Converter | `timestamp-converter` | Routed | canonical impl owned by text-data-dev |
| px ⇄ rem / em Converter | `px-to-rem` | Routed | canonical impl owned by images-design |
| Viewport Unit Calculator | `viewport-calculator` | Local | `src/features/utilities/viewport-calculator.ts` |
| 8px Grid Calculator | `grid-calculator` | Local | `src/features/utilities/grid-calculator.ts` |
| Golden Ratio Calculator | `golden-ratio` | Local | `src/features/utilities/golden-ratio.ts` |
| Tone Generator | `tone-generator` | Local; canonical dispatcher for 5 aliases via `mode` | `src/features/media/tone-generator.ts` |
| White / Pink / Brown Noise | `noise-generator` | Local | `src/features/media/noise-generator.ts` |
| Metronome | `metronome` | Local | `src/features/media/metronome.ts` |
| Hourly ↔ Annual Salary | `salary-calculator` | Local | `src/features/utilities/salary-calculator.ts` |
| ROI Calculator | `roi-calculator` | Local | `src/features/utilities/roi-calculator.ts` |
| Freelance Rate Calculator | `freelance-rate-calculator` | Local | `src/features/utilities/freelance-rate-calculator.ts` |

### Business (32)

| Tool | Impl id | Status | Implementation / route |
| --- | --- | --- | --- |
| Invoice Generator | `invoice-generator` | Local; canonical dispatcher for 9 aliases via `kind` | `src/features/business/invoice-generator.ts` |
| Receipt Generator | `receipt-generator` | Local | `src/features/business/receipt-generator.ts` |
| Quote / Estimate Generator | `quote-generator` | Local | `src/features/business/quote-generator.ts` |
| Simple Bill Generator | `bill-generator` | Local | `src/features/business/bill-generator.ts` |
| Expense Report | `expense-report` | Local | `src/features/business/expense-report.ts` |
| Packing Slip | `packing-slip` | Local | `src/features/business/packing-slip.ts` |
| Profit Margin Calculator | `profit-margin` | Local | `src/features/business/profit-margin.ts` |
| Markup Calculator | `markup-calculator` | Local | `src/features/business/markup-calculator.ts` |
| Break-even Calculator | `break-even-calculator` | Local | `src/features/business/break-even-calculator.ts` |
| Revenue Calculator | `revenue-calculator` | Local | `src/features/business/revenue-calculator.ts` |
| Commission Calculator | `commission-calculator` | Local | `src/features/business/commission-calculator.ts` |
| Hourly ↔ Annual Salary | `salary-calculator` | Local | `src/features/utilities/salary-calculator.ts` |
| ROI Calculator | `roi-calculator` | Local | `src/features/utilities/roi-calculator.ts` |
| ROAS Calculator | `roas-calculator` | Local | `src/features/business/roas-calculator.ts` |
| Conversion Rate Calculator | `conversion-rate` | Local | `src/features/business/conversion-rate.ts` |
| CTR Calculator | `ctr-calculator` | Local | `src/features/business/ctr-calculator.ts` |
| CPM Calculator | `cpm-calculator` | Local | `src/features/business/cpm-calculator.ts` |
| CPC Calculator | `cpc-calculator` | Local | `src/features/business/cpc-calculator.ts` |
| Timesheet to Invoice | `invoice-hours` | Local | `src/features/business/invoice-hours.ts` |
| Purchase Order Generator | `purchase-order` | Local | `src/features/business/purchase-order.ts` |
| Proforma Invoice | `proforma-invoice` | Local | `src/features/business/proforma-invoice.ts` |
| Credit Note | `credit-note` | Local | `src/features/business/credit-note.ts` |
| Freelance Rate Calculator | `freelance-rate-calculator` | Local | `src/features/utilities/freelance-rate-calculator.ts` |
| Signature Extractor | `signature-extractor` | Alias | impl `remove-background` (owner: images-design) |
| UTM Link Builder | `utm-builder` | Alias | impl `url-parser` (owner: text-data-dev) |
| Simple Interest | `simple-interest` | Local | `src/features/utilities/simple-interest.ts` |
| VAT / GST / Sales Tax | `vat-calculator` | Local | `src/features/utilities/vat-calculator.ts` |
| Mortgage Calculator | `mortgage-calculator` | Local | `src/features/utilities/mortgage-calculator.ts` |
| QR Code Generator | `qr-generator` | Local; canonical dispatcher for 3 aliases via `kind` | `src/features/utilities/qr-generator.ts` |
| Contact QR Code (vCard) | `vcard-qr` | Local | `src/features/utilities/vcard-qr.ts` |
| Barcode Generator | `barcode-generator` | Local; canonical dispatcher for 2 aliases via `format` | `src/features/utilities/barcode-generator.ts` |
| Amount in Words (Cheque Writer) | `amount-in-words` | Local | `src/features/utilities/amount-in-words.ts` |

### Social (33)

| Tool | Impl id | Status | Implementation / route |
| --- | --- | --- | --- |
| Social Image Maker | `social-image-maker` | Local; canonical dispatcher for 10 aliases via `platform` | `src/features/social/social-image-maker.ts` |
| Social Image Resizer | `social-image-resizer` | Local | `src/features/social/social-image-resizer.ts` |
| Instagram Post (1080×1080) | `instagram-post-image` | Local | `src/features/social/instagram-post-image.ts` |
| Instagram Story (1080×1920) | `instagram-story-image` | Local | `src/features/social/instagram-story-image.ts` |
| X / Twitter Post Image (1600×900) | `x-post-image` | Local | `src/features/social/x-post-image.ts` |
| X / Twitter Header (1500×500) | `x-header-image` | Local | `src/features/social/x-header-image.ts` |
| LinkedIn Post (1200×627) | `linkedin-post-image` | Local | `src/features/social/linkedin-post-image.ts` |
| LinkedIn Banner (1584×396) | `linkedin-banner-image` | Local | `src/features/social/linkedin-banner-image.ts` |
| YouTube Thumbnail (1280×720) | `youtube-thumbnail-image` | Local | `src/features/social/youtube-thumbnail-image.ts` |
| YouTube Banner (2560×1440) | `youtube-banner-image` | Local | `src/features/social/youtube-banner-image.ts` |
| Open Graph Image (1200×630) | `og-image-maker` | Alias | impl `code-to-image` (owner: images-design) |
| Profile Picture Maker | `profile-picture-maker` | Local | `src/features/social/profile-picture-maker.ts` |
| Social Character Counter | `social-character-counter` | Alias | impl `text-analyzer` (owner: text-data-dev) |
| Caption Formatter | `caption-formatter` | Local; canonical dispatcher for 4 aliases via `mode` | `src/features/social/caption-formatter.ts` |
| Line Break Formatter | `line-break-formatter` | Local | `src/features/social/line-break-formatter.ts` |
| Hashtag Formatter | `hashtag-formatter` | Local | `src/features/social/hashtag-formatter.ts` |
| Thread Splitter | `thread-splitter` | Local | `src/features/social/thread-splitter.ts` |
| Meme Generator | `meme-generator` | Routed | canonical impl owned by images-design |
| Add Caption to Image | `add-caption` | Alias | impl `meme-generator` (owner: images-design) |
| URL Cleaner | `url-cleaner` | Alias | impl `url-parser` (owner: text-data-dev) |
| UTM Link Builder | `utm-builder` | Alias | impl `url-parser` (owner: text-data-dev) |
| Code to Image | `code-to-image` | Routed | canonical impl owned by images-design |
| Extract Hashtags | `extract-hashtags` | Alias | impl `extract-urls` (owner: text-data-dev) |
| Extract Mentions | `extract-mentions` | Alias | impl `extract-urls` (owner: text-data-dev) |
| Fancy Text Generator | `fancy-text-generator` | Routed | canonical impl owned by text-data-dev |
| Bold Text Generator | `bold-text-generator` | Alias | impl `fancy-text-generator` (owner: text-data-dev) |
| Italic Text Generator | `italic-text-generator` | Alias | impl `fancy-text-generator` (owner: text-data-dev) |
| Cursive Text Generator | `cursive-text-generator` | Alias | impl `fancy-text-generator` (owner: text-data-dev) |
| Strikethrough Text | `strikethrough-text` | Alias | impl `fancy-text-generator` (owner: text-data-dev) |
| Upside Down Text | `upside-down-text` | Alias | impl `fancy-text-generator` (owner: text-data-dev) |
| Small Caps Text | `small-caps-text` | Alias | impl `fancy-text-generator` (owner: text-data-dev) |
| Bubble Text | `bubble-text` | Alias | impl `fancy-text-generator` (owner: text-data-dev) |
| QR Code Generator | `qr-generator` | Local; canonical dispatcher for 3 aliases via `kind` | `src/features/utilities/qr-generator.ts` |

## Canonical dispatchers

| Canonical impl | Family | Preset key | Aliases handled |
| --- | --- | --- | --- |
| `audio-inspector` | media | `op` | 2 |
| `audio-trimmer` | media | `op` | 11 |
| `video-inspector` | media | `op` | 11 |
| `tone-generator` | media | `mode` | 5 |
| `screen-recorder` | media | `mode` | 2 |
| `gif-maker-media` | media | `source` | 1 |
| `unit-converter` | utilities | `kind` | 7 |
| `compound-interest` | utilities | `mode` | 33 |
| `scientific-calculator` | utilities | `mode` | 11 |
| `time-calculator` | utilities | `mode` | 9 |
| `random-number` | utilities | `mode` | 4 |
| `stopwatch` | utilities | `mode` | 2 |
| `bmi-calculator` | utilities | `mode` | 3 |
| `qr-generator` | utilities | `kind` | 3 |
| `barcode-generator` | utilities | `format` | 2 |
| `invoice-generator` | business | `kind` | 9 |
| `social-image-maker` | social | `platform` | 10 |
| `caption-formatter` | social | `mode` | 4 |

`caption-formatter` implements all four of its modes directly (caption, line breaks, hashtags, thread split) instead of dispatching, to avoid a circular import with its three thin alias modules.

## Codec detection and fallbacks

- `src/features/media/helpers/video.ts` exposes `detectCodecs()` and `assertEncodable()`. It probes `MediaRecorder.isTypeSupported()` for `video/webm;codecs=vp9,opus`, `vp8,opus`, VP9, VP8, plain WebM, `video/mp4;codecs=avc1.42E01E,mp4a.40.2`, H.264-only MP4 and plain MP4. It records WebCodecs (`VideoEncoder`) availability as a boolean.

- Preferred format is WebM; MP4 is used when the caller requests it. `video-converter` selects the other family as a fallback. When neither MediaRecorder nor a supported MIME type exists, the tool throws an explicit error and produces no file.

- All video edits re-encode in real time through `canvas.captureStream()` + `MediaRecorder`. The output has no audio track by default; `video-speed` attempts to add a pitch-preserved Web Audio track (time-stretched with overlap-add) and reports honestly when the soundtrack cannot be decoded.

- Audio decoding uses `AudioContext.decodeAudioData()` with a clear error when the browser cannot decode the container (FLAC support varies). Rendering uses `OfflineAudioContext`. WAV export supports 16-bit, 24-bit and 32-bit float.

- Animated GIFs are encoded with `gifenc` (quantize + applyPalette) and decoded frame-by-frame with `gifuct-js`, including disposal types and delays. GIF frame extraction writes a ZIP for more than 12 frames via `fflate`; smaller sets are returned as individual PNG files.

- Recorders (`screen-recorder`, `webcam-recorder`, `voice-recorder`) begin with `// @main-thread`, request `getDisplayMedia`/`getUserMedia` only inside `run()`, and stop all tracks in `finally`. `qr-scanner` is also `// @main-thread`; it scans uploaded images with `jsQR` or requests the camera only when no file is supplied.

- QR output uses `qrcode` (PNG or SVG). Barcodes use `bwip-js/browser` (Code 128, EAN-13, UPC-A, EAN-8 and other symbologies); EAN/UPC check digits are computed locally.

## Tests

- `src/features/utilities/helpers/logic.test.ts`: 17 Vitest cases covering unit conversion (including offset temperature scales), compound interest, SIP, amortization, CAGR, number words, Roman numerals, arbitrary bases, ISO week, duration parsing, working days, relative time, EAN/UPC check digits, Wi-Fi/vCard payloads, Unicode text transforms, thread splitting, option defaults, cancellation and result shape.

- Command: `npx vitest run src/features/utilities/helpers/logic.test.ts` → 1 file, 17 tests passed.

- Two real defects were found and fixed during testing: `convertTemperature()` applied the scale conversion in the wrong direction, and `splitThread()` enforced a 20-character floor that ignored small per-post limits.

- `npm run typecheck` passes for all files in these four families (no TypeScript errors). Remaining repository-wide errors are in other agents' families (`src/features/images/**`, `src/features/pdf/**`, `src/features/files/**`) and were not edited.

## Gaps, conflicts and integration notes

- Cross-family routes: `webcam-photo` and `gif-maker` → images-design; `unix-timestamp`, `timestamp-converter`, `timezone-converter`, `statistics-calculator` and all fancy-text/character-counter/hashtag/mention/URL tools → text-data-dev; `signature-extractor` → images-design; `utm-builder` → text-data-dev. My families contain no files with those basenames.

- Four files were deleted to prevent duplicate-basename generator errors: `src/features/utilities/statistics-calculator.ts`, `src/features/utilities/timezone-converter.ts`, `src/features/media/webcam-photo.ts`, `src/features/utilities/px-to-rem.ts`. Lead confirmed these ownerships. A full cross-family basename scan now reports zero conflicts.

- Lead ruled that I own `gif-frames`, `aspect-ratio` and `dpi-calculator`; those modules exist here. `reports/impl-map.md` still lists them as aliases to images-design (`gif-maker`, `px-to-rem`) because catalog froze the registry. Lead will repoint them at integration. Until then, those three tools execute the images-design impls with their presets.

- `qr-scanner` is registered as an alias of the worker-owned `qr-generator` impl in the current map. Camera scanning therefore depends on the integration layer routing `qr-scanner` to the main thread; image-file scanning works in either context.

- Live timers (stopwatch, countdown, timer, pomodoro) compute real schedules, lap statistics and end times; the browser shell owns the ticking UI. They do not claim to be live widgets inside the pure implementation.

- `scientific-calculator` supports a fixed operation set (trigonometry, inverse trig, roots, logs, powers, factorial and rounding). It does not parse arbitrary mathematical expressions.

- Video re-encoding is real-time and video-only unless a Web Audio track is attached; browsers without MediaRecorder video support receive an explicit error instead of a silent file.

- Temporary generator scripts were removed; helper modules live under `helpers/` directories and are excluded from the generated implementation manifest.

