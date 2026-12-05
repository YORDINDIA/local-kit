import { singleImage } from "./helpers/tool-kit";
import { EFFECT_NAMES, applyEffect, effectStrength, type EffectOptions } from "./helpers/effects";

// Every single-effect slug in the Images section is an alias of this module.
// The catalog supplies a preset such as {"effect":"sepia-filter"}.
const PRESET_EFFECTS: Record<string, string> = {
  "grayscale-image": "grayscale",
  "sepia-filter": "sepia",
  "invert-image": "invert",
  "duotone-generator": "duotone",
  "posterize-image": "posterize",
  "threshold-image": "threshold",
  "emboss-image": "emboss",
  "edge-detection": "edges",
  "photo-to-sketch": "sketch",
  "halftone-generator": "halftone",
  "colorize-image": "colorize",
  "vignette-effect": "vignette",
  "film-grain": "grain",
  "blur-image": "blur",
  "sharpen-image": "sharpen",
  "gamma-correction": "gamma",
  "hue-shift": "hue",
  "solarize-image": "solarize",
};

const FILM_LOOKS = ["noir", "warm", "matte", "cool", "vintage", "faded"];

function effectOptions(options: Record<string, unknown>): EffectOptions {
  const value = (key: string) => options[key] === undefined ? Number.NaN : Number(options[key]);
  return {
    amount: value("amount"),
    levels: value("levels"),
    threshold: value("threshold"),
    radius: value("radius"),
    size: value("size"),
    angle: value("angle"),
    gamma: value("gamma"),
    hue: value("hue"),
    color: options.color === undefined ? undefined : String(options.color),
    shadow: options.shadow === undefined ? undefined : String(options.shadow),
    highlight: options.highlight === undefined ? undefined : String(options.highlight),
    type: options.type === undefined ? undefined : String(options.type),
    monochrome: options.monochrome !== false,
    strength: effectStrength(options),
  };
}

export default singleImage({
  name: "Image Effects",
  async work(canvas, options, _input, ctx, signal) {
    const requested = String(options.effect ?? options.look ?? options.filter ?? "grayscale");
    let effect = PRESET_EFFECTS[requested] ?? requested;
    if (requested === "image-filters") {
      const look = String(options.look ?? options.filter ?? "noir");
      effect = FILM_LOOKS.includes(look) ? look : "noir";
    }
    if (!(EFFECT_NAMES as readonly string[]).includes(effect)) {
      throw new Error(`Unknown effect "${requested}". Choose one of: ${EFFECT_NAMES.join(", ")}.`);
    }
    await applyEffect(canvas, effect, effectOptions(options), signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: String(options.effect ?? "grayscale"),
    strength: effectStrength(options),
    availableEffects: EFFECT_NAMES.length,
    filmLooks: FILM_LOOKS.length,
  }),
});
