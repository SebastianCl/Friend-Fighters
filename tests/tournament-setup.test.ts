import { describe, expect, it } from "vitest";
import { createTournament } from "../src/tournament";
import {
  advanceCpuMatches,
  createTournamentParticipants,
} from "../src/tournament-setup";
import type { CharacterId } from "../src/techniques";

describe("participantes del torneo", () => {
  it("crea una plaza PLAYER y tres CPU rotando por todo el catálogo", () => {
    expect(
      createTournamentParticipants("sebastian", ["rata", "sebastian"]),
    ).toEqual([
      { id: "PLAYER", character: "sebastian" },
      { id: "CPU 1", character: "rata" },
      { id: "CPU 2", character: "sebastian" },
      { id: "CPU 3", character: "rata" },
    ]);
  });

  it("usa personajes nuevos del catálogo sin cambiar la generación de CPU", () => {
    const catalog = ["rata", "sebastian", "new-fighter-a", "new-fighter-b"];
    const participants = createTournamentParticipants("new-fighter-a", catalog);

    expect(participants).toEqual([
      { id: "PLAYER", character: "new-fighter-a" },
      { id: "CPU 1", character: "new-fighter-b" },
      { id: "CPU 2", character: "rata" },
      { id: "CPU 3", character: "sebastian" },
    ]);
  });

  it("repite el único personaje disponible para completar las plazas", () => {
    expect(
      createTournamentParticipants("only-fighter", ["only-fighter"]),
    ).toEqual([
      { id: "PLAYER", character: "only-fighter" },
      { id: "CPU 1", character: "only-fighter" },
      { id: "CPU 2", character: "only-fighter" },
      { id: "CPU 3", character: "only-fighter" },
    ]);
  });

  it("rechaza una selección que no existe en el catálogo", () => {
    expect(() =>
      createTournamentParticipants("missing", ["rata", "sebastian"]),
    ).toThrow(/character catalog/);
  });
});

describe("cuadro de torneo para un jugador", () => {
  function soloTournament() {
    return createTournament(
      createTournamentParticipants<CharacterId>("sebastian", [
        "sebastian",
        "rata",
        "melody",
        "vanessa",
      ]),
    );
  }

  it("resuelve la semifinal entre CPU y se detiene en la final del jugador", () => {
    const tournament = soloTournament();
    advanceCpuMatches(tournament, 60, () => 0.4);
    expect(tournament.getCurrentMatch()?.id).toBe("1-1");
    tournament.recordWinner("PLAYER");
    advanceCpuMatches(tournament, 60, () => 0.4);
    const cpuWinner = tournament.rounds[0][1].winnerId;
    expect(["CPU 2", "CPU 3"]).toContain(cpuWinner);
    expect(
      tournament.getCurrentMatch()?.participants.map(({ id }) => id),
    ).toEqual(["PLAYER", cpuWinner]);
    expect(tournament.getChampion()).toBeNull();
  });

  it("corona a una CPU tras la eliminación del jugador incluso sin tiempo", () => {
    const tournament = soloTournament();
    tournament.recordWinner("CPU 1");
    advanceCpuMatches(tournament, null, () => 0.6);
    const champion = tournament.getChampion();
    expect(["CPU 1", "CPU 2", "CPU 3"]).toContain(champion?.id);
    expect(tournament.rounds[1][0].winnerId).toBe(champion?.id);
    expect(tournament.getCurrentMatch()).toBeNull();
  });
});
