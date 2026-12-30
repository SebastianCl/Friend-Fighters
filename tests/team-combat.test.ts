import { describe, expect, it } from "vitest";
import { Combat, idle, moves, type Action } from "../src/combat";
import { CpuController } from "../src/cpu-controller";

function teams() {
  return new Combat(false, undefined, [
    "sebastian",
    "mariana",
    "rata",
    "vanessa",
  ]);
}

function position(combat: Combat, xs: number[]) {
  combat.fighters.forEach((fighter, i) => (fighter.x = xs[i]));
}

function advance(
  combat: Combat,
  frames: number,
  actions: Partial<Record<number, Action>> = {},
) {
  const hits = [];
  for (let tick = 0; tick < frames; tick++) {
    combat.step(
      combat.fighters.map((_, i) => {
        const action = actions[i];
        return tick === 0 && action ? { ...idle(), [action]: true } : idle();
      }),
    );
    hits.push(...combat.hits);
  }
  return hits;
}

describe("combate 2 contra 2", () => {
  it.each(["punch", "kick", "special", "grab"] as const)(
    "ignora %s al alcanzar solamente a un aliado",
    (action) => {
      const combat = teams();
      position(combat, [60, 160, 480, 580]);
      const ally = combat.fighters[1];
      expect(advance(combat, 70, { 0: action })).toEqual([]);
      expect(ally).toMatchObject({
        x: 160,
        hp: 100,
        hitStun: 0,
        guardStun: 0,
        grabbedBy: null,
      });
      expect(combat.combos[0].hits).toBe(0);
    },
  );

  it("el puño alcanza al rival aunque delante haya un aliado dentro del golpe", () => {
    const combat = teams();
    position(combat, [170, 220, 270, 560]);
    const ally = combat.fighters[1];
    ally.y = 30;
    expect(advance(combat, 12, { 0: "punch" })).toMatchObject([
      { attacker: 0, defender: 2 },
    ]);
    expect(ally).toMatchObject({ x: 220, hp: 100, hitStun: 0 });
    expect(combat.fighters[2].hp).toBe(100 - moves.punch.damage);
    expect(combat.combos[0].defender).toBe(2);
  });

  it("el proyectil atraviesa a un aliado y alcanza al rival", () => {
    const combat = teams();
    position(combat, [60, 160, 260, 580]);
    expect(advance(combat, 38, { 0: "special" })).toMatchObject([
      { attacker: 0, defender: 2 },
    ]);
    expect(combat.fighters[1].hp).toBe(100);
    expect(combat.fighters[2].hp).toBeLessThan(100);
  });

  it("acumula dos impactos simultáneos en un defensor", () => {
    const combat = teams();
    position(combat, [180, 380, 280, 580]);
    expect(advance(combat, 10, { 0: "punch", 1: "punch" })).toMatchObject([
      { attacker: 0, defender: 2 },
      { attacker: 1, defender: 2 },
    ]);
    expect(combat.fighters[2].hp).toBe(100 - 2 * moves.punch.damage);
  });

  it("permite dos agarres independientes y atribuye el daño al atacante correcto", () => {
    const combat = teams();
    position(combat, [100, 500, 200, 400]);
    const hits = advance(combat, 80, { 0: "grab", 1: "grab" });
    expect(hits).toMatchObject([
      { attacker: 0, defender: 2, attackKind: "grab" },
      { attacker: 1, defender: 3, attackKind: "grab" },
    ]);
    expect(combat.fighters.map(({ hp }) => hp)).toEqual([
      100,
      100,
      100 - moves.grab.damage,
      100 - moves.grab.damage,
    ]);
  });

  it("continúa tras un KO y solo termina cuando cae todo un equipo", () => {
    const combat = teams();
    position(combat, [170, 65, 270, 560]);
    combat.fighters[2].hp = moves.punch.damage;
    advance(combat, 10, { 0: "punch" });
    expect(combat.fighters[2].hp).toBe(0);
    expect(combat.phase).toBe("fight");

    advance(combat, 30);
    combat.fighters[0].x = combat.fighters[3].x - 100;
    combat.fighters[3].hp = moves.punch.damage;
    advance(combat, 10, { 0: "punch" });
    expect(combat.phase).toBe("round");
    expect(combat.wins).toEqual([1, 0]);
    expect(combat.message).toBe("EQUIPO 1 GANA");
    advance(combat, 150);
    expect(combat.fighters.map(({ hp }) => hp)).toEqual([100, 100, 100, 100]);
    expect(combat.round).toBe(2);
  });

  it.each([
    [30, 0],
    [40, -1],
    [50, 1],
  ])(
    "compara salud total al agotarse el tiempo con ambos equipos en pie",
    (lastHealth, winner) => {
      const combat = teams();
      [80, 0, 40, lastHealth].forEach((hp, i) => (combat.fighters[i].hp = hp));
      combat.ticks = 1;
      advance(combat, 1);
      expect(combat.roundWinner).toBe(winner);
      expect(combat.phase).toBe("round");
    },
  );

  it("orienta la CPU hacia un rival activo en vez de un aliado o un rival por KO", () => {
    const combat = teams();
    position(combat, [320, 200, 210, 560]);
    combat.fighters[2].hp = 0;
    const cpu = new CpuController(() => 0.9);
    expect(cpu.frame(combat, 0)).toMatchObject({ left: false, right: true });
  });
});
