declare module "gifenc" {
  export type RgbPalette = number[][];
  export interface GifFrameOptions {
    palette?: RgbPalette;
    first?: boolean;
    delay?: number;
    repeat?: number;
    transparent?: boolean;
    transparentIndex?: number;
    dispose?: number;
  }
  export interface GifEncoderInstance {
    writeFrame(index: Uint8Array, width: number, height: number, options?: GifFrameOptions): void;
    finish(): void;
    bytes(): Uint8Array;
    bytesView(): Uint8Array;
    reset(): void;
  }
  export function GIFEncoder(options?: { auto?: boolean; initialCapacity?: number }): GifEncoderInstance;
  export function quantize(rgba: Uint8Array | Uint8ClampedArray, maxColors: number, options?: Record<string, unknown>): RgbPalette;
  export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, palette: RgbPalette, format?: string): Uint8Array;
}
