import { defaultStage } from "./stages";
import {
  animationRegions,
  type AnimationKey,
  type AnimationRegion,
} from "./animation";

export type CharacterId = "laura" | "sebastian" | "rata" | "mariana";
export type VisualSheetKey = AnimationRegion["sheet"];

/** Visual-only contract. Coordinates are source pixels, independent of combat units. */
export interface VisualCharacterAsset {
  id: CharacterId;
  name: string;
  title: string;
  sprite: string;
  portrait: string;
  sheets: Record<VisualSheetKey, string>;
  regions: readonly AnimationRegion[];
  sourceSize: { width: number; height: number };
  visibleBounds: { left: number; top: number; right: number; bottom: number };
  /** Ground anchor in the untrimmed texture. Kept stable for future animation frames. */
  groundAnchor: { x: number; y: number };
  displayHeight: number;
  facing: "right" | "left";
}
const grabRegions = (
  width: number,
  height: number,
  referenceHeight: number,
): AnimationRegion[] =>
  (["grab-reach", "grab-hold", "grab-throw"] as const).map((key, i) => {
    const x = Math.round((width * i) / 3);
    const nextX = Math.round((width * (i + 1)) / 3);
    return {
      key,
      sheet: "grab",
      x,
      y: 0,
      width: nextX - x,
      height,
      anchorX: Math.round((nextX - x) / 2),
      referenceHeight,
    };
  });

const lauraAtlas = "/art/characters/laura/atlas.png";
export const lauraRegions: readonly AnimationRegion[] = [
  ...animationRegions,
  ...(["grab-reach", "grab-hold", "grab-throw"] as const).map(
    (key, i): AnimationRegion => {
      const boundaries = [0, 700, 1300, 1942];
      return {
        key,
        sheet: "grab",
        x: boundaries[i],
        y: 0,
        width: boundaries[i + 1] - boundaries[i],
        height: 809,
        anchorX: Math.round((boundaries[i + 1] - boundaries[i]) / 2),
        referenceHeight: 650,
      };
    },
  ),
];

export const visualFighter: VisualCharacterAsset = {
  id: "laura",
  name: "LAURA",
  title: "La primera contendiente",
  sprite: "/art/characters/laura/guard.png",
  portrait: "/art/characters/laura/portrait.png",
  sheets: {
    guard: lauraAtlas,
    breathe: lauraAtlas,
    motion: lauraAtlas,
    air: lauraAtlas,
    grab: "/art/characters/laura/grab-sheet.png",
  },
  regions: lauraRegions,
  sourceSize: { width: 300, height: 320 },
  visibleBounds: { left: 63, top: 31, right: 238, bottom: 310 },
  groundAnchor: { x: 150, y: 310 },
  displayHeight: 420,
  facing: "right",
};

const sebastianAtlas = "/art/characters/sebastian/animation-atlas.png";
const sebastianRegion = (
  key: AnimationKey,
  sheet: VisualSheetKey,
  x: number,
  y: number,
  width: number,
  height: number,
  rightPadding = 8,
): AnimationRegion => ({
  key,
  sheet,
  x: x - 8,
  y: y - 8,
  width: width + 8 + rightPadding,
  height: height + 16,
  anchorX: Math.round((width + 8 + rightPadding) / 2),
  referenceHeight: 263,
});

