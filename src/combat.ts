import {
  pulseHeight,
  pulseDistance,
  rushFrames,
  rushSpeed,
  techniqueMove,
  type MatchCharacters,
  type Technique,
} from "./techniques";

export const COMBAT_TICKS_PER_SECOND = 60;
export const jumpGravity = 0.38;
export const DEFAULT_ROUND_DURATION = 60;
export const ROUND_DURATIONS = [
  null,
  DEFAULT_ROUND_DURATION,
  120,
  180,
] as const;
export type RoundDuration = (typeof ROUND_DURATIONS)[number];

export type Action =
  | "left"
  | "right"
  | "up"
  | "down"
  | "punch"
  | "kick"
  | "special"
  | "grab"
  | "block";
export type InputFrame = Record<Action, boolean>;
export const idle = (): InputFrame => ({
  left: false,
  right: false,
  up: false,
  down: false,
  punch: false,
  kick: false,
  special: false,
  grab: false,
  block: false,
});
export type Pose =
  "idle" | "walk" | "jump" | "crouch" | "attack" | "block" | "hurt" | "fall";
export interface FighterDefinition {
  id: string;
  name: string;
  title: string;
  color: number;
  light: number;
  skin: number;
  hair: number;
  animations: Record<Pose, string>;
}
const animations = {
  idle: "guard",
  walk: "stride",
  jump: "leap",
  crouch: "duck",
  attack: "strike",
  block: "guardHigh",
  hurt: "recoil",
  fall: "knockdown",
};
export const fighters: FighterDefinition[] = [
  {
    id: "sebastian",
    name: "SEBASTIAN",
    title: "Tinta y determinación",
    color: 0x69c6ba,
    light: 0xc3ead6,
    skin: 0xaf795d,
    hair: 0x182c39,
    animations,
  },
];
export type AttackType = "high" | "mid" | "low" | "overhead" | "unblockable";
export type Stance = "standing" | "crouching";
export type AttackContext = Stance | "airborne";
export const guardCompatibility: Record<AttackType, readonly Stance[]> = {
  high: ["standing"],
  mid: ["standing", "crouching"],
  low: ["crouching"],
  overhead: ["standing"],
  unblockable: [],
};
export interface Move {
  technique?: Technique;
  attackType: AttackType;
  contactHeight: number;
  chipDamage: number;
  guardStunFrames: number;
  chipCanKO: boolean;
  damage: number;
  startup: number;
  active: number;
  recovery: number;
  reach: number;
  hitStun: number;
  /** Optional shorter continuation window; never extends hit stun. */
  comboWindowFrames?: number;
  push: number;
  cooldown: number;
}
export interface MoveDefinition extends Move {
  variants: Record<AttackContext, Partial<Move>>;
}
export type MoveSetDefinition = Record<
  "punch" | "kick" | "special" | "grab",
  MoveDefinition
