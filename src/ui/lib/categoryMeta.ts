import {
  Archive, AudioWaveform, Binary, BookOpen, Braces, Briefcase, Building2,
  Calculator, Code2, Contrast, CopyCheck, Crop, FileCode2, FileDiff,
  FileSearch, FileSpreadsheet, FileText, FolderOpen, GitCompare, Hash,
  Image, KeyRound, Lock, Megaphone, Minimize2, Palette, Play, QrCode,
  Regex, Ruler, Scissors, ShieldCheck, Sliders, Sparkles, Table2, Type,
  Video, Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CategoryId, ToolSpec } from "../../core/types";

export interface CategoryVisual {
  accent: string;
  darkAccent: string;
  tint: string;
}

const CATEGORY_VISUALS: Record<CategoryId, CategoryVisual> = {
  images: { accent: "#a5360b", darkAccent: "#ff9a73", tint: "#fff1eb" },
  pdf: { accent: "#9e2a3b", darkAccent: "#f58f9c", tint: "#fdecef" },
  data: { accent: "#175861", darkAccent: "#7ad3d9", tint: "#e5f5f5" },
  developer: { accent: "#24528a", darkAccent: "#8cb6f8", tint: "#e9f1fd" },
  text: { accent: "#5b3a9e", darkAccent: "#bfa6fa", tint: "#f1ecfd" },
  design: { accent: "#85520d", darkAccent: "#edb96e", tint: "#fbf1df" },
  career: { accent: "#5e5b55", darkAccent: "#b5b0a8", tint: "#efeeeb" },
  files: { accent: "#2f5d5d", darkAccent: "#83cfc9", tint: "#ecefef" },
  utilities: { accent: "#1e6b3a", darkAccent: "#82d49a", tint: "#e7f4eb" },
  business: { accent: "#99470d", darkAccent: "#f0a670", tint: "#fdf0e5" },
  social: { accent: "#942b5e", darkAccent: "#f28eba", tint: "#fdecf4" },
  security: { accent: "#9e2e24", darkAccent: "#f28f86", tint: "#fbeae8" },
  media: { accent: "#433e9e", darkAccent: "#a6a4fa", tint: "#ebeafb" },
};

const CATEGORY_ICON_MAP: Record<CategoryId, LucideIcon> = {
  images: Image,
  pdf: FileText,
  data: Table2,
  developer: Code2,
  text: Type,
  design: Palette,
  career: Briefcase,
  files: FolderOpen,
  utilities: Calculator,
  business: Building2,
  social: Megaphone,
  security: ShieldCheck,
  media: Play,
};

export function categoryVisual(id: CategoryId): CategoryVisual {
  return CATEGORY_VISUALS[id] ?? CATEGORY_VISUALS.utilities;
}

export function categoryIcon(id: CategoryId): LucideIcon {
  return CATEGORY_ICON_MAP[id] ?? Wrench;
}

export function toolIcon(tool: Pick<ToolSpec, "id" | "category" | "input">): LucideIcon {
  const id = tool.id;
  if (id.includes("compress") || id.includes("minify")) return Minimize2;
  if (id.includes("crop") || id.includes("split") || id.includes("trim")) return Scissors;
  if (id.includes("resize") || id.includes("unit") || id.includes("px-to-rem")) return Ruler;
  if (id.includes("json") || id.includes("yaml") || id.includes("xml")) return Braces;
  if (id.includes("csv") || id.includes("excel") || id.includes("sheet")) return FileSpreadsheet;
  if (id.includes("regex")) return Regex;
  if (id.includes("diff") || id.includes("compare")) return FileDiff;
  if (id.includes("hash") || id.includes("uuid") || id.includes("nanoid")) return Hash;
  if (id.includes("qr") || id.includes("barcode")) return QrCode;
  if (id.includes("color") || id.includes("palette") || id.includes("gradient")) return Palette;
  if (id.includes("contrast")) return Contrast;
  if (id.includes("password") || id.includes("passphrase") || id.includes("key-pair") || id.includes("totp")) return KeyRound;
  if (id.includes("encrypt") || id.includes("redact") || id.includes("unlock")) return Lock;
  if (id.includes("zip") || id.includes("archive")) return Archive;
  if (id.includes("inspect") || id.includes("exif") || id.includes("metadata")) return FileSearch;
  if (id.includes("markdown") || id.includes("word") || id.includes("text")) return BookOpen;
  if (id.includes("base64") || id.includes("hex") || id.includes("jwt")) return Binary;
  if (id.includes("audio") || id.includes("waveform") || id.includes("tone")) return AudioWaveform;
  if (id.includes("video") || id.includes("gif") || id.includes("screen")) return Video;
  if (id.includes("html") || id.includes("css") || id.includes("sql")) return FileCode2;
  if (id.includes("photo") || id.includes("image")) return Crop;
  if (id.includes("merge") || id.includes("combine")) return GitCompare;
  if (id.includes("clean") || id.includes("format")) return CopyCheck;
  if (id.includes("calc") || id.includes("percent") || id.includes("invoice")) return Calculator;
  if (id.includes("option") || id.includes("cron")) return Sliders;
  return categoryIcon(tool.category) ?? Sparkles;
}
