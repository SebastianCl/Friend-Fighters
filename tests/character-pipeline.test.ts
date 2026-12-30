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
import vanessa from "../docs/characters/vanessa/character.json";
import vanessaMap from "../docs/characters/vanessa/frames.json";
import { sequenceRegions } from "../src/fighter-sequence";

describe("Producción de personajes", () => {
  it.each([
    [design, map],
    [vanessa, vanessaMap],
  ] as const)(
    "reconstruye el atlas publicado de %s",
    (design, map) => {
      const root = "docs/characters/" + design.id + "/";
      const approved = digest(readFileSync(root + design.design.image));
      expect(approved).toBe(design.design.approvedHash);
      expect(approved).toBe(map.designHash);
      expect(frames).toEqual(sequenceRegions.map((region) => region.key));
      const images = new Map();
      const bytes = assemble(map.frames, (file: string) => {
        if (!images.has(file)) images.set(file, readImage(root + file));
        return images.get(file);
      });
      if (design.id === "vanessa") {
        const guard = sequenceRegions
          .filter(({ key }) => key.startsWith("guard-"))
          .map(({ key }) => {
            const entry = vanessaMap.frames[key];
            return place(images.get(entry.file), { ...entry, id: key });
          });
        // Include the seam between the final exhale and the first inhale.
        guard.forEach((pose, index) => {
          const next = guard[(index + 1) % guard.length];
          let union = 0,
            changed = 0;
          for (let p = 3; p < pose.data.length; p += 4) {
            const a = pose.data[p] > 128,
              b = next.data[p] > 128;
            if (a || b) union++;
            if (a !== b) changed++;
          }
          expect(changed / union).toBeLessThan(0.08);
          expect(bounds(pose).bottom).toBe(bounds(next).bottom);
        });
      }
      expect(digest(bytes)).toBe(
        digest(
          readFileSync(
            "public/art/characters/" + design.id + "/animation-atlas.png",
          ),
        ),
      );
    },
    30000,
  );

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
