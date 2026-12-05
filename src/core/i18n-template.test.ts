import { describe, expect, it } from "vitest";
import { t } from "./i18n";

// Each locale must return its own hint. A missing key would fall back to "Text".
const HINTS: Record<string, string> = {
  en: "Type or paste text to run this tool.",
  zh: "输入或粘贴文本以运行此工具。",
  ja: "テキストを入力するか貼り付けて、このツールを実行します。",
  es: "Escribe o pega texto para ejecutar esta herramienta.",
  fr: "Saisissez ou collez du texte pour lancer cet outil.",
  de: "Text eingeben oder einfügen, um dieses Werkzeug zu starten.",
  hi: "इस टूल को चलाने के लिए टेक्स्ट लिखें या पेस्ट करें।",
  ar: "اكتب نصًا أو الصقه لتشغيل هذه الأداة.",
};

describe("tool.inputHint.text", () => {
  for (const [locale, expected] of Object.entries(HINTS)) {
    it(`resolves in ${locale}`, () => {
      expect(t("tool.inputHint.text", locale)).toBe(expected);
    });
  }
});
