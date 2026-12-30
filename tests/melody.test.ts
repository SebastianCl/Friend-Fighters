import { describe, expect, it } from "vitest";
import {
  Combat,
  idle,
  moves,
  resolveMove,
  type InputFrame,
} from "../src/combat";
import { CpuController } from "../src/cpu-controller";
import { sequenceFrame, sequenceRegions } from "../src/fighter-sequence";
import { attackPhase } from "../src/animation";

function duel(distance = 100) {
  const c = new Combat(false, moves, ["melody", "melody"]);
  c.fighters[0].x = 150;
  c.fighters[1].x = 150 + distance;
  return c;
}

function step(
  c: Combat,
  left: Partial<InputFrame> = {},
  right: Partial<InputFrame> = {},
) {
  c.step([
    { ...idle(), ...left },
    { ...idle(), ...right },
  ]);
  return sequenceFrame(c.fighters[0], c.fighters[1], c.elapsedTicks - 1);
}

describe("Flor ascendente", () => {
  for (const side of [0, 1]) {
    it(
      "intercepta el salto cercano, se esquiva por debajo y no se repite desde P" +
        (side + 1),
      () => {
        for (const [defense, hp] of [
          [{ up: true }, 82],
          [{ down: true }, 100],
          [{ down: true, block: true }, 100],
          [{ block: true }, 98],
        ] as const) {
          const c = duel();
          const impacts = [];
          for (let tick = 1; tick <= 50; tick++) {
            const input = { special: tick === 1 };
            if (side === 0) step(c, input, defense);
            else step(c, defense, input);
            if (c.hits.length) impacts.push(tick);
            if (tick === 9 && "up" in defense)
              expect(c.fighters[1 - side].y).toBeGreaterThan(0);
          }
          expect(impacts).toEqual(hp === 100 ? [] : [9]);
          expect(c.fighters[1 - side].hp).toBe(hp);
        }
      },
    );
  }

  it("mantiene el perfil común en el aire y al agacharse", () => {
    for (const context of ["airborne", "crouching"] as const) {
      const c = duel();
      step(c, {
        special: true,
        up: context === "airborne",
        down: context === "crouching",
      });
      expect(c.fighters[0].attack?.move).toEqual({
        ...resolveMove(moves.special, context),
        technique: "bloom",
      });
    }
  });

  it("la CPU intercepta saltos, respeta la recarga y distingue defensa de evasión", () => {
    const c = duel();
    for (let i = 0; i < 5; i++) step(c, { up: true });
    const cpu = (n: number) => new CpuController(() => n).frame(c, 1);
    expect(cpu(0.2).special).toBe(true);
    c.fighters[1].cooldown = 1;
    expect(cpu(0.2)).toMatchObject({ punch: true, special: false });
    c.resetPositions();
    c.fighters[1].x = c.fighters[0].x + 100;
    step(c, { special: true });
    expect(cpu(0.2)).toMatchObject({ down: true, block: false });
    expect(cpu(0.5)).toMatchObject({ down: false, block: true });
  });
});

describe("Secuencias de la simulación", () => {
  it("recorre los dibujos activos de Melody durante acciones reales de ambos jugadores", () => {
    const seen = new Set<string>();
    const record = (
      left: Partial<InputFrame>,
      right: Partial<InputFrame> = {},
    ) => {
      const c = duel(110);
      const since = [0, 0];
      for (let t = 0; t < 70; t++) {
        const previous = c.fighters.map((f) => f.pose);
        step(c, left, right);
        c.fighters.forEach((f, i) => {
          if (previous[i] !== f.pose) since[i] = t;
          seen.add(sequenceFrame(f, c.fighters[1 - i], t - since[i]));
        });
      }
    };
    record({});
    record({ left: true });
    record({ block: true });
    record({ grab: true });
    for (const posture of [{}, { down: true }, { up: true }]) {
      record(posture);
      for (const attack of ["punch", "kick", "special"])
        record({ ...posture, [attack]: true });
    }
    const unusedWalkDrawings = new Set(["walk-1", "walk-2", "walk-6"]);
    const activeDrawings = sequenceRegions
      .map(({ key }) => key)
      .filter((key) => !unusedWalkDrawings.has(key));
    expect(seen).toEqual(new Set(activeDrawings));
  });

  it("el puño extiende la mano solo durante los cuatro pasos de contacto", () => {
    const c = duel();
    const frames = Array.from({ length: 23 }, () => {
      const frame = step(c, { punch: true });
      return [frame, attackPhase(c.fighters[0])];
    });
    expect(frames.slice(0, 6).map(([key]) => key)).toEqual([
      "punch-1",
      "punch-1",
      "punch-1",
      "punch-2",
      "punch-2",
      "punch-2",
    ]);
    expect(frames.slice(6, 10)).toEqual(Array(4).fill(["punch-3", "active"]));
    expect(new Set(frames.slice(10, -1).map(([key]) => key))).toEqual(
      new Set(["punch-4", "punch-5"]),
    );
    expect(frames.at(-1)?.[1]).toBeNull();
  });

  it("un agarre fallido o interrumpido no representa un lanzamiento", () => {
    for (const distance of [100, 180]) {
      const c = duel(distance);
      for (let t = 0; t < 32; t++) {
        const frame = step(
          c,
          { grab: t === 0 },
          { grab: t === 7 && distance === 100 },
        );
        expect(frame).not.toBe("grab-4");
      }
      expect(c.fighters[1].hp).toBe(100);
    }
  });
});