>;
export function resolveMove(
  definition: MoveDefinition,
  context: AttackContext,
): Move {
  const { variants, ...base } = definition;
  return { ...base, ...variants[context] };
}
export const moves: MoveSetDefinition = {
  punch: {
    attackType: "high",
    contactHeight: 155,
    chipDamage: 0,
    guardStunFrames: 8,
    chipCanKO: false,
    variants: {
      standing: {},
      crouching: { attackType: "mid", contactHeight: 90 },
      airborne: { attackType: "overhead", contactHeight: 155 },
    },
    damage: 7,
    startup: 6,
    active: 4,
    recovery: 13,
    reach: 84,
    hitStun: 30,
    push: 7,
    cooldown: 0,
  },
  kick: {
    attackType: "mid",
    contactHeight: 135,
    chipDamage: 0,
    guardStunFrames: 12,
    chipCanKO: false,
    variants: {
      standing: {},
      crouching: { attackType: "low", contactHeight: 90 },
      airborne: { attackType: "overhead", contactHeight: 135 },
    },
    damage: 11,
    startup: 11,
    active: 5,
    recovery: 19,
    reach: 114,
    hitStun: 44,
    push: 12,
    cooldown: 0,
  },
  special: {
    attackType: "mid",
    contactHeight: 135,
    chipDamage: 2,
    guardStunFrames: 18,
    chipCanKO: false,
    variants: {
      standing: {},
      crouching: { attackType: "low", contactHeight: 90 },
      airborne: { attackType: "overhead", contactHeight: 155 },
    },
    damage: 18,
    startup: 17,
    active: 7,
    recovery: 30,
    reach: 120,
    hitStun: 26,
    push: 22,
    cooldown: 180,
  },
  grab: {
    attackType: "unblockable",
    contactHeight: 135,
    chipDamage: 0,
    guardStunFrames: 0,
    chipCanKO: true,
    variants: { standing: {}, crouching: {}, airborne: {} },
    damage: 16,
    startup: 6,
    active: 3,
    recovery: 20,
    reach: 110,
    hitStun: 80,
    push: 0,
    cooldown: 0,
  },
};
// Keep the original opening distance while widening the simulated arena.
const fighterScale = 0.85;
const halfArena = 320 / fighterScale;
// Widest guard extends 83 units from its pivot, plus outline and rounding.
const travel = halfArena - 85;
export const combatSpace = {
  fighterScale,
  minX: 320 - travel,
  maxX: 320 + travel,
  startX: [320 - 140 / fighterScale, 320 + 140 / fighterScale] as const,
  separation: 100,
  bodyHalfWidth: 30,
  standingHeight: 210,
  crouchingHeight: 144,
  punchHeight: 155,
  kickHeight: 135,
  lowHeight: 90,
};
export function hitHeight(f: Fighter): number {
  const a = f.attack;
  return a?.launchHeight !== undefined
    ? pulseHeight(a.launchHeight, a.frame - a.move.startup)
    : f.y + (a?.move.contactHeight ?? combatSpace.punchHeight);
}
export interface Fighter {
  x: number;
  y: number;
  vy: number;
  hp: number;
  facing: 1 | -1;
  pose: Pose;
  cooldown: number;
  hitStun: number;
  guardStun: number;
  stance: Stance;
  attack: null | {
    id: number;
    kind: keyof MoveSetDefinition;
    frame: number;
    hit: boolean;
    coalBlocked?: boolean;
    launchHeight?: number;
    crouched: boolean;
    move: Move;
  };
  previous: InputFrame;
  grabbedBy: number | null;
  throwFlight: null | { attacker: number; attackId: number; vx: number };
  landingRecovery: number;
  escapeFrames: number;
}
export interface ComboState {
  id: number;
  defender: number;
  hits: number;
  remaining: number;
  active: boolean;
  displayHits: number;
  displayFrames: number;
}
export const comboDisplayFrames = 60;
const makeCombo = (defender: number): ComboState => ({
  id: 0,
  defender,
  hits: 0,
  remaining: 0,
  active: false,
  displayHits: 0,
  displayFrames: 0,
});

export interface Hit {
  attacker: number;
  defender: number;
  attackId: number;
  attackKind: keyof MoveSetDefinition;
  x: number;
  y: number;
  blocked: boolean;
  special: boolean;
}
/** Guard is input-driven even during guard stun; presentation never decides defense. */
export function guardFor(
  f: Fighter,
  input: InputFrame,
  hitStunned = f.hitStun > 0,
): Stance | null {
  if (
    f.hp <= 0 ||
    f.y > 0 ||
    f.vy > 0 ||
    f.attack ||
    hitStunned ||
    !input.block
  )
    return null;
  return input.down ? "crouching" : "standing";
}
export function canBlock(type: AttackType, guard: Stance | null): boolean {
  return guard !== null && guardCompatibility[type].includes(guard);
}
export function resolveContact(move: Move, hp: number, guard: Stance | null) {
  const blocked = canBlock(move.attackType, guard);
  const minimum = blocked && !move.chipCanKO && hp > 0 ? 1 : 0;
  return {
    blocked,
    hp: Math.max(minimum, hp - (blocked ? move.chipDamage : move.damage)),
    hitStun: blocked ? 0 : move.hitStun,
    guardStun: blocked ? move.guardStunFrames : 0,
    push: blocked ? move.push / 2 : move.push,
  };
}
const makeFighter = (x: number, facing: 1 | -1): Fighter => ({
  x,
  y: 0,
  vy: 0,
  hp: 100,
  facing,
  pose: "idle",
  cooldown: 0,
  hitStun: 0,
  guardStun: 0,
  stance: "standing",
  attack: null,
  previous: idle(),
  grabbedBy: null,
  throwFlight: null,
  landingRecovery: 0,
  escapeFrames: 0,
});
export class Combat {
  fighters: [Fighter, Fighter] = [
    makeFighter(combatSpace.startX[0], 1),
    makeFighter(combatSpace.startX[1], -1),
  ];
  wins = [0, 0];
  ticks: number | null;
  /** Elapsed simulation steps, including in practice and untimed matches. */
  elapsedTicks = 0;
  private readonly roundTicks: number | null;
  phase: "fight" | "round" | "over" = "fight";
  transition = 0;
  round = 1;
  roundWinner = -1;
  message = "";
  hits: Hit[] = [];
  combos: [ComboState, ComboState] = [makeCombo(1), makeCombo(0)];
  private nextAttackId = 1;
  private nextComboId = 1;
  private grab: null | {
    attacker: number;
    defender: number;
    attackId: number;
    remaining: number;
  } = null;

