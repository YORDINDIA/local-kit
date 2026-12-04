# Dependency options: PDF encryption and MP4 export

Basis: npm registry data, install and test runs in /tmp/deps-research/, and sources cited below. Dates are npm version publish dates.

## 1. PDF encryption (Protect, Change Password, Restrict)

Requirement: AES-256 (V=5, R=6), user and owner passwords, permission flags, in-browser.

| Candidate | Version (released) | Licence | Browser bundle min / gzip | SharedArrayBuffer or COOP/COEP | Writes AES-256 R=6 | Permission flags | Test |
|---|---|---|---|---|---|---|---|
| @cantoo/pdf-lib | 2.11.1 (2026-09-15) | MIT | 607,357 B / 256,079 B | Not needed (Web Crypto) | Yes, default | Yes | PASS |
| @neslinesli93/qpdf-wasm | 0.3.1 (2026-11-03) | ISC (wrapper) | JS 43,376 B / 16,770 B; WASM 1,334,286 B / 449,654 B | Not needed in qpdf.js (no pthread or SharedArrayBuffer reference). WASM not checked for shared memory. | Yes (key length 256) | Yes | PASS |
| pdfkit | 0.21.0 (2026-11-20) | MIT | 588,967 B / 234,189 B | Not needed | No. Default is V=1, R=2 (RC4 40-bit). `pdfVersion: '1.7ext3'` gives V=5, R=5. | Yes | FAIL (no R=6) |
| pdf-lib (current) | 1.17.1 (2021-11-06) | MIT | 525,099 B / 206,363 B | n/a | No (read only) | n/a | Not a candidate |

Test method: a 2-page sample PDF from pdf-lib 1.17.1. Encrypted with user `user-test` and owner `owner-test`. Checked with pypdf 6.13.0 and poppler `pdfinfo`. The qpdf CLI is not installed, so `qpdf --show-encryption` was not run.

- qpdf-wasm: V=5, R=6, Length 256, CFM /AESV3. No-password open fails. `pdfinfo` reports "Incorrect password". User and owner passwords open the file. Text on both pages matches. P decodes to print off, modify off, copy off.
- @cantoo/pdf-lib: same results. P decodes to print on (low resolution), modify off, copy off.
- pdfkit with `1.7ext3`: V=5, R=5, AESV3. Passwords work, but R=5 misses the requirement.

Recommendation: @cantoo/pdf-lib 2.11.1, pinned. It is MIT, has the smallest passing bundle, uses R=6 by default, and needs only Web Crypto. It replaces pdf-lib 1.17.1. The existing read path is not tested against it.
Fallback: qpdf-wasm. It adds about 210 KB gzip over @cantoo/pdf-lib.

## 2. MP4 export (eight re-encode tools)

| Option | Licence | Size | Browser support | Limits | Recommendation |
|---|---|---|---|---|---|
| @ffmpeg/core 0.12.10, single thread | GPL-2.0-or-later (package.json) | WASM 32,232,419 B raw / 10,257,774 B gzip. JS 111,804 B / 29,640 B gzip. Wrapper @ffmpeg/ffmpeg 0.12.15 (MIT) 71,999 B unpacked. | Any browser with WebAssembly. Built with `--disable-pthreads`, so no SharedArrayBuffer. | Build confirmed to include libx264, libx265, libvpx, libopus, libmp3lame, and native AAC. Demux list not enumerated. | Not for an MIT app. Build has `--enable-gpl --enable-libx264` (checked in WASM strings). |
| WebCodecs `VideoEncoder` (avc1) + mp4-muxer 5.2.2 | MIT. npm marks it deprecated: "superseded by Mediabunny". Last release 2025-07-02. | 31,300 B min / 9,155 B gzip | See below. | No demux: needs a separate demuxer for MP4, MOV, or WebM input. Audio needs `AudioEncoder` (AAC or Opus) and audio decode. | Do not adopt (deprecated). |
| Mediabunny 1.66.5 | MPL-2.0 | Not measured | As WebCodecs | Demux and mux | Candidate to replace mp4-muxer. Measure before adoption. |

Browser support for `VideoEncoder`, per MDN (https://developer.mozilla.org/en-US/docs/Web/API/VideoEncoder):
- Chrome 94, Edge 94, Opera 80, Safari 16.4, Firefox 130 (desktop), Firefox for Android: no support.
- Firefox 130 desktop WebCodecs bug report, H.264 decode failure at filing: https://bugzilla.mozilla.org/show_bug.cgi?id=1918769
- Caniuse (https://caniuse.com/webcodecs) confirms the same support levels. Codec-level detail was not extracted.

Measured: Chromium 153.0.8010.12, headless, via Playwright. `avc1.42001f` and `avc1.640028` are supported. A 10-frame encode produced 10 chunks, 1 keyframe, and a 33-byte avcC. WebKit (Playwright build) failed at launch with a protocol error, so Safari is not measured. Firefox is not installed, so Firefox H.264 encode is unverified.

Recommendation: WebCodecs H.264 with a maintained muxer (Mediabunny is the candidate; measure it first). Expect no MP4 export on Firefox for Android. Run a Firefox 130+ desktop test before shipping. Do not ship the ffmpeg.wasm build unless the owner accepts GPL terms.

## 3. Open questions for the owner

1. Accept GPL-2.0-or-later terms for an ffmpeg.wasm build (10.3 MB gzip, lazy-loaded), or limit MP4 export to browsers with WebCodecs H.264?
2. Accept Mediabunny (MPL-2.0) in place of the deprecated mp4-muxer? Its size is not measured yet.
3. Accept @cantoo/pdf-lib, a third-party fork, pinned to 2.11.1? Its versions 2.9.2 to 2.11.1 shipped between 2026-09-07 and 2026-09-15.

## Gaps

- Background task aa79e643 was not read. TaskOutput is not in this worker's tool set. The converter feasibility report was not used.
- Bundle sizes are esbuild 0.28.2 minified output of a whole-library entry. Brotli was not measured for the ffmpeg WASM.
