import { describe, it, expect } from "vitest";
import { Combat, idle, moves, type InputFrame } from "../src/combat";
import { signatures, specialReach, type CharacterId } from "../src/techniques";
import { animationFor } from "../src/animation";
import { CpuController } from "../src/cpu-controller";
import { MATCH_STEP_MS, MatchSession } from "../src/application/match-session";

const input = (fields: Partial<InputFrame> = {}) => ({ ...idle(), ...fields });
function duel(character: CharacterId, distance = 100) {
  const fight = new Combat(false, moves, [character, character]);
  fight.fighters[0].x = 100;
  fight.fighters[1].x = 100 + distance;
  return fight;
}
function run(
  c: Combat,
  ticks: number,
  first: Partial<InputFrame> = {},
  second: Partial<InputFrame> = {},
) {
  const hits = [];
  for (let i = 0; i < ticks; i++) {
    c.step([input(first), input(second)]);
    hits.push(...c.hits);
  }
  return hits;
}

for (const id of Object.keys(signatures) as CharacterId[]) {
  describe(id, () => {
    for (const attacker of [0, 1] as const) {
      it(
        "conserva el daño y la recarga desde la esquina " + (attacker + 1),
        () => {
          const c = duel(id);
          const buttons =
            attacker === 0 ? [{ special: true }, {}] : [{}, { special: true }];
          run(c, 1, ...buttons);
          const f = c.fighters[attacker];
          expect(f.attack?.move.technique).toBe(signatures[id].technique);
          expect(f.cooldown).toBe(180);
          expect(run(c, 70)).toHaveLength(1);
          expect(c.fighters[1 - attacker].hp).toBe(82);
          run(c, 1, ...buttons);
          expect(f.attack).toBeNull();
          run(c, 108);
          run(c, 1, ...buttons);
          expect(f.attack?.kind).toBe("special");
        },
      );
    }
    it("respeta el alcance anunciado y permite responder con la CPU", () => {
      const distance = specialReach(id) + 30;
      for (const extra of [0, 1]) {
        const c = duel(id, distance + extra);
        expect(new CpuController(() => 0.15).frame(c, 1).special).toBe(
          extra === 0,
        );
        expect(run(c, 60, { special: true }).length).toBe(extra === 0 ? 1 : 0);
      }
    });
    it("la guardia correcta recibe 2 sin KO y se conservan las variantes", () => {
      for (const down of [true, false]) {
        const c = duel(id);
        run(c, 1, { special: true, down });
        expect(c.fighters[0].attack?.move.attackType).toBe(
          down ? "low" : id === "melody" ? "high" : "mid",
        );
        expect(run(c, 60, {}, { block: true, down })).toMatchObject([
          { blocked: true },
        ]);
        expect(c.fighters[1].hp).toBe(98);
        c.resetPositions();
        run(c, 1, { special: true, up: true });
        expect(c.fighters[0].attack?.move.attackType).toBe("overhead");
      }
      const c = duel(id);
      c.fighters[1].hp = 1;
      run(c, 60, { special: true }, { block: true });
      expect(c.fighters[1].hp).toBe(1);
    });
    it("puño, patada y especial siguen encadenándose", () => {
      const c = duel(id);
      for (const kind of ["punch", "kick", "special"] as const) {
        run(c, 1, { [kind]: true });
        for (let tick = 0; tick < 65 && c.fighters[0].attack; tick++) run(c, 1);
      }
      expect(c.fighters[1].hp).toBe(64);
      expect(c.combos[0].hits).toBe(3);
    });
  });
}

it("el pulso viaja, se puede interrumpir y no acierta al saltarlo", () => {
  const c = duel("sebastian", 280);
  expect(run(c, 25, { special: true })).toHaveLength(0);
  expect(run(c, 12)).toHaveLength(1);
  const jumped = duel("sebastian", 280);
  run(jumped, 14, { special: true });
  run(jumped, 46, {}, { up: true });
  expect(jumped.fighters[1].hp).toBe(100);
  const early = duel("sebastian", 280);
  run(early, 50, { special: true }, { up: true });
  expect(early.fighters[1].hp).toBe(82);
  const interrupted = duel("sebastian");
  run(interrupted, 60, { special: true }, { punch: true });
  expect(interrupted.fighters.map((f) => f.hp)).toEqual([93, 100]);
});

it("dos embestidas simultáneas no intercambian lados", () => {
  const c = duel("rata", 200);
  const hits = run(c, 16, { special: true }, { special: true });
  expect(hits).toHaveLength(2);
  expect(c.fighters.map((f) => f.x)).toEqual([128, 272]);
});

it("el ciclón usa una patada y empuja más que el especial común", () => {
  const c = duel("mariana");
  run(c, 16, { special: true });
  expect(animationFor(c.fighters[0], 0)).toBe("kick-hit");
  expect(c.fighters[1].x).toBeGreaterThan(200 + moves.special.push);
});

it("atrás + puño intercepta un salto y falla contra rivales agachados", () => {
  const c = duel("rata");
  run(c, 10, {}, { up: true });
  run(c, 8, { left: true, punch: true });
  expect(c.fighters[1].hp).toBe(91);
  const low = duel("rata");
  run(low, 20, { left: true, punch: true }, { down: true });
  expect(low.fighters[1].hp).toBe(100);
});

it("adelante depende de la orientación y el hacha se bloquea de pie", () => {
  for (const down of [true, false]) {
    const c = duel("mariana");
    run(c, 21, { block: true, down }, { left: true, kick: true });
    expect(c.fighters[1].attack?.move.technique).toBe("axe");
    expect(c.fighters[0].hp).toBe(down ? 87 : 100);
  }
  const low = duel("rata");
  run(low, 1, { right: true, kick: true, down: true });
  expect(low.fighters[0].attack?.move.attackType).toBe("low");
});

it("la salida del agarre requiere una pulsación nueva en los primeros seis ticks", () => {
  for (const delay of [0, 5, 6]) {
    const c = duel("mariana");
    run(c, 7 + delay, { grab: true });
    const hits = run(c, 75, {}, { grab: true });
    expect(c.fighters[1].hp).toBe(delay < 6 ? 100 : 84);
    expect(hits.length).toBe(delay < 6 ? 0 : 1);
    expect(c.fighters[1].grabbedBy).toBeNull();
    expect(c.combos[0].hits).toBe(delay < 6 ? 0 : 1);
    expect(c.fighters[0].attack).toBeNull();
  }
});

it("la sesión conserva el poder seleccionado al pausar y reiniciar práctica", () => {
  const session = new MatchSession();
  session.start({
    characters: ["mariana", "sebastian"],
    practice: true,
    inputs: [() => input({ special: true }), idle],
  });
  session.advance(MATCH_STEP_MS);
  session.pause();
  session.advance(500);
  expect(session.combat.fighters[0].attack?.frame).toBe(1);
  session.resume();
  session.resetPractice();
  session.advance(MATCH_STEP_MS);
  expect(session.combat.fighters[0].attack?.move.technique).toBe("cyclone");
});
