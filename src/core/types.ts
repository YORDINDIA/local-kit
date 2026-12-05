// Shared contracts. Every agent codes against these types. Do not edit without lead approval.

export const CATEGORY_IDS = [
  "images", "pdf", "data", "developer", "text", "design",
  "career", "files", "utilities", "business", "social", "security", "media",
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export type InputKind =
  | "text" | "file" | "files" | "folder"
  | "camera" | "microphone" | "screen" | "none";

export type PreviewKind =
  | "none" | "text" | "html" | "image" | "pdf" | "table"
  | "chart" | "code" | "diff" | "color" | "audio" | "video" | "mixed";

export type ExportFormat =
  | "txt" | "json" | "csv" | "html" | "md" | "svg"
  | "png" | "jpeg" | "webp" | "avif" | "gif" | "ico"
  | "pdf" | "zip" | "wav" | "webm" | "mp4" | "blob";

export type OptionType =
  | "select" | "text" | "textarea" | "number" | "boolean"
  | "range" | "color" | "multiselect" | "keyvalue" | "file" | "password";

export interface OptionSpec {
  key: string;
  label: string;
  type: OptionType;
  default?: string | number | boolean | string[];
  options?: Array<{ value: string; label: string }>;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  help?: string;
  resettable?: boolean;
  showWhen?: { key: string; equals: string | number | boolean };
}

export interface ToolSpec {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  alsoIn?: CategoryId[];
  keywords: string[];
  input: InputKind;
  accepts?: string[];
  multiple?: boolean;
  impl: string;
  preset?: Record<string, unknown>;
  options?: OptionSpec[];
  preview: PreviewKind;
  exports: ExportFormat[];
  featured?: boolean;
  quick?: boolean;
  popular?: boolean;
  action?: string;
  hint?: string;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  description: string;
  count: number;
  index: number;
  accent: string;
  tint: string;
}

export interface ToolRunInput {
  text?: string;
  files?: File[];
  options?: Record<string, unknown>;
  handoff?: unknown;
  locale?: string;
}

export interface ToolRunContext {
  signal: AbortSignal;
  onProgress?: (value: number, label?: string) => void;
}

export interface PreviewPayload {
  kind: PreviewKind;
  data?: unknown;
  mime?: string;
  width?: number;
  height?: number;
  caption?: string;
}

export interface ToolResult {
  text?: string;
  html?: string;
  json?: unknown;
  files?: Array<{ name: string; blob: Blob }>;
  preview?: PreviewPayload;
  metadata?: Record<string, string | number | boolean>;
  notice?: string;
}

export type ToolImplementation = (
  input: ToolRunInput,
  context: ToolRunContext,
) => Promise<ToolResult>;

export interface RecentFileRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  kind: string;
  format: string;
  toolId: string;
  openedAt: number;
  thumb?: string;
  blob?: Blob;
}

export interface Preferences {
  theme: "light" | "dark" | "system";
  sidebarCollapsed: boolean;
  rememberFiles: boolean;
  keepFileCopies: boolean;
  exportFormats: Record<string, string>;
  locale: string;
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "light",
  sidebarCollapsed: false,
  rememberFiles: true,
  keepFileCopies: false,
  exportFormats: {},
  locale: "en",
};
