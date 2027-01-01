import {
  COMBAT_TICKS_PER_SECOND,
  Combat,
  DEFAULT_ROUND_DURATION,
  type RoundDuration,
} from "./combat";
import { CpuController } from "./cpu-controller";
import type { CharacterId } from "./techniques";
import type { Tournament, TournamentParticipant } from "./tournament";

export const tournamentPlayerId = "PLAYER";

export function createTournamentParticipants<T extends string>(
  playerCharacter: T,
  availableCharacters: readonly T[],
): TournamentParticipant<T>[] {
  const playerIndex = availableCharacters.indexOf(playerCharacter);
  if (playerIndex < 0) {
    throw new Error(
      "The selected character must exist in the character catalog.",
    );
  }

  return [
    { id: tournamentPlayerId, character: playerCharacter },
    ...Array.from({ length: 3 }, (_, index) => ({
      id: `CPU ${index + 1}`,
      character:
        availableCharacters[
          (playerIndex + index + 1) % availableCharacters.length
        ],
    })),
  ];
}

export function advanceCpuMatches(
  tournament: Tournament<CharacterId>,
  roundDuration: RoundDuration,
  random = Math.random,
) {
  let match = tournament.getCurrentMatch();
  while (
    match &&
    match.participants.every(({ id }) => id !== tournamentPlayerId)
  ) {
    const [first, second] = match.participants;
    // Automatic matches must finish even with unlimited time or repeated ties.
    const duration = roundDuration ?? DEFAULT_ROUND_DURATION;
    const combat = new Combat(
      false,
      undefined,
      [first.character, second.character],
      duration,
    );
    const left = new CpuController(random);
    const right = new CpuController(random);
    const stepLimit = (duration + 3) * COMBAT_TICKS_PER_SECOND * 5;
    for (let step = 0; step < stepLimit && combat.phase !== "over"; step++) {
      combat.step([left.frame(combat, 0), right.frame(combat, 1)]);
    }
    const advantage =
      combat.wins[0] - combat.wins[1] ||
      combat.fighters[0].hp - combat.fighters[1].hp;
    const winner =
      advantage === 0
        ? random() < 0.5
          ? first
          : second
        : advantage > 0
          ? first
          : second;
    tournament.recordWinner(winner.id);
    match = tournament.getCurrentMatch();
  }
}
