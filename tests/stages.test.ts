import { describe, expect, it } from "vitest";
import {
  defaultStage,
  isStageId,
  stageBackgroundCss,
  stageById,
  stages,
} from "../src/stages";
import { visualStage } from "../src/visual-assets";

describe("catálogo de escenarios", () => {
  it("conserva Distrito Neón como escenario por defecto", () => {
    expect(defaultStage.id).toBe("neon-street");
    expect(defaultStage.background).toBe("/art/visual-v1/neon-street.png");
    expect(visualStage.background).toBe(defaultStage.background);
    expect(visualStage.groundY).toBe(defaultStage.groundY);
  });

  it("ofrece cuatro escenarios con ids únicos y fondos propios", () => {
    const ids = stages.map((stage) => stage.id);
    expect(ids).toEqual([
      "neon-street",
      "tropical-slide",
      "club-fase-ii",
      "finca-vane",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(stages.map((stage) => stage.background)).size).toBe(
      stages.length,
    );
    for (const stage of stages) {
      expect(stage.width).toBe(1280);
      expect(stage.height).toBe(720);
      expect(stage.groundY).toBe(612);
      expect(stage.name).not.toBe("");
    }
  });

  it("resuelve ids guardados y vuelve al escenario por defecto si no existen", () => {
    expect(stageById("club-fase-ii").name).toBe("FASE II");
    expect(stageById("finca-vane").name).toBe("FINCA VANE");
    expect(isStageId("finca-vane")).toBe(true);
    expect(stageById("desconocido")).toBe(defaultStage);
    expect(stageById(null)).toBe(defaultStage);
    expect(isStageId("tropical-slide")).toBe(true);
    expect(isStageId("neon-street-01")).toBe(false);
  });

  it("genera el valor CSS del fondo", () => {
    expect(stageBackgroundCss(stageById("tropical-slide"))).toBe(
      'url("/art/stages/tropical-slide.webp")',
    );
  });
});
