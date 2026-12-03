import { singleImage } from "./helpers/tool-kit";
import { get2d, parseNumber } from "./helpers/canvas";
import { mockupCanvas, type MockupKind } from "./helpers/geometry";

const FRAMES: Record<string, MockupKind> = {
  "browser-mockup": "browser",
  "macos-window-frame": "macos",
  "windows-window-frame": "windows",
  "phone-mockup": "phone",
  "laptop-mockup": "laptop",
  "screenshot-studio": "screenshot-studio",
};

// Browser, macOS, Windows, phone and laptop frames are presets of this module.
export default singleImage({
  name: "Browser Mockup",
  work(canvas, options) {
    const requested = String(options.frame ?? options.mockup ?? "browser-mockup");
    const kind = FRAMES[requested] ?? "browser";
    const framed = mockupCanvas(canvas, kind, {
      padding: parseNumber(options.padding, 40, 8, 300),
      chromeHeight: parseNumber(options.chrome, kind === "phone" ? 54 : 44, 18, 200),
      radius: parseNumber(options.radius, kind === "phone" ? 36 : 12, 0, 200),
      chromeColor: String(options.frameColor ?? "#202633"),
      background: String(options.background ?? "#e8e4da"),
    });
    canvas.width = framed.width;
    canvas.height = framed.height;
    get2d(canvas).drawImage(framed, 0, 0);
  },
  metadata: (_canvas, options) => ({ frame: String(options.frame ?? "browser-mockup") }),
});