/** Regions follow the generated figures instead of assuming a uniform grid. */
export const sebastianRegions: readonly AnimationRegion[] = [
  sebastianRegion("guard", "guard", 57, 25, 166, 263),
  sebastianRegion("breathe", "breathe", 312, 25, 164, 262),
  sebastianRegion("walk-a", "motion", 568, 25, 162, 262),
  sebastianRegion("walk-b", "motion", 812, 25, 181, 261),
  sebastianRegion("rise", "motion", 48, 303, 183, 235),
  sebastianRegion("land", "motion", 299, 367, 211, 201),
  sebastianRegion("crouch", "motion", 567, 386, 153, 182),
  sebastianRegion("block", "motion", 813, 304, 172, 265),
  sebastianRegion("hurt", "motion", 63, 583, 160, 255),
  sebastianRegion("fall", "motion", 263, 757, 275, 67),
  sebastianRegion("punch-wind", "motion", 555, 589, 183, 249),
  sebastianRegion("punch-hit", "motion", 777, 589, 229, 249),
  sebastianRegion("kick-wind", "motion", 66, 853, 136, 239),
  sebastianRegion("kick-hit", "motion", 282, 853, 245, 239, 7),
  sebastianRegion("low-punch", "motion", 534, 920, 229, 172),
  sebastianRegion("low-kick", "motion", 779, 949, 236, 143),
  sebastianRegion("special-wind", "motion", 42, 1108, 185, 233),
  sebastianRegion("special-hit", "motion", 280, 1110, 200, 228),
  sebastianRegion("air-punch", "air", 566, 1105, 180, 200),
  sebastianRegion("air-kick", "air", 801, 1107, 201, 191),
  sebastianRegion("low-special", "air", 37, 1360, 194, 160),
];

const rataAtlas = "/art/characters/rata/animation-atlas.png";
const rataRegion = (
  key: AnimationKey,
  sheet: VisualSheetKey,
  x: number,
  y: number,
  width: number,
  height: number,
  rightPadding = 8,
): AnimationRegion => ({
  key,
  sheet,
  x: x - 8,
  y: y - 8,
  width: width + 8 + rightPadding,
  height: height + 16,
  anchorX: Math.round((width + 8 + rightPadding) / 2),
  referenceHeight: 263,
});

/** Regions follow Rata's supplied transparent atlas instead of a uniform grid. */
export const rataRegions: readonly AnimationRegion[] = [
  rataRegion("guard", "guard", 41, 21, 170, 263),
  rataRegion("breathe", "breathe", 301, 22, 171, 263),
  rataRegion("walk-a", "motion", 568, 20, 175, 268),
  rataRegion("walk-b", "motion", 813, 21, 188, 264, 3),
  rataRegion("rise", "motion", 39, 305, 177, 243),
  rataRegion("land", "motion", 295, 377, 213, 199),
  rataRegion("crouch", "motion", 562, 395, 160, 182),
  rataRegion("block", "motion", 814, 309, 178, 268),
  rataRegion("hurt", "motion", 45, 589, 159, 250),
  rataRegion("fall", "motion", 267, 766, 259, 67),
  rataRegion("punch-wind", "motion", 551, 596, 185, 244),
  rataRegion("punch-hit", "motion", 781, 597, 223, 243),
  rataRegion("kick-wind", "motion", 54, 854, 132, 247),
  rataRegion("kick-hit", "motion", 280, 855, 228, 246),
  rataRegion("low-punch", "motion", 533, 924, 217, 173),
  rataRegion("low-kick", "motion", 775, 954, 242, 145, 7),
  rataRegion("special-wind", "motion", 26, 1112, 181, 231),
  rataRegion("special-hit", "motion", 268, 1117, 200, 226),
  rataRegion("air-punch", "air", 562, 1114, 173, 190),
  rataRegion("air-kick", "air", 799, 1111, 207, 191, 8),
  rataRegion("low-special", "air", 24, 1362, 193, 162),
];

const marianaAtlas = "/art/characters/mariana/animation-atlas.png";
const marianaRegion = (
  key: AnimationKey,
  sheet: VisualSheetKey,
  x: number,
  y: number,
  width: number,
  height: number,
): AnimationRegion => ({
  key,
  sheet,
  x,
  y,
  width,
  height,
  anchorX: Math.round(width / 2),
  referenceHeight: 289,
});

