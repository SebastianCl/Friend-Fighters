import type { AnimationRegion } from "./animation";

// Render each atlas at the same logical resolution. Never scale individual
// poses to their bounds: a crouch, jump or fall must retain its proportions.
const gridHeight = 210;
const margin = 3;
export function renderPose(source: HTMLImageElement, region: AnimationRegion) {
  const ratio = gridHeight / region.referenceHeight;
  const width = Math.round(region.width * ratio) + 2 * margin;
  const height = Math.round(region.height * ratio) + 2 * margin;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    source,
    region.x,
    region.y,
    region.width,
    region.height,
    margin,
    margin,
    width - margin * 2,
    height - margin * 2,
  );
  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data;
  const solid = (p: number) => data[p + 3] >= 136;
  let left = width,
    top = height,
    right = 0,
    bottom = 0;
  const stride = width * 4;
  // Quantize luminance by a common step, retaining hue and tattoo detail.
  // Cool shadows, warm highlights, one ink pixel outside the silhouette.
  const output = ctx.createImageData(width, height);
  const dest = output.data;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = (y * width + x) * 4;
      const edge =
        solid(p - stride) || solid(p - 4) || solid(p + stride) || solid(p + 4);
      if (!solid(p)) {
        if (edge) {
          dest[p] = 20;
          dest[p + 1] = 12;
          dest[p + 2] = 34;
          dest[p + 3] = 255;
        }
        continue;
      }
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
      const luma = (data[p] * 3 + data[p + 1] * 6 + data[p + 2]) / 10;
      const tone = Math.round(luma / 16) * 16;
      const shadow = Math.max(0, 1 - tone / 110);
      const rim = !solid(p - stride) && !solid(p - 4) ? 26 : 0;
      dest[p] = Math.max(19, tone + (data[p] - luma) * 1.04 + rim);
      dest[p + 1] = Math.max(12, tone + (data[p + 1] - luma) * 1.04 + rim);
      dest[p + 2] = Math.max(
        28,
        tone + (data[p + 2] - luma) * 1.04 + shadow * 15 + rim,
      );
      dest[p + 3] = 255;
    }
  }
  if (!bottom) throw new Error("Empty animation " + region.key);
  ctx.putImageData(output, 0, 0);
  return {
    canvas,
    width,
    height,
    anchorX: margin + Math.round(region.anchorX * ratio),
    footY:
      region.anchorY === undefined
        ? bottom + 1
        : margin + Math.round(region.anchorY * ratio),
    referenceHeight: gridHeight,
    bounds: { left, top, right, bottom },
  };
}

export function guardPortrait(pose: ReturnType<typeof renderPose>) {
  const portrait = document.createElement("canvas");
  portrait.width = portrait.height = 100;
  const ctx = portrait.getContext("2d")!;
  ctx.drawImage(
    pose.canvas,
    pose.anchorX - 48,
    pose.bounds.top - 5,
    100,
    100,
    0,
    0,
    100,
    100,
  );
  return portrait.toDataURL();
}
