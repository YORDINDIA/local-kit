// GENERATED FILE. Regenerate with: node scripts/generate-impl-manifest.mjs
// Do not edit by hand. Source: src/features/**/*.surface.tsx

import type { FeatureSurface } from "./ui-contract";

export const SURFACE_LOADERS: Record<string, () => Promise<{ default: FeatureSurface }>> = {
  "css-playground": () => import("../features/developer/css-playground.surface"),
  "csv-chart": () => import("../features/data/csv-chart.surface"),
  "csv-studio": () => import("../features/data/csv-studio.surface"),
  "diff-checker": () => import("../features/developer/diff-checker.surface"),
  "html-playground": () => import("../features/developer/html-playground.surface"),
  "image-compare": () => import("../features/images/image-compare.surface"),
  "image-compress": () => import("../features/images/image-compress.surface"),
  "javascript-playground": () => import("../features/developer/javascript-playground.surface"),
  "json-studio": () => import("../features/data/json-studio.surface"),
  "key-pair-generator": () => import("../features/security/key-pair-generator.surface"),
  "markdown-editor": () => import("../features/text/markdown-editor.surface"),
  "password-generator": () => import("../features/security/password-generator.surface"),
  "pdf-redact": () => import("../features/pdf/pdf-redact.surface"),
  "pdf-studio": () => import("../features/pdf/pdf-studio.surface"),
  "photo-editor": () => import("../features/images/photo-editor.surface"),
  "regex-tester": () => import("../features/developer/regex-tester.surface"),
  "text-diff": () => import("../features/text/text-diff.surface"),
  "webcam-photo": () => import("../features/images/webcam-photo.surface"),
  "zip-tool": () => import("../features/files/zip-tool.surface"),
};
