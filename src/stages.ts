/** Stage catalog: pure data shared by the menus, the renderer and the tests. */
export type StageId =
  | "neon-street"
  | "tropical-slide"
  | "club-fase-ii"
  | "finca-vane";

export interface StageDefinition {
  id: StageId;
  name: string;
  title: string;
  background: string;
  width: number;
  height: number;
  groundY: number;
}

export const stages: readonly StageDefinition[] = [
  {
    id: "neon-street",
    name: "DISTRITO NEÓN",
    title: "La calle nocturna de siempre",
    background: "/art/visual-v1/neon-street.png",
    width: 1280,
    height: 720,
    groundY: 612,
  },
  {
    id: "tropical-slide",
    name: "RESBALÍN TROPICAL",
    title: "Lona mojada bajo las palmeras",
    background: "/art/stages/tropical-slide.webp",
    width: 1280,
    height: 720,
    groundY: 612,
  },
  {
    id: "club-fase-ii",
    name: "FASE II",
    title: "Pista de baile entre luces",
    background: "/art/stages/club-fase-ii.webp",
    width: 1280,
    height: 720,
    groundY: 612,
  },
  {
    id: "finca-vane",
    name: "FINCA VANE",
    title: "Piscina entre montañas",
    background: "/art/stages/finca-vane.webp",
    width: 1280,
    height: 720,
    groundY: 612,
  },
];

export const defaultStage: StageDefinition = stages[0];

export function isStageId(value: unknown): value is StageId {
  return stages.some((stage) => stage.id === value);
}

/** Unknown ids (old saves, typos) fall back to the default stage. */
export function stageById(id: unknown): StageDefinition {
  return stages.find((stage) => stage.id === id) ?? defaultStage;
}

export function stageBackgroundCss(stage: StageDefinition): string {
  return `url("${stage.background}")`;
}
