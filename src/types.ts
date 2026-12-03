export const CATEGORY_IDS = [
  "images",
  "pdf",
  "data",
  "developer",
  "text",
  "design",
  "files",
  "utilities",
  "business",
  "social",
  "security",
  "media",
] as const;

export type ToolCategory = (typeof CATEGORY_IDS)[number];

export type ToolInputKind = "text" | "file" | "files" | "camera" | "microphone" | "none";

export type ToolRunnerId =
  | "text"
  | "json"
  | "base64"
  | "base64Decode"
  | "uuid"
  | "password"
  | "hash"
  | "timestamp"
  | "unit"
  | "regex"
  | "identity"
  | "image"
  | "csv"
  | "pdf"
  | "media";

export interface ToolDefinition {
  id: string;
  category: ToolCategory;
  title: string;
  description: string;
  inputKinds: ToolInputKind[];
  accepts?: string[];
  runner: ToolRunnerId;
  featured?: boolean;
  popular?: boolean;
  tags?: string[];
  relatedIds?: string[];
}

export interface ToolInput {
  text?: string;
  file?: File;
  value?: number;
  fromUnit?: string;
  toUnit?: string;
  options?: Record<string, string | number | boolean>;
}

export interface ToolOutput {
  text?: string;
  files?: Blob[];
  metadata?: Record<string, string | number | boolean>;
  suggestedFilename?: string;
}

export interface ToolRunnerContext {
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
}

export type ToolRunner = (input: ToolInput, context?: ToolRunnerContext) => Promise<ToolOutput>;

export interface CategoryMeta {
  id: ToolCategory;
  label: string;
  description: string;
  count: number;
  accent: string;
}
