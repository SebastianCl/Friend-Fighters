import { combatSpace } from "./combat";

// Project the simulation around x=320. Atlas effects use two pixels per unit.
const scale = combatSpace.fighterScale;
const unit = 2 * scale;
const width = 1280;
const offsetX = width / 2 - 320 * unit;
export const presentation = {
  width,
  height: 720,
  groundY: 650,
  scale,
  unit,
  offsetX,
  fighterHeight: 210 * unit,
};
