import type { Fighter } from "./combat";
import type { AnimationRegion } from "./animation";
import layout from "./sequence-layout.json" with { type: "json" };

type Action = keyof typeof layout.actions;
export type SequenceKey = `${Action}-${number}`;

// The atlas exporter walks this same manifest in order, one row-major cell per drawing.
export const sequenceRegions: AnimationRegion[] = Object.entries(layout.actions)
  .flatMap(([action, count]) =>
    Array.from(
      { length: count },
      (_, index) => `${action}-${index + 1}` as SequenceKey,
    ),
  )
  .map((key, index) => ({
    key,
    sheet: "motion",
    x: (index % layout.columns) * layout.width,
    y: Math.floor(index / layout.columns) * layout.height,
    width: layout.width,
    height: layout.height,
    anchorX: layout.pivotX,
    anchorY: layout.pivotY,
    referenceHeight: layout.referenceHeight,
  }));

// Each tuple divides the authored drawings into wind-up, contact and recovery.
// Stretch drawings over simulation phases, never the other way around.
const phases = {
  punch: [2, 1, 2],
  kick: [2, 2, 2],
  special: [2, 3, 2],
  "low-punch": [1, 1, 1],
  "low-kick": [1, 1, 1],
  "low-special": [2, 1, 2],
  "air-punch": [1, 1, 1],
  "air-kick": [1, 1, 1],
  "air-special": [2, 1, 2],
} as const;

// Use the weight transfer, passing step and heel strike. The high knee
// and wide guard drawings interrupt the grounded stride when looped.
const forwardWalk = ["walk-4", "walk-5", "walk-3"] as const;
const backwardWalk = ["walk-4", "walk-3", "walk-5"] as const;
const walkPoseTicks = 7;

export function sequenceFrame(
  f: Fighter,
  opponent: Fighter | undefined,
  age: number,
): SequenceKey {
  if (f.hp === 0 && age < 7) return age < 3 ? "hurt-1" : "hurt-2";
  if (f.throwFlight || f.pose === "fall" || f.hp === 0)
    return f.throwFlight ||
      (f.landingRecovery === 0 && age < (f.hp === 0 ? 13 : 6))
      ? "fall-1"
      : "fall-2";
  if (f.pose === "hurt" || f.grabbedBy !== null)
    return age < 6 ? "hurt-1" : "hurt-2";
  if (f.pose === "block")
    return f.stance === "crouching" ? "crouch-1" : "block-1";
  const a = f.attack;
  if (a) {
    const t = Math.max(0, a.frame - 1);
    const { startup, active, recovery } = a.move;
    if (a.kind === "grab") {
      if (opponent?.grabbedBy != null)
        return t < startup + 5 ? "grab-2" : "grab-3";
      if (opponent?.throwFlight?.attackId === a.id) return "grab-4";
      return t < startup + active ? "grab-1" : "guard-1";
    }
    const coal = a.move.technique === "coal";
    if (coal && a.move.attackType === "overhead" && f.y === 0)
      return t < startup + active + 10 ? "crouch-1" : "guard-1";
    const prefix = f.y > 0 ? "air-" : a.crouched ? "low-" : "";
    const action = `${prefix}${a.kind}` as const;
    const [wind, hit, back] =
      coal && action === "special" ? [3, 1, 3] : phases[action];
    const frame =
      t < startup
        ? Math.floor((t * wind) / startup)
        : t < startup + active
          ? wind + Math.floor(((t - startup) * hit) / active)
          : wind +
            hit +
            Math.min(
              back - 1,
              Math.floor(((t - startup - active) * back) / recovery),
            );
    return `${action}-${frame + 1}`;
  }
  if (f.y > 0)
    return f.vy > 4
      ? "jump-1"
      : f.vy > 0
        ? "jump-2"
        : f.vy > -4
          ? "jump-3"
          : "jump-4";
  if (f.pose === "walk") {
    const direction = Number(f.previous.right) - Number(f.previous.left);
    const stride = direction * f.facing < 0 ? backwardWalk : forwardWalk;
    return stride[Math.floor(age / walkPoseTicks) % stride.length];
  }
  if (f.pose === "crouch") return "crouch-1";
  return `guard-${(Math.floor(age / 12) % layout.actions.guard) + 1}`;
}

export const sequenceSize = {
  width: layout.width * layout.columns,
  height: layout.height * Math.ceil(sequenceRegions.length / layout.columns),
};