/** Each pose occupies an isolated 320px cell in the rebuilt production atlas. */
export const marianaRegions: readonly AnimationRegion[] = [
  marianaRegion("guard", "guard", 0, 0, 320, 320),
  marianaRegion("breathe", "breathe", 320, 0, 320, 320),
  marianaRegion("walk-a", "motion", 640, 0, 320, 320),
  marianaRegion("walk-b", "motion", 960, 0, 320, 320),
  marianaRegion("rise", "motion", 0, 320, 320, 320),
  marianaRegion("land", "motion", 320, 320, 320, 320),
  marianaRegion("crouch", "motion", 640, 320, 320, 320),
  marianaRegion("block", "motion", 960, 320, 320, 320),
  marianaRegion("hurt", "motion", 0, 640, 320, 320),
  marianaRegion("fall", "motion", 320, 640, 320, 320),
  marianaRegion("punch-wind", "motion", 640, 640, 320, 320),
  marianaRegion("punch-hit", "motion", 960, 640, 320, 320),
  marianaRegion("kick-wind", "motion", 0, 960, 320, 320),
  marianaRegion("kick-hit", "motion", 320, 960, 320, 320),
  marianaRegion("low-punch", "motion", 640, 960, 320, 320),
  marianaRegion("low-kick", "motion", 960, 960, 320, 320),
  marianaRegion("special-wind", "motion", 0, 1280, 320, 320),
  marianaRegion("special-hit", "motion", 320, 1280, 320, 320),
  marianaRegion("air-punch", "air", 640, 1280, 320, 320),
  marianaRegion("air-kick", "air", 960, 1280, 320, 320),
  marianaRegion("low-special", "air", 0, 1600, 320, 320),
];

export const visualCharacters: readonly VisualCharacterAsset[] = [
  visualFighter,
  {
    id: "sebastian",
    name: "SEBASTIAN",
    title: "Tinta y determinación",
    sprite: sebastianAtlas,
    portrait: "/art/characters/sebastian/portrait.png",
    sheets: {
      guard: sebastianAtlas,
      breathe: sebastianAtlas,
      motion: sebastianAtlas,
      air: sebastianAtlas,
      grab: "/art/throws/sebastian.png",
    },
    regions: [...sebastianRegions, ...grabRegions(2400, 800, 700)],
    sourceSize: { width: 1024, height: 1536 },
    visibleBounds: { left: 57, top: 25, right: 223, bottom: 288 },
    groundAnchor: { x: 140, y: 288 },
    displayHeight: 420,
    facing: "right",
  },
  {
    id: "rata",
    name: "RATA",
    title: "Rápida y astuta",
    sprite: rataAtlas,
    portrait: "/art/characters/rata/avatar.png",
    sheets: {
      guard: rataAtlas,
      breathe: rataAtlas,
      motion: rataAtlas,
      air: rataAtlas,
      grab: "/art/throws/rata.png",
    },
    regions: [...rataRegions, ...grabRegions(2400, 800, 700)],
    sourceSize: { width: 1024, height: 1536 },
    visibleBounds: { left: 41, top: 21, right: 211, bottom: 284 },
    groundAnchor: { x: 126, y: 284 },
    displayHeight: 420,
    facing: "right",
  },
  {
    id: "mariana",
    name: "MARIANA",
    title: "Fuerza serena",
    sprite: marianaAtlas,
    portrait: "/art/characters/mariana/avatar.png",
    sheets: {
      guard: marianaAtlas,
      breathe: marianaAtlas,
      motion: marianaAtlas,
      air: marianaAtlas,
      grab: "/art/throws/mariana.png",
    },
    regions: [...marianaRegions, ...grabRegions(2400, 800, 700)],
    sourceSize: { width: 1280, height: 1920 },
    visibleBounds: { left: 54, top: 21, right: 266, bottom: 310 },
    groundAnchor: { x: 160, y: 310 },
    displayHeight: 420,
    facing: "right",
  },
];

export function visualCharacter(id: CharacterId): VisualCharacterAsset {
  return visualCharacters.find((character) => character.id === id)!;
}
/** Default stage used by the visual preview; the fight stage is chosen in the menu. */
export const visualStage = {
  id: defaultStage.id,
  name: "Distrito Neón",
  background: defaultStage.background,
  reference: "/art/characters/laura/source-sheet.jpg",
  width: defaultStage.width,
  height: defaultStage.height,
  groundY: defaultStage.groundY,
} as const;
