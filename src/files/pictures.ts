// Pictures as files, as pixels and as addresses for the page.
import type { Pixels } from "./sheet";

export function canvasOf(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot draw.");
  return context;
}

export async function loadImage(address: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = address;
  await image.decode();
  return image;
}

/** The pixels of a picture, made smaller when its longer side is over `most`. */
export async function pixelsOf(address: string, most = Number.POSITIVE_INFINITY): Promise<Pixels> {
  const image = await loadImage(address);
  const scale = Math.min(1, most / Math.max(image.naturalWidth, image.naturalHeight, 1));
  const context = canvasOf(image.naturalWidth * scale, image.naturalHeight * scale);
  const { width, height } = context.canvas;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  return { width, height, data: context.getImageData(0, 0, width, height).data };
}

export function canvasFrom({ width, height, data }: Pixels): HTMLCanvasElement {
  const context = canvasOf(width, height);
  context.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  return context.canvas;
}

export const toPng = (canvas: HTMLCanvasElement): Promise<Blob> => new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture could not be made."))), "image/png"));

const addresses = new Map<Blob, string>();
/** An address for a file in memory. The same file keeps its address; the oldest are given back. */
export function addressOfBlob(blob: Blob): string {
  let address = addresses.get(blob);
  if (!address) {
    address = URL.createObjectURL(blob);
    addresses.set(blob, address);
    const [oldest] = addresses;
    if (addresses.size > 24 && oldest) {
      addresses.delete(oldest[0]);
      setTimeout(() => URL.revokeObjectURL(oldest[1]), 30_000);
    }
  }
  return address;
}