  clearCombos() {
    this.combos = [makeCombo(1), makeCombo(0)];
  }
  private endCombo(i: number) {
    const combo = this.combos[i];
    if (!combo.active) return;
    combo.active = false;
    combo.remaining = 0;
    if (combo.hits >= 2) combo.displayFrames = comboDisplayFrames;
  }
  private registerComboHit(i: number, move: Move, continues: boolean) {
    const combo = this.combos[i];
    if (!continues) {
      this.endCombo(i);
      combo.id = this.nextComboId++;
      combo.defender = 1 - i;
      combo.hits = 0;
    }
    combo.active = true;
    combo.hits++;
    combo.remaining = Math.max(
      0,
      Math.min(move.hitStun, move.comboWindowFrames ?? move.hitStun),
    );
    if (combo.hits >= 2) {
      combo.displayHits = combo.hits;
      combo.displayFrames = 0;
    }
  }
  constructor(
    public practice = false,
    public moveSet: MoveSetDefinition = moves,
    public readonly characters?: MatchCharacters,
    roundDuration: RoundDuration = DEFAULT_ROUND_DURATION,
  ) {
    this.roundTicks =
      roundDuration === null ? null : roundDuration * COMBAT_TICKS_PER_SECOND;
    this.ticks = this.roundTicks;
  }
  resetPositions() {
    this.elapsedTicks = 0;
    this.grab = null;
    this.clearCombos();
    this.fighters = [
      makeFighter(combatSpace.startX[0], 1),
      makeFighter(combatSpace.startX[1], -1),
    ];
    this.ticks = this.roundTicks;
    this.phase = "fight";
    this.hits = [];
    this.transition = 0;
  }
  step(inputs: [InputFrame, InputFrame]) {
    this.elapsedTicks++;
    this.hits = [];
    for (const combo of this.combos) {
      if (combo.displayFrames > 0 && --combo.displayFrames === 0)
        combo.displayHits = 0;
    }
    if (this.phase !== "fight") {
      if (this.phase === "round" && --this.transition <= 0) {
        this.resetPositions();
        if (this.roundWinner >= 0) this.round++;
      }
      return;
    }
    if (this.grab) {
      const { attacker, defender, remaining } = this.grab;
      const victim = this.fighters[defender];
      if (remaining > 4 && inputs[defender].grab && !victim.previous.grab) {
        const source = this.fighters[attacker];
        source.attack = null;
        victim.grabbedBy = null;
        source.hitStun = victim.hitStun = 0;
        source.escapeFrames = victim.escapeFrames = 10;
        // The provisional grab in the counter never dealt damage.
        const combo = this.combos[attacker];
        combo.hits--;
        combo.displayHits = combo.hits >= 2 ? combo.hits : 0;
        this.endCombo(attacker);
        this.grab = null;
      }
    }
    if (this.grab) {
      const hold = this.grab;
      const attacker = this.fighters[hold.attacker];
      const defender = this.fighters[hold.defender];
      defender.x = Math.max(
        combatSpace.minX,
        Math.min(
          combatSpace.maxX,
          attacker.x + attacker.facing * combatSpace.separation,
        ),
      );
      if (--hold.remaining === 0) {
        defender.grabbedBy = null;
        defender.throwFlight = {
          attacker: hold.attacker,
          attackId: hold.attackId,
          vx: attacker.facing * 3,
        };
        defender.vy = 8.5;
        defender.pose = "fall";
        this.grab = null;
      }
    }
    const wasStunned = this.fighters.map((f) => f.hitStun > 0);
    // Eligibility belongs to the start of the tick, just like guard eligibility.
    const continues = this.combos.map(
      (combo, i) =>
        combo.active &&
        combo.defender === 1 - i &&
        combo.remaining > 0 &&
        wasStunned[1 - i] &&
        this.fighters[1 - i].hp > 0,
    );
    this.combos.forEach((combo, i) => {
      if (!continues[i]) this.endCombo(i);
      if (combo.active) combo.remaining--;
    });
    for (let i = 0; i < 2; i++) {
      const f = this.fighters[i],
        opponent = this.fighters[1 - i],
        input = inputs[i];
      f.cooldown = Math.max(0, f.cooldown - 1);
      if (!f.attack && f.hitStun === 0) f.facing = opponent.x >= f.x ? 1 : -1;
      if (f.hp <= 0) {
        f.pose = "fall";
        f.hitStun = f.guardStun = 0;
        f.stance = "standing";
        f.attack = null;
        f.previous = { ...input };
        continue;
      }
      if (f.grabbedBy !== null) {
        f.pose = "hurt";
        f.previous = { ...input };
        continue;
      }
      if (f.escapeFrames > 0) {
        f.escapeFrames--;
        f.stance = "standing";
        f.pose = f.escapeFrames ? "block" : "idle";
        f.x = Math.max(
          combatSpace.minX,
          Math.min(combatSpace.maxX, f.x - f.facing * 3),
        );
        f.previous = { ...input };
        continue;
      }
      if (f.throwFlight) {
        f.x = Math.max(
          combatSpace.minX,
          Math.min(combatSpace.maxX, f.x + f.throwFlight.vx),
        );
        f.y = Math.max(0, f.y + f.vy);
        f.vy -= jumpGravity;
        f.pose = "fall";
        if (f.y === 0) {
          const flight = f.throwFlight;
          f.throwFlight = null;
          f.vy = 0;
          f.hp = Math.max(0, f.hp - this.moveSet.grab.damage);
          f.hitStun = f.hp === 0 ? 0 : 12;
          f.landingRecovery = f.hp === 0 ? 0 : 12;
          this.endCombo(flight.attacker);
          this.hits.push({
            attacker: flight.attacker,
            defender: i,
            attackId: flight.attackId,
            attackKind: "grab",
            x: f.x,
            y: 0,
            blocked: false,
            special: false,
          });
        }
        f.previous = { ...input };
        continue;
      }
      if (f.landingRecovery > 0) {
        f.landingRecovery--;
        f.hitStun = f.landingRecovery;
        f.pose = f.landingRecovery > 0 ? "fall" : "idle";
        f.previous = { ...input };
        continue;
      }
      if (this.grab?.attacker === i) {
        f.previous = { ...input };
        continue;
      }
      if (f.hitStun > 0) {
        f.hitStun--;
      } else if (f.guardStun > 0) {
        f.guardStun--;
        f.stance = input.down ? "crouching" : "standing";
        f.pose = "block";
      } else if (!f.attack) {
        f.stance = input.down && f.y === 0 ? "crouching" : "standing";
        f.pose =
          f.y > 0
            ? "jump"
            : input.block
              ? "block"
              : input.down
                ? "crouch"
                : "idle";
        if (input.up && !f.previous.up && f.y === 0) {
          f.vy = 7.6;
          f.stance = "standing";
          f.pose = "jump";
        }
        if (!input.down || f.y > 0) {
          const d = Number(input.right) - Number(input.left);
          f.x += d * (f.y > 0 ? 16 / 3 : 3);
          if (d && f.y === 0 && !input.block) f.pose = "walk";
        }
        for (const kind of ["grab", "special", "kick", "punch"] as const) {
          if (!input[kind] || f.previous[kind]) continue;
          if (
            kind === "grab" &&
            (f.y > 0 || f.vy > 0 || f.stance !== "standing")
          )
            continue;
          const context: AttackContext =
            f.y > 0 || f.vy > 0 ? "airborne" : f.stance;
          const move = techniqueMove(
            this.characters?.[i],
            kind,
            context,
            input,
            f.facing,
            resolveMove(this.moveSet[kind], context),
          );
          if (move.cooldown === 0 || f.cooldown === 0) {
            f.attack = {
              id: this.nextAttackId++,
              kind,
              frame: 0,
              hit: false,
              crouched: context === "crouching",
              move,
            };
            f.pose = "attack";
            if (move.cooldown > 0) f.cooldown = move.cooldown;
            break;
          }
        }
      }
      if (f.y > 0 || f.vy > 0) {
        f.y = Math.max(0, f.y + f.vy);
        f.vy -= jumpGravity;
        if (f.y === 0) f.vy = 0;
      }
      f.x = Math.max(combatSpace.minX, Math.min(combatSpace.maxX, f.x));
      f.previous = { ...input };
    }
    const [a, b] = this.fighters;
    // Both rushes use the same pre-movement gap, even in a mirror match.
    const rushing = this.fighters.map(
      ({ attack }) =>
        attack?.move.technique === "rush" &&
        attack.frame >= attack.move.startup - rushFrames &&
        attack.frame < attack.move.startup,
    );
    const gap = Math.max(0, Math.abs(b.x - a.x) - combatSpace.separation);
    const stride = Math.min(rushSpeed, gap / (rushing.every(Boolean) ? 2 : 1));
    this.fighters.forEach((f, i) => {
      if (rushing[i] && (this.fighters[1 - i].x - f.x) * f.facing > 0)
        f.x += f.facing * stride;
    });
    if (
      Math.abs(a.x - b.x) < combatSpace.separation &&
      a.y === 0 &&
      b.y === 0
    ) {
      const [left, right] = a.x <= b.x ? [a, b] : [b, a];
      const push = (combatSpace.separation - (right.x - left.x)) / 2;
      left.x = Math.max(
        combatSpace.minX,
        Math.min(combatSpace.maxX - combatSpace.separation, left.x - push),
      );
      right.x = Math.max(
        left.x + combatSpace.separation,
        Math.min(combatSpace.maxX, right.x + push),
      );
    }
    // Collect both contacts before applying damage so simultaneous hits are symmetric.
    // Snapshot eligibility before advancing attacks: neither player may guard on
    // their last recovery/hit-stun tick due to iteration order.
    const guards = this.fighters.map((f, i) =>
      guardFor(f, inputs[i], wasStunned[i]),
    );
    const grabCandidates: number[] = [];
    const contacts: {
      i: number;
      result: ReturnType<typeof resolveContact>;
      special: boolean;
      hitY: number;
      attackId: number;
      attackKind: keyof MoveSetDefinition;
      move: Move;
    }[] = [];
    this.fighters.forEach((f, i) => {
      const attack = f.attack;
      if (!attack || wasStunned[i]) return;
      const move = attack.move,
        target = this.fighters[1 - i];
      const pulse = move.technique === "pulse";
      if (pulse && attack.frame === move.startup)
        attack.launchHeight = f.y + move.contactHeight;
      const attackY = hitHeight(f);
      const distance = (target.x - f.x) * f.facing;
      const inReach = pulse
        ? Math.abs(distance - pulseDistance(attack.frame - move.startup)) <=
          combatSpace.bodyHalfWidth
        : distance <= move.reach + combatSpace.bodyHalfWidth;
      const targetHeight =
        target.stance === "crouching"
          ? combatSpace.crouchingHeight
          : combatSpace.standingHeight;
      if (
        !attack.hit &&
        !(
          move.technique === "coal" &&
          move.attackType === "overhead" &&
          f.y === 0
        ) &&
        attack.frame >= move.startup &&
        attack.frame < move.startup + move.active &&
        distance > 0 &&
        inReach &&
        attackY >= target.y - 5 &&
        attackY <= target.y + targetHeight &&
        target.grabbedBy === null &&
        !target.throwFlight &&
        target.landingRecovery === 0
      ) {
        if (attack.kind === "grab") {
          if (
            f.y === 0 &&
            f.vy === 0 &&
            target.y === 0 &&
            target.vy === 0 &&
            !target.throwFlight &&
            target.grabbedBy === null &&
            Math.abs(target.x - f.x) <= move.reach
          )
            grabCandidates.push(i);
        } else
          contacts.push({
            i,
            result: resolveContact(move, target.hp, guards[1 - i]),
            special: attack.kind === "special",
            hitY: attackY,
            attackId: attack.id,
            attackKind: attack.kind,
            move,
          });
        if (attack.kind !== "grab") attack.hit = true;
      }
      attack.frame++;
      if (attack.frame >= move.startup + move.active + move.recovery) {
        f.attack = null;
        if (f.y > 0) {
          f.pose = "jump";
        } else {
          f.stance = inputs[i].down ? "crouching" : "standing";
          f.pose = inputs[i].down ? "crouch" : "idle";
        }
      }
    });
    for (const {
      i,
      result,
      special,
      hitY,
      attackId,
      attackKind,
      move,
    } of contacts) {
      const f = this.fighters[i],
        t = this.fighters[1 - i];
      const { blocked } = result;
      if (move.technique === "coal" && f.attack) f.attack.coalBlocked = blocked;
      if (!blocked) this.registerComboHit(i, move, continues[i]);
      t.hp = result.hp;
      t.hitStun = result.hitStun;
      t.guardStun = blocked ? Math.max(t.guardStun, result.guardStun) : 0;
      t.pose = t.hp === 0 ? "fall" : blocked ? "block" : "hurt";
      if (t.hp === 0) {
        t.hitStun = t.guardStun = 0;
        t.stance = "standing";
      }
      t.attack = null;
      const contactX = t.x - f.facing * combatSpace.bodyHalfWidth;
      t.x = Math.max(
        combatSpace.minX,
        Math.min(combatSpace.maxX, t.x + f.facing * result.push),
      );
      this.hits.push({
        attacker: i,
        defender: 1 - i,
        attackId,
        attackKind,
        x: contactX,
        y: hitY,
        blocked,
        special,
      });
    }
    if (
      this.grab &&
      (this.fighters[this.grab.attacker].hitStun > 0 ||
        this.fighters[this.grab.attacker].hp === 0)
    ) {
      const defender = this.fighters[this.grab.defender];
      defender.grabbedBy = null;
      defender.hitStun = 0;
      defender.pose = "idle";
      this.endCombo(this.grab.attacker);
      this.grab = null;
    }
    if (grabCandidates.length === 2) {
      for (const i of grabCandidates) this.fighters[i].attack!.hit = true;
    } else if (grabCandidates.length === 1) {
      const i = grabCandidates[0];
      const attacker = this.fighters[i];
      const defender = this.fighters[1 - i];
      if (
        attacker.hp > 0 &&
        attacker.hitStun === 0 &&
        !contacts.some(
          (contact) => contact.i === 1 - i && !contact.result.blocked,
        )
      ) {
        attacker.attack!.hit = true;
        this.registerComboHit(i, attacker.attack!.move, continues[i]);
        defender.attack = null;
        defender.guardStun = 0;
        defender.hitStun = 80;
        defender.grabbedBy = i;
        defender.throwFlight = null;
        defender.landingRecovery = 0;
        defender.pose = "hurt";
        this.grab = {
          attacker: i,
          defender: 1 - i,
          attackId: attacker.attack!.id,
          remaining: 10,
        };
      }
    }
    // Resolve interruptions only after both contacts have been credited.
    this.combos.forEach((combo, i) => {
      if (
        combo.remaining <= 0 ||
        this.fighters[1 - i].hitStun === 0 ||
        this.fighters.some((f) => f.hp === 0) ||
        contacts.some(
          (contact) => contact.i === 1 - i && !contact.result.blocked,
        )
      ) {
        this.endCombo(i);
      }
    });
    if (this.practice) {
      this.fighters.forEach((f) => {
        if (f.hp === 0) {
          f.hp = 100;
          f.hitStun = f.guardStun = 0;
          f.stance = "standing";
          f.attack = null;
          f.pose = "idle";
        }
      });
      return;
    }
    if (this.ticks !== null) this.ticks = Math.max(0, this.ticks - 1);
    if (a.hp === 0 || b.hp === 0 || this.ticks === 0) {
      this.combos.forEach((_, i) => this.endCombo(i));
      const winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
      this.roundWinner = winner;
      if (winner >= 0) this.wins[winner]++;
      this.message =
        winner < 0 ? "EMPATE · REPETIMOS" : `JUGADOR ${winner + 1} GANA`;
      this.phase = this.wins.some((w) => w === 2) ? "over" : "round";
      this.transition = 150;
    }
  }
}
