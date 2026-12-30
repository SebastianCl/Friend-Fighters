import { expect, it } from "vitest";
import { Combat, idle, moves } from "../src/combat";
import { CpuController } from "../src/cpu-controller";
import { sequenceFrame, sequenceRegions } from "../src/fighter-sequence";

function duel(distance = 130) {
  const c = new Combat(false, moves, ["vanessa", "vanessa"]);
  c.fighters[0].x = 150;
  c.fighters[1].x = 150 + distance;
  return c;
}

it("el combate espejo alcanza los dibujos activos de Vanessa con los tiempos reales", () => {
  const seen = new Set<string>();
  for (const stance of [{}, { down: true }, { up: true }]) {
    for (const action of [
      {},
      { left: true },
      { block: true },
      { grab: true },
      { punch: true },
      { kick: true },
      { special: true },
    ]) {
      const c = duel(100);
      const age = [0, 0];
      for (let t = 0; t < 70; t++) {
        const previous = c.fighters.map((f) => f.pose);
        c.step([{ ...idle(), ...stance, ...action }, idle()]);
        c.fighters.forEach((f, i) => {
          age[i] = previous[i] === f.pose ? age[i] + 1 : 0;
          seen.add(sequenceFrame(f, c.fighters[1 - i], age[i]));
        });
      }
    }
  }
  const unusedWalkDrawings = new Set(["walk-1", "walk-2", "walk-6"]);
  const activeDrawings = sequenceRegions
    .map(({ key }) => key)
    .filter((key) => !unusedWalkDrawings.has(key));
  expect(seen).toEqual(new Set(activeDrawings));
});

for (const side of [0, 1]) {
  for (const [variant, range, startup, pose, high, low] of [
    ["standing", 170, 18, "special-4", 98, 98],
    ["low", 150, 17, "low-special-3", 82, 98],
    ["air", 144, 12, "air-special-3", 98, 82],
  ] as const) {
    it("Pata de carbón " + variant + " desde P" + (side + 1), () => {
      for (const [distance, block, down, hp] of [
        [range, false, false, 82],
        [range + 1, false, false, 100],
        [range, true, false, high],
        [range, true, true, low],
      ] as const) {
        const c = duel(distance);
        const f = c.fighters[side],
          rival = c.fighters[1 - side];
        if (variant === "air") {
          f.y = 78;
          f.vy = -0.38;
        }
        const hits = [];
        for (let t = 0; t < 60; t++) {
          const attack = {
            ...idle(),
            special: t === 0,
            down: variant === "low",
          };
          const defense = { ...idle(), block, down };
          c.step(side ? [defense, attack] : [attack, defense]);
          if (c.hits.length) hits.push(t);
          if (t === startup) expect(sequenceFrame(f, rival, t)).toBe(pose);
        }
        expect(hits).toEqual(hp === 100 ? [] : [startup]);
        expect(rival.hp).toBe(hp);
      }
    });
  }
}

it("el talón aéreo no golpea una vez en el suelo", () => {
  const c = duel();
  const [f, rival] = c.fighters;
  f.y = 10;
  f.vy = -3;
  for (let i = 0; i < 18; i++)
    c.step([{ ...idle(), special: i === 0 }, idle()]);
  expect(rival.hp).toBe(100);
  expect(sequenceFrame(f, rival, 17)).toBe("crouch-1");
});

it("la CPU elige barrido contra guardia alta y calcula el descenso antes de patear", () => {
  const c = duel();
  const [f, rival] = c.fighters;
  const choose = () => new CpuController(() => 0.35).frame(c, 0);
  rival.pose = "block";
  expect(choose()).toMatchObject({ down: true, special: true });
  rival.stance = "crouching";
  f.y = 78;
  f.vy = -0.38;
  expect(choose().special).toBe(true);
  f.cooldown = 1;
  expect(choose().special).toBe(false);
  f.cooldown = 0;
  f.y = 15;
  expect(choose().special).toBe(false);
  f.y = 0;
  rival.y = 68;
  expect(choose().special).toBe(false);
});
