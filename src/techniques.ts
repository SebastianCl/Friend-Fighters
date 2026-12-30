import type {
  AttackContext,
  InputFrame,
  Move,
  MoveSetDefinition,
} from "./combat";

export type CharacterId = keyof typeof signatures;
export type MatchCharacters =
  | readonly [CharacterId, CharacterId]
  | readonly [CharacterId, CharacterId, CharacterId, CharacterId];
export type Technique =
  "pulse" | "rush" | "cyclone" | "bloom" | "coal" | "intercept" | "axe";

export const signatures = {
  sebastian: {
    technique: "pulse",
    name: "Pulso de tinta",
    hint: "Proyectil de largo alcance",
  },
  rata: {
    technique: "rush",
    name: "Rayo fugaz",
    hint: "Avanza y golpea de cerca",
  },
  mariana: {
    technique: "cyclone",
    name: "Ciclón rosa",
    hint: "Salida de velocista y patada que aleja al rival",
  },
  melody: {
    technique: "bloom",
    name: "Flor ascendente",
    hint: "Palma alta que intercepta saltos cercanos",
  },
  vanessa: {
    technique: "coal",
    name: "Pata de carbón",
    hint: "Talonazo de media distancia, vulnerable al fallar",
  },
} as const;

export const rushFrames = 6;
export const rushSpeed = 14;
const pulseStart = 72;
const pulseSpeed = 12;
const pulseFrames = 20;

// At close range the pulse leaves the hands. At distance it skims the floor
// so a timed jump can clear it, including its last active frame.
export function pulseHeight(launch: number, activeFrame: number) {
  const t = Math.max(0, Math.min(1, (activeFrame - 3) / 12));
  return launch + (44 - launch) * t * t * (3 - 2 * t);
}
export function pulseDistance(activeFrame: number) {
  return pulseStart + activeFrame * pulseSpeed;
}

// Damage, chip, guard type and recharge come from the shared special in each stance.
export const coalDive = {
  startup: 12,
  active: 5,
  recovery: 30,
  reach: 114,
  contactHeight: 85,
};
const profiles = {
  coal: { startup: 18, active: 5, recovery: 33, reach: 140 },
  pulse: {
    startup: 16,
    active: pulseFrames,
    recovery: 23,
    reach: pulseDistance(pulseFrames - 1),
  },
  rush: { startup: 14, active: 6, recovery: 33, reach: 110 },
  cyclone: { startup: 11, active: 13, recovery: 27, reach: 132, push: 42 },
  bloom: {
    startup: 8,
    active: 8,
    recovery: 30,
    reach: 105,
    attackType: "high",
    contactHeight: 192,
  },
  intercept: {
    startup: 5,
    active: 7,
    recovery: 23,
    reach: 96,
    contactHeight: 192,
    attackType: "high",
    damage: 9,
    hitStun: 21,
    push: 24,
  },
  axe: {
    startup: 19,
    active: 5,
    recovery: 24,
    reach: 111,
    contactHeight: 132,
    attackType: "overhead",
    damage: 13,
    hitStun: 24,
    push: 20,
  },
} satisfies Record<Technique, Partial<Move>>;

export function techniqueMove(
  character: CharacterId | undefined,
  kind: keyof MoveSetDefinition,
  stance: AttackContext,
  input: InputFrame,
  facing: number,
  base: Move,
): Move {
  const direction = (Number(input.right) - Number(input.left)) * facing;
  let technique: Technique | undefined;
  if (kind === "special" && character)
    technique = signatures[character].technique;
  if (stance === "standing") {
    if (kind === "punch" && direction < 0) technique = "intercept";
    if (kind === "kick" && direction > 0) technique = "axe";
  }
  if (!technique) return base;
  if (technique === "coal" && stance !== "standing")
    return { ...base, ...(stance === "airborne" ? coalDive : {}), technique };
  if (technique === "bloom" && stance !== "standing")
    return { ...base, technique };
  return { ...base, ...profiles[technique], technique };
}

export function specialReach(character: CharacterId) {
  const key = signatures[character].technique;
  return profiles[key].reach + (key === "rush" ? rushFrames * rushSpeed : 0);
}
