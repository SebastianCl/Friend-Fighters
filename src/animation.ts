import { type Fighter } from "./combat";
import type { SequenceKey } from "./fighter-sequence";
export type AnimationKey =
  | "guard"
  | "breathe"
  | "walk-a"
  | "walk-b"
  | "rise"
  | "land"
  | "crouch"
  | "block"
  | "hurt"
  | "fall"
  | "punch-wind"
  | "punch-hit"
  | "kick-wind"
  | "kick-hit"
  | "low-punch"
  | "low-kick"
  | "special-wind"
  | "special-hit"
  | "air-punch"
  | "air-kick"
  | "low-special"
  | "grab-reach"
  | "grab-hold"
  | "grab-throw";
export interface AnimationRegion {
  key: AnimationKey | SequenceKey;
  sheet: "motion" | "air" | "guard" | "breathe" | "grab";
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY?: number;
  referenceHeight: number;
}
export function attackPhase(
  f: Fighter,
): "startup" | "active" | "recovery" | null {
  if (!f.attack) return null;
  const elapsed = Math.max(0, f.attack.frame - 1),
    move = f.attack.move;
  return elapsed < move.startup
    ? "startup"
    : elapsed < move.startup + move.active
      ? "active"
      : "recovery";
}
/** Fixed simulation ticks drive all poses. Pausing freezes both motion and animation. */
export function animationFor(
  f: Fighter,
  tick: number,
  poseAge = 100,
): AnimationKey {
  if (f.hp === 0) return poseAge < 7 ? "hurt" : "fall";
  if (f.pose === "block") return f.stance === "crouching" ? "crouch" : "block";
  if (f.grabbedBy !== null) return "hurt";
  if (f.throwFlight) return "fall";
  if (f.pose === "fall") return "fall";
  if (f.pose === "hurt") return "hurt";
  if (f.attack?.kind === "grab")
    return f.attack.hit
      ? f.attack.frame < f.attack.move.startup + 10
        ? "grab-hold"
        : "grab-throw"
      : "grab-reach";
  if (f.attack) {
    const phase = attackPhase(f),
      kind = f.attack.kind;
    const contact =
      phase === "active" ||
      (phase === "recovery" &&
        f.attack.frame < f.attack.move.startup + f.attack.move.active + 5);
    const technique = f.attack.move.technique;
    if (technique === "intercept")
      return contact ? "punch-hit" : phase === "startup" ? "crouch" : "guard";
    if (technique === "axe")
      return contact ? "kick-hit" : phase === "startup" ? "kick-wind" : "guard";
    if (technique === "rush" || technique === "cyclone") {
      if (phase === "recovery" && !contact)
        return f.y > 0 ? "land" : f.attack.crouched ? "crouch" : "guard";
      if (!contact) {
        if (f.y > 0) return "rise";
        if (f.attack.crouched) return "crouch";
        if (technique === "rush") return "punch-wind";
        return f.attack.frame > f.attack.move.startup - 3
          ? "kick-wind"
          : "special-wind";
      }
      if (technique === "rush")
        return f.y > 0
          ? "air-punch"
          : f.attack.crouched
            ? "low-punch"
            : "punch-hit";
      if (f.attack.crouched) return "low-kick";
      if (f.y > 0) return "air-kick";
      return phase === "active" ? "kick-hit" : "kick-wind";
    }
    if (f.y > 0)
      return contact
        ? kind === "kick"
          ? "air-kick"
          : kind === "special"
            ? "special-hit"
            : "air-punch"
        : f.vy > 0
          ? "rise"
          : "land";
    if (f.attack.crouched)
      return contact
        ? kind === "punch"
          ? "low-punch"
          : kind === "kick"
            ? "low-kick"
            : "low-special"
        : "crouch";
    if (contact)
      return kind === "punch"
        ? "punch-hit"
        : kind === "kick"
          ? "kick-hit"
          : "special-hit";
    if (
      phase === "recovery" &&
      f.attack.frame > f.attack.move.startup + f.attack.move.active + 10
    )
      return "guard";
    return kind === "punch"
      ? "punch-wind"
      : kind === "kick"
        ? "kick-wind"
        : "special-wind";
  }
  if (f.y > 0) return f.vy > 0 ? "rise" : "land";
  if (f.pose === "walk")
    return Math.floor(tick / 9) % 2 === 0 ? "walk-a" : "walk-b";
  if (f.pose === "crouch") return "crouch";
  return Math.floor(tick / 40) % 2 === 0 ? "guard" : "breathe";
}
