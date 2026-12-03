import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const count = Math.max(1, Math.min(100, Math.round(num(o, "count", 5))));
  const colors = Array.from({ length: count }, () => {
    const bytes = new Uint8Array(3);
    crypto.getRandomValues(bytes);
    const [r, g, b] = bytes;
    const hex = `#${[...bytes].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
    const max = Math.max(r, g, b) / 255; const min = Math.min(r, g, b) / 255;
    const lightness = (max + min) / 2;
    let hue = 0; const delta = max - min;
    if (delta) {
      if (max === r / 255) hue = ((g - b) / 255 / delta) % 6;
      else if (max === g / 255) hue = (b - r) / 255 / delta + 2;
      else hue = (r - g) / 255 / delta + 4;
      hue *= 60;
      if (hue < 0) hue += 360;
    }
    const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
    return { hex, rgb: `rgb(${r}, ${g}, ${b})`, hsl: `hsl(${Math.round(hue)}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)` };
  });
  return { count, colors, html: `<div style="display:flex;gap:8px;flex-wrap:wrap">${colors.map((c) => `<div style="width:72px;height:72px;border-radius:8px;background:${c.hex}" title="${c.hex}"></div>`).join("")}</div>` };
});
export default impl;
