import { describe, expect, it } from "vitest";
import { pickNeighbor, type NavigationRect } from "../src/menu-navigation";

const rect = (
  left: number,
  top: number,
  width: number,
  height: number,
): NavigationRect => ({ left, top, width, height });

describe("navegación espacial de menús", () => {
  // Layout of the tournament selection: a wide VOLVER button with CREAR TORNEO
  // beside it and a row of compact stage cards right above both.
  const back = rect(264, 739, 448, 46);
  const confirm = rect(728, 739, 448, 46);
  const stageCards = [
    rect(376, 657, 256, 52),
    rect(640, 657, 256, 52),
    rect(904, 657, 256, 52),
  ];
  const candidates = [
    { rect: confirm, item: "confirm" },
    ...stageCards.map((r, i) => ({ rect: r, item: `stage-${i}` })),
  ];

  it("prefiere el botón de la misma fila aunque una tarjeta cercana esté más arriba", () => {
    expect(pickNeighbor(back, candidates, "right")).toBe("confirm");
  });

  it("sube a la tarjeta más cercana en la misma columna", () => {
    expect(pickNeighbor(back, candidates, "up")).toBe("stage-0");
    expect(pickNeighbor(confirm, candidates, "up")).toBe("stage-2");
  });

  it("vuelve a candidatos desalineados cuando no hay nada en la fila", () => {
    const only = [{ rect: stageCards[1], item: "stage-1" }];
    expect(pickNeighbor(back, only, "right")).toBe("stage-1");
  });

  it("ignora candidatos que no están en la dirección pedida", () => {
    expect(pickNeighbor(confirm, [{ rect: back, item: "back" }], "right")).toBe(
      null,
    );
    expect(pickNeighbor(confirm, [{ rect: back, item: "back" }], "left")).toBe(
      "back",
    );
  });
});
