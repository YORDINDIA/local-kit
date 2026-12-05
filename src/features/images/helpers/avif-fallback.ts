/** Decide the output format of the image compressor when the browser cannot encode AVIF.
 * avifOk is null while the probe runs, true when AVIF encodes, and false when it does not. */
export function resolveAvifFormat(format: string, avifOk: boolean | null): { format: string; fellBack: boolean } {
  if (avifOk === false && format === "avif") return { format: "jpeg", fellBack: true };
  return { format, fellBack: false };
}
