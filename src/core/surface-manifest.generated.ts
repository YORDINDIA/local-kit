// GENERATED FILE. Regenerate with: node scripts/generate-impl-manifest.mjs
// Do not edit by hand. Source: src/features/**/*.surface.tsx

import type { FeatureSurface } from "./ui-contract";

export const SURFACE_LOADERS: Record<string, () => Promise<{ default: FeatureSurface }>> = {
  "background-generator": () => import("../features/design/background-generator.surface"),
  "compound-interest": () => import("../features/utilities/compound-interest.surface"),
  "css-playground": () => import("../features/developer/css-playground.surface"),
  "css-shadow": () => import("../features/design/css-shadow.surface"),
  "csv-chart": () => import("../features/data/csv-chart.surface"),
  "csv-studio": () => import("../features/data/csv-studio.surface"),
  "diff-checker": () => import("../features/developer/diff-checker.surface"),
  "html-playground": () => import("../features/developer/html-playground.surface"),
  "image-compare": () => import("../features/images/image-compare.surface"),
  "image-compress": () => import("../features/images/image-compress.surface"),
  "invoice-generator": () => import("../features/business/invoice-generator.surface"),
  "javascript-playground": () => import("../features/developer/javascript-playground.surface"),
  "json-studio": () => import("../features/data/json-studio.surface"),
  "key-pair-generator": () => import("../features/security/key-pair-generator.surface"),
  "keyboard-tester": () => import("../features/developer/keyboard-tester.surface"),
  "markdown-editor": () => import("../features/text/markdown-editor.surface"),
  "password-generator": () => import("../features/security/password-generator.surface"),
  "pdf-redact": () => import("../features/pdf/pdf-redact.surface"),
  "pdf-studio": () => import("../features/pdf/pdf-studio.surface"),
  "photo-editor": () => import("../features/images/photo-editor.surface"),
  "qr-generator": () => import("../features/utilities/qr-generator.surface"),
  "regex-tester": () => import("../features/developer/regex-tester.surface"),
  "scientific-calculator": () => import("../features/utilities/scientific-calculator.surface"),
  "screen-recorder": () => import("../features/media/screen-recorder.surface"),
  "stopwatch": () => import("../features/utilities/stopwatch.surface"),
  "text-diff": () => import("../features/text/text-diff.surface"),
  "tone-generator": () => import("../features/media/tone-generator.surface"),
  "unit-converter": () => import("../features/utilities/unit-converter.surface"),
  "user-agent": () => import("../features/developer/user-agent.surface"),
  "webcam-photo": () => import("../features/images/webcam-photo.surface"),
  "zip-tool": () => import("../features/files/zip-tool.surface"),
};
