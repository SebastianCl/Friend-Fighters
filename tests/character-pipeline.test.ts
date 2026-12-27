import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import {
  assemble,
  bounds,
  digest,
  frames,
  place,
  readImage,
} from "../pipeline/atlas.mjs";
import design from "../docs/characters/melody/character.json";
import map from "../docs/characters/melody/frames.json";
import { sequenceRegions } from "../src/fighter-sequence";

describe("Producción de personajes", () => {
  it("reconstruye el atlas publicado desde el diseño aprobado y sus fuentes", () => {
    const root = "docs/characters/melody/";
    const approved = digest(readFileSync(root + design.design.image));
    expect(approved).toBe(design.design.approvedHash);
    expect(approved).toBe(map.designHash);
    expect(frames).toEqual(sequenceRegions.map((region) => region.key));
    const images = new Map();
    const bytes = assemble(map.frames, (file: string) => {
      if (!images.has(file)) images.set(file, readImage(root + file));
      return images.get(file);
    });
    expect(digest(bytes)).toBe(
      digest(readFileSync("public/art/characters/melody/animation-atlas.png")),
    );
  }, 30000);

  it("rechaza recortes vacíos, opacos hasta el borde o fuera de la fuente", () => {
    const img = new PNG({ width: 8, height: 8 });
    expect(() => bounds(img)).toThrow("vacío");
    expect(() => bounds(img, [1, 1, 8, 8])).toThrow("fuera");
    img.data.fill(255);
    expect(() => bounds(img)).toThrow("borde");
  });

  it("impide publicar recortes repetidos, sin margen o sin apoyo", () => {
    const img = new PNG({ width: 40, height: 40 });
    for (let y = 6; y < 34; y++)
      for (let x = 10; x < 30; x++) img.data[(40 * y + x) * 4 + 3] = 255;
    const entry = {
      file: "pose.png",
      root: [20, 34],
      rect: [0, 0, 40, 40],
      referenceHeight: 28,
    };
    expect(() =>
      place(img, { ...entry, id: "walk-1", root: [20, 32] }),
    ).toThrow("suelo");
    expect(() => place(img, { ...entry, id: "kick-1", root: [0, 34] })).toThrow(
      "margen",
    );
    expect(() =>
      place(img, { ...entry, id: "guard-1", referenceHeight: 40 }),
    ).toThrow("Escala");
    expect(() =>
      assemble({ "guard-1": entry, "guard-2": entry }, () => img),
    ).toThrow(/guard-2: Repite el dibujo de guard-1[\s\S]*guard-3: Falta/);
  });
});
