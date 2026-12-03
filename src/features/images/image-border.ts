import { get2d, parseNumber } from "./helpers/canvas";
import { circleCrop, frameCanvas, roundedCorners } from "./helpers/geometry";
import { singleImage } from "./helpers/tool-kit";

// Add Border & Frame, Rounded Corners and Circle Crop are one family.
export default singleImage({
  name: "Add Border & Frame",
  defaultFormat: "png",
  work(canvas, options) {
    const shape = String(options.shape ?? "frame");
    let output;
    if (shape === "circle") {
      output = circleCrop(canvas);
    } else if (shape === "rounded") {
      output = roundedCorners(canvas, Math.max(0, parseNumber(options.radius, Math.min(canvas.width, canvas.height) * 0.12, 0, 2000)));
    } else {
      output = frameCanvas(canvas, {
        padding: parseNumber(options.padding, 24, 0, 400),
        border: parseNumber(options.border, 8, 0, 200),
        borderColor: String(options.borderColor ?? "#1b2430"),
        background: String(options.background ?? "#f3f0e8"),
        radius: parseNumber(options.radius, 0, 0, 2000),
        shadowBlur: parseNumber(options.shadowBlur, 24, 0, 200),
        shadowColor: String(options.shadowColor ?? "rgba(20,24,32,0.28)"),
        shadowOffsetX: parseNumber(options.shadowX, 0, -200, 200),
        shadowOffsetY: parseNumber(options.shadowY, 12, -200, 200),
      });
    }
    canvas.width = output.width;
    canvas.height = output.height;
    get2d(canvas).drawImage(output, 0, 0);
  },
  metadata: (_canvas, options) => ({ shape: String(options.shape ?? "frame") }),
});
