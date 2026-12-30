import { describe, expect, it } from "vitest";
import { sebastianRegions as animationRegions } from "../src/visual-assets";
import { visualCharacter, visualCharacters } from "../src/visual-assets";

describe("catálogo visual de personajes", () => {
  it("registra a los luchadores con IDs, nombres y retratos únicos", () => {
    expect(visualCharacters.map(({ id, name }) => ({ id, name }))).toEqual([
      { id: "sebastian", name: "SEBASTIAN" },
      { id: "rata", name: "RATA" },
      { id: "mariana", name: "MARIANA" },
      { id: "melody", name: "MELODY" },
      { id: "vanessa", name: "VANESSA" },
    ]);
    expect(
      new Set(visualCharacters.map((character) => character.id)).size,
    ).toBe(visualCharacters.length);
    expect(
      new Set(visualCharacters.map((character) => character.portrait)).size,
    ).toBe(visualCharacters.length);
  });

  it("conserva el formato clásico y admite secuencias completas", () => {
    const expectedKeys = [
      ...animationRegions.map((region) => region.key),
      "grab-reach",
      "grab-hold",
      "grab-throw",
    ].sort((a, b) => a.localeCompare(b));
    for (const character of visualCharacters) {
      expect(Object.keys(character.sheets).sort()).toEqual([
        "air",
        "breathe",
        "grab",
        "guard",
        "motion",
      ]);
      const keys = character.regions.map((region) => region.key);
      if (character.sequenced) {
        expect(keys).toHaveLength(64);
        expect(new Set(keys).size).toBe(64);
        expect(keys).toContain("grab-4");
      } else expect(keys.sort()).toEqual(expectedKeys);
    }
  });

  it("mantiene todas las regiones dentro de sus hojas y con anclajes válidos", () => {
    for (const character of visualCharacters) {
      for (const region of character.regions) {
        const { width, height } =
          region.sheet === "grab"
            ? { width: 2400, height: 800 }
            : character.sourceSize;
        expect(region.x).toBeGreaterThanOrEqual(0);
        expect(region.y).toBeGreaterThanOrEqual(0);
        expect(region.x + region.width).toBeLessThanOrEqual(width);
        expect(region.y + region.height).toBeLessThanOrEqual(height);
        expect(region.anchorX).toBeGreaterThan(0);
        expect(region.anchorX).toBeLessThan(region.width);
        expect(region.referenceHeight).toBeGreaterThan(0);
      }
    }
    expect(visualCharacter("sebastian").regions).toHaveLength(24);
    expect(visualCharacter("rata").regions).toHaveLength(24);
    expect(visualCharacter("mariana").regions).toHaveLength(24);
  });
});
