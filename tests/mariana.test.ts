import { describe, expect, it } from "vitest";
import { Combat, idle, moves } from "../src/combat";
import { attackPhase } from "../src/animation";
import { sequenceFrame } from "../src/fighter-sequence";
import { visualCharacter } from "../src/visual-assets";

describe("Ciclón rosa", () => {
  it("usa el atlas de Mariana también para el agarre", () => {
    const art = visualCharacter("mariana");
    expect(art.sequenced).toBe(true);
    expect(art.title).toBe("Fuerza serena");
    expect(art.sheets.grab).toBe(art.sprite);
    expect(art.regions.filter((r) => r.key.startsWith("grab-"))).toHaveLength(
      4,
    );
  });

  for (const side of [0, 1] as const) {
    it(`la salida de P${side + 1} no añade desplazamiento ni adelanta el impacto`, () => {
      const fight = new Combat(false, moves, ["mariana", "mariana"]);
      const runner = fight.fighters[side];
      const start = runner.x;
      const frames = Array.from({ length: 51 }, (_, tick) => {
        const inputs = [idle(), idle()] as const;
        inputs[side].special = tick === 0;
        fight.step([...inputs]);
        expect(runner.x).toBe(start);
        return [
          sequenceFrame(runner, fight.fighters[1 - side], tick),
          attackPhase(runner),
        ];
      });
      expect(frames.slice(0, 6)).toEqual(
        Array(6).fill(["special-1", "startup"]),
      );
      expect(frames.slice(6, 11)).toEqual(
        Array(5).fill(["special-2", "startup"]),
      );
      expect(
        frames
          .slice(11, 24)
          .every(
            ([key, phase]) =>
              phase === "active" && /^special-[345]$/.test(key!),
          ),
      ).toBe(true);
      expect(
        frames
          .slice(24, 50)
          .every(
            ([key, phase]) =>
              phase === "recovery" && /^special-[67]$/.test(key!),
          ),
      ).toBe(true);
      expect(frames[50][1]).toBeNull();
      expect(runner.attack).toBeNull();
    });
  }
});
