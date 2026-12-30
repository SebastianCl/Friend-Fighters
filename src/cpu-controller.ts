import { coalDive, specialReach, rushFrames, rushSpeed } from "./techniques";
import type { CombatState } from "./combat-state";
import {
  combatSpace,
  idle,
  jumpGravity,
  moves,
  nearestOpponent,
  type InputFrame,
} from "./combat";

/** Chooses inputs for an existing fighter; combat rules remain in Combat.step. */
export class CpuController {
  private ticksUntilDecision = 0;
  private held = idle();
  private pulse: Partial<InputFrame> = {};

  constructor(private readonly random: () => number = Math.random) {}

  reset() {
    this.ticksUntilDecision = 0;
    this.held = idle();
    this.pulse = {};
  }

  frame(combat: CombatState, index: number): InputFrame {
    if (combat.phase !== "fight" || combat.fighters[index].hp <= 0) {
      this.reset();
      return idle();
    }
    if (this.ticksUntilDecision === 0) {
      this.decide(combat, index);
      this.ticksUntilDecision = 12 + Math.floor(this.random() * 9);
    }
    this.ticksUntilDecision--;
    const frame = { ...this.held, ...this.pulse };
    this.pulse = {};
    return frame;
  }

  private decide(combat: CombatState, index: number) {
    const self = combat.fighters[index];
    const opponent = nearestOpponent(combat.fighters, combat.teams, index);
    this.held = idle();
    this.pulse = {};
    if (!opponent) return;
    const distance = Math.abs(opponent.x - self.x);
    const direction = opponent.x >= self.x ? 1 : -1;
    const toward = direction > 0 ? "right" : "left";
    const away = direction > 0 ? "left" : "right";
    if (
      self.hp <= 0 ||
      self.hitStun > 0 ||
      self.guardStun > 0 ||
      self.escapeFrames > 0 ||
      self.attack ||
      self.grabbedBy !== null ||
      self.throwFlight ||
      self.landingRecovery > 0
    )
      return;

    const threat = opponent.attack;
    if (
      threat &&
      !threat.hit &&
      distance <=
        threat.move.reach +
          combatSpace.bodyHalfWidth +
          25 +
          (threat.move.technique === "rush" ? rushFrames * rushSpeed : 0) &&
      this.random() < 0.55
    ) {
      if (threat.move.attackType === "unblockable") {
        this.held[away] = true;
        if (self.y === 0 && this.random() < 0.6) this.pulse.up = true;
      } else if (threat.move.attackType === "high" && this.random() < 0.35) {
        this.held.down = true;
      } else {
        this.held.block = true;
        this.held.down = threat.move.attackType === "low";
      }
      return;
    }

    const character = combat.characters?.[index];
    const vanessa = character === "vanessa";
    const range = character
      ? specialReach(character) + combatSpace.bodyHalfWidth
      : 145;
    if (
      character &&
      self.y === 0 &&
      opponent.y > 20 &&
      (distance < 123 ||
        (character === "melody" && self.cooldown === 0 && distance <= range)) &&
      this.random() < 0.55
    ) {
      if (character === "melody" && self.cooldown === 0) {
        this.pulse.special = true;
        return;
      }
      this.held[away] = true;
      this.pulse.punch = true;
      return;
    }
    if (
      vanessa &&
      self.cooldown === 0 &&
      opponent.y === 0 &&
      distance <= range
    ) {
      if (self.y > 0) {
        // Predict the descending heel at first contact including this tick.
        const ticks = coalDive.startup + 1;
        const height =
          self.y + ticks * self.vy - (jumpGravity * ticks * (ticks - 1)) / 2;
        if (
          self.vy <= 0 &&
          height > 0 &&
          height + coalDive.contactHeight <= combatSpace.crouchingHeight &&
          distance <= coalDive.reach + combatSpace.bodyHalfWidth &&
          this.random() < (opponent.stance === "crouching" ? 0.75 : 0.3)
        ) {
          this.pulse.special = true;
          return;
        }
      } else if (
        opponent.pose === "block" &&
        opponent.stance === "standing" &&
        distance <= moves.special.reach + combatSpace.bodyHalfWidth &&
        this.random() < 0.65
      ) {
        this.pulse.down = this.pulse.special = true;
        return;
      } else if (
        this.random() < (distance >= 145 || threat?.hit ? 0.55 : 0.16)
      ) {
        this.pulse.special = true;
        return;
      }
    }
    if (distance > 145) {
      if (
        !vanessa &&
        self.cooldown === 0 &&
        self.y === 0 &&
        distance <= range &&
        this.random() < 0.4
      ) {
        this.pulse.special = true;
        return;
      }
      this.held[toward] = true;
      if (distance < 225 && self.y === 0 && this.random() < 0.1)
        this.pulse.up = true;
      return;
    }
    if (distance < 112 && this.random() < 0.25) {
      this.held[away] = true;
      return;
    }
    if (self.y === 0 && distance > 115 && this.random() < 0.08) {
      this.pulse.up = true;
      return;
    }
    if (this.random() < 0.12) this.held.down = true;
    if (
      self.y === 0 &&
      self.stance === "standing" &&
      distance <= 110 &&
      opponent.y === 0 &&
      this.random() < 0.16
    ) {
      this.pulse.grab = true;
    } else if (
      !vanessa &&
      self.cooldown === 0 &&
      distance <= range &&
      this.random() < 0.16
    ) {
      this.pulse.special = true;
    } else if (distance <= 135 && this.random() < 0.6) {
      if (
        character &&
        opponent.stance === "crouching" &&
        self.y === 0 &&
        this.random() < 0.5
      ) {
        this.held.down = false;
        this.held[toward] = true;
      }
      this.pulse.kick = true;
    } else if (distance <= 112) {
      this.pulse.punch = true;
    } else {
      this.held[toward] = true;
    }
  }
}
