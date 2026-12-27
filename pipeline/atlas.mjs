import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import layout from "../src/sequence-layout.json" with { type: "json" };
import geometry from "../docs/characters/geometry-profile.json" with { type: "json" };

// The runtime export adds lateral padding for fully extended kicks and throws.
// Keep the canonical world scale, vertical pivot and margins for every action.
export const cell = {
  width: layout.width,
  height: layout.height,
  x: layout.pivotX,
  y: layout.pivotY,
  referenceHeight: layout.referenceHeight,
};
export const frames = Object.entries(layout.actions).flatMap(([key, n]) =>
  Array.from({ length: n }, (_, i) => key + "-" + (i + 1)),
);
export const digest = (data) => createHash("sha256").update(data).digest("hex");
export function validFile(file) {
  if (!/^[a-z0-9][a-z0-9-]*\.png$/.test(file))
    throw Error("Nombre de PNG inválido: " + file);
  return file;
}
export function readImage(path) {
  const bytes = readFileSync(path);
  return PNG.sync.read(bytes);
}

export function bounds(image, rect = [0, 0, image.width, image.height]) {
  const [x, y, w, h] = rect;
  if (
    rect.length !== 4 ||
    !rect.every(Number.isInteger) ||
    w < 1 ||
    h < 1 ||
    x < 0 ||
    y < 0 ||
    x + w > image.width ||
    y + h > image.height
  )
    throw Error("Recorte fuera del PNG");
  let left = x + w,
    top = y + h,
    right = x,
    bottom = y;
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) {
      // A faint 1/255 alpha can extend to the edge of an otherwise transparent PNG.
      // Use visible ink for diagnostics only; retain the original pixels when sampling.
      if (image.data[4 * (j * image.width + i) + 3] <= 128) continue;
      left = Math.min(i, left);
      top = Math.min(j, top);
      right = Math.max(i + 1, right);
      bottom = Math.max(j + 1, bottom);
    }
  if (left >= right) throw Error("Dibujo vacío");
  if (left === x || top === y || right === x + w || bottom === y + h)
    throw Error("Silueta en el borde. Revisar recorte o transparencia");
  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

// Area resampling with premultiplied alpha keeps ink outlines clean on transparent pixels.
function sample(image, out, x, y, sx, sy, step, b) {
  let r = 0,
    g = 0,
    blue = 0,
    alpha = 0;
  for (
    let j = Math.max(b.top, Math.floor(sy));
    j < Math.min(b.bottom, sy + step);
    j++
  ) {
    const wy = Math.min(j + 1, sy + step) - Math.max(j, sy);
    for (
      let i = Math.max(b.left, Math.floor(sx));
      i < Math.min(b.right, sx + step);
      i++
    ) {
      const p = (j * image.width + i) * 4;
      const a =
        image.data[p + 3] * wy * (Math.min(i + 1, sx + step) - Math.max(i, sx));
      r += a * image.data[p];
      g += a * image.data[p + 1];
      blue += a * image.data[p + 2];
      alpha += a;
    }
  }
  if (alpha <= 0) return;
  const q = 4 * (y * out.width + x);
  out.data[q] = Math.round(r / alpha);
  out.data[q + 1] = Math.round(g / alpha);
  out.data[q + 2] = Math.round(blue / alpha);
  out.data[q + 3] = Math.round(alpha / (step * step));
}

export function place(image, entry) {
  const b = bounds(image, entry.rect);
  const { root, referenceHeight } = entry;
  if (
    !Array.isArray(root) ||
    root.length !== 2 ||
    !root.every(Number.isFinite) ||
    !Number.isFinite(referenceHeight) ||
    referenceHeight <= 0
  )
    throw Error("Falta el pivote o la altura de referencia");
  const step = referenceHeight / cell.referenceHeight;
  const [ox, oy] = root;
  const airborne = /^(air-|jump-)/.test(entry.id);
  if (
    !airborne &&
    Math.abs(b.bottom - oy) / step >
      geometry.tolerances.groundContactCanonicalPixels
  )
    throw Error("Apoyo fuera del suelo");
  const x0 = Math.floor((b.left - ox) / step + cell.x),
    x1 = Math.ceil((b.right - ox) / step + cell.x);
  const y0 = Math.floor((b.top - oy) / step + cell.y),
    y1 = Math.ceil((b.bottom - oy) / step + cell.y);
  const margin = geometry.tolerances.contentMarginCanonicalPixels;
  if (Math.min(x0, y0, cell.width - x1, cell.height - y1) < margin)
    throw Error("La pose desborda el margen de seguridad");
  if (
    entry.id.startsWith("guard-") &&
    Math.abs(b.height / referenceHeight - 1) > 0.06
  )
    throw Error("Escala de guardia inconsistente");
  const output = new PNG({ width: cell.width, height: cell.height });
  const [x, y, w, h] = entry.rect ?? [0, 0, image.width, image.height];
  const source = { left: x, top: y, right: x + w, bottom: y + h };
  for (let y = 0; y < cell.height; y++)
    for (let x = 0; x < cell.width; x++)
      sample(
        image,
        output,
        x,
        y,
        ox + (x - cell.x) * step,
        oy + (y - cell.y) * step,
        step,
        source,
      );
  bounds(output);
  return output;
}

export function assemble(records, source) {
  const cols = layout.columns;
  const atlas = new PNG({
    width: cell.width * cols,
    height: cell.height * Math.ceil(frames.length / cols),
  });
  const hashes = new Map();
  const errors = [];
  const unknown = Object.keys(records).filter((k) => !frames.includes(k));
  if (unknown.length)
    throw Error("Fotogramas desconocidos: " + unknown.join(", "));
  for (const [i, id] of frames.entries()) {
    try {
      const entry = records[id];
      if (!entry) throw Error("Falta la ficha del dibujo");
      const art = place(source(validFile(entry.file)), { ...entry, id });
      const hash = digest(art.data);
      if (hashes.has(hash))
        throw Error("Repite el dibujo de " + hashes.get(hash));
      hashes.set(hash, id);
      PNG.bitblt(
        art,
        atlas,
        0,
        0,
        cell.width,
        cell.height,
        (i % cols) * cell.width,
        Math.floor(i / cols) * cell.height,
      );
    } catch (error) {
      errors.push(id + ": " + error.message);
    }
  }
  if (errors.length) throw Error(errors.join("\n"));
  return PNG.sync.write(atlas);
}
