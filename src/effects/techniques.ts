import type Phaser from "phaser";
import type { Fighter } from "../combat";
import type { SequenceKey } from "../fighter-sequence";
import type { AnimationKey } from "../animation";
import { pulseHeight, pulseDistance, rushFrames } from "../techniques";

type Graphics = Phaser.GameObjects.Graphics;

// Boot sole offsets from the atlas pivot, at combat scale, facing right.
const soles: Partial<
  Record<SequenceKey | AnimationKey, [number, number, number]>
> = {
  "special-1": [114, 7, 0],
  "special-2": [75, 167, 0.94],
  "special-3": [189, 237, 1.25],
  "special-4": [255, 281, 1.57],
  "special-5": [202, 240, 1.1],
  "low-special-1": [154, 8, 0],
  "low-special-2": [139, 25, 0.65],
  "low-special-3": [238, 119, 1.22],
  "low-special-4": [221, 8, 0.12],
  "air-special-1": [28, 96, 1.05],
  "air-special-2": [55, 112, 1.22],
  "air-special-3": [220, 108, 0.91],
  "air-special-4": [177, 58, 0.91],
};

function drawCoal(
  g: Graphics,
  f: Fighter,
  x: number,
  y: number,
  pose: SequenceKey | AnimationKey,
) {
  const a = f.attack!;
  const t = a.frame - 1 - a.move.startup;
  const sole = soles[pose];
  if (!sole || t >= a.move.active + 8) return;
  const [dx, dy, angle] = sole;
  const mirror = f.facing;
  const px = x + mirror * dx,
    py = y - dy;
  const heat =
    Math.min(1, a.frame / a.move.startup) *
    Math.min(1, (a.move.active + 8 - t) / 8);
  // Smoke curls behind the boot. No random or wall-clock input during pause.
  const length = t < 0 ? 38 * heat : 118;
  for (let i = 9; i >= 0; i--) {
    const u = ((i + a.frame * 0.45) % 10) / 10;
    const sx = px - mirror * length * u;
    const sy = py - 38 * u + 10 * Math.sin(i * 4 + t / 3);
    const radius = (11 + 18 * u) * heat;
    g.fillStyle(0x807984, 0.48 * (1 - u)).fillCircle(sx, sy, radius + 2);
    g.fillStyle(0x17131e, 0.88 * (1 - u)).fillCircle(sx, sy, radius);
  }
  for (let i = -2; i <= 2; i++) {
    const bx = px + mirror * i * 10 * Math.cos(angle);
    const by = py - i * 10 * Math.sin(angle);
    g.fillStyle(0xff601c, heat).fillCircle(bx, by, 8);
    g.fillStyle(0x231922, heat).fillTriangle(
      bx - 8,
      by + 5,
      bx + 6,
      by + 7,
      bx + 2,
      by - 9,
    );
  }
  const burst = a.hit ? (a.coalBlocked ? 0.5 : 1) : 0;
  for (let i = 0; i < 20; i++) {
    const u = ((i * 7 + a.frame * 1.3) % 20) / 20;
    const spread = i * 2.4;
    const ex =
      px + mirror * u * (burst * 88 * Math.cos(spread) - length * (1 - burst));
    const ey = py - u * (40 + 58 * burst * Math.sin(spread));
    g.fillStyle(i % 3 ? 0xff792e : 0xffdf72, heat * (1 - u)).fillCircle(
      ex,
      ey,
      2 + (i % 3),
    );
  }
}

// Coordinates are local to the attacker, in arena pixels. All effects derive
// from the simulation frame, including on pause and in a mirror match.
export function drawTechnique(
  g: Graphics,
  f: Fighter,
  x: number,
  y: number,
  ground: number,
  pose: SequenceKey | AnimationKey,
) {
  if (f.escapeFrames > 0) {
    g.lineStyle(4, 0x9afaff, f.escapeFrames / 10);
    g.strokeCircle(x + f.facing * 86, y - 238, 86 - f.escapeFrames * 7);
    return;
  }
  const a = f.attack;
  if (!a) return;
  const { technique, startup, active, contactHeight } = a.move;
  if (technique === "coal") return drawCoal(g, f, x, y, pose);
  const frame = a.frame - 1;
  const t = frame - startup;
  const facing = f.facing;
  const cx = (dx: number) => x + facing * dx;
  const cy =
    a.launchHeight === undefined
      ? y - contactHeight * 2
      : ground - pulseHeight(a.launchHeight, t) * 2;
  if (t >= active + (technique === "bloom" ? 8 : 0) || frame < 0) return;
  const charge = Math.min(1, (frame + 1) / startup);
  const line = (
    points: number[][],
    size: number,
    color: number,
    alpha: number,
  ) => {
    g.lineStyle(size, color, alpha);
    g.beginPath();
    points.forEach(([dx, dy], i) =>
      i ? g.lineTo(cx(dx), cy + dy) : g.moveTo(cx(dx), cy + dy),
    );
    g.strokePath();
  };
  // Tapered ribbons rather than full-screen flashes.
  const arc = (
    dx: number,
    dy: number,
    rx: number,
    ry: number,
    angle: number,
    sweep: number,
    color: number,
    strength: number,
  ) => {
    let px = 0,
      py = 0;
    for (let n = 0; n <= 24; n++) {
      const s = n / 24,
        rad = angle + s * sweep;
      const u = dx + rx * Math.cos(rad),
        v = dy + ry * Math.sin(rad);
      if (n) {
        const width = Math.sin(Math.PI * (s - 0.02)) * strength;
        line(
          [
            [px, py],
            [u, v],
          ],
          Math.max(1, width * 2.4),
          color,
          0.24,
        );
        line(
          [
            [px, py],
            [u, v],
          ],
          Math.max(1, width),
          color,
          0.94,
        );
        if (s > 0.45)
          line(
            [
              [px, py],
              [u, v],
            ],
            Math.max(1, width * 0.32),
            0xfffaff,
            0.95,
          );
      }
      px = u;
      py = v;
    }
  };
  if (technique === "bloom") {
    // Palm positions on the three active drawings, in unmirrored arena pixels.
    const high = a.move.attackType === "high";
    const contact = high
      ? [
          [140, -315],
          [157, -404],
          [60, -435],
        ][Math.min(2, Math.floor((t * 3) / active))]
      : a.crouched
        ? [149, -159]
        : [154, -238];
    const [dx, dy] =
      t < 0 ? [a.crouched ? -53 : -70, a.crouched ? -122 : -170] : contact;
    const fade = t < active ? 1 : 1 - (t - active) / 8;
    const bloom = t < 0 ? charge * 0.26 : Math.min(1, (t + 2) / 6);
    if (t >= 0 && t < active) {
      const end = y + dy - cy;
      const path = Array.from({ length: 14 }, (_, i) => {
        const u = i / 13;
        return [
          dx - 122 * (1 - u) + Math.sin(u * Math.PI) * 49,
          end + (1 - u) * (high ? 157 : 55),
        ];
      });
      line(path, 18, 0xff6284, 0.38);
      line(path, 5, 0xffdeda, 0.87);
    }
    for (let j = 0; j < 12; j++) {
      const angle = (j * Math.PI) / 6 + 0.11 * frame;
      const radius =
        (23 + ((j * 29) % 76) + Math.max(0, t - active) * 6) * bloom;
      const px = dx + Math.cos(angle) * radius;
      const py =
        y + dy + Math.sin(angle) * radius + Math.max(0, t - active) ** 2 * 0.4;
      const size = (12 + (j % 4)) * bloom;
      const sx = Math.cos(angle) * size,
        sy = Math.sin(angle) * size;
      g.fillStyle([0xff6884, 0xffb1bf, 0xfff3e1][j % 3], fade);
      g.beginPath();
      g.moveTo(cx(px - sx), py - sy);
      g.lineTo(cx(px + sy * 0.48), py - sx * 0.48);
      g.lineTo(cx(px + sx), py + sy);
      g.lineTo(cx(px - sy * 0.48), py + sx * 0.48);
      g.closePath();
      g.fillPath();
    }
  } else if (technique === "pulse") {
    if (a.hit) return;
    const dx = t < 0 ? 74 : pulseDistance(t) * 2;
    const r = t < 0 ? 8 + charge * 28 : 39;
    if (t >= 0)
      for (let j = -2; j <= 2; j++) {
        const offset = j * 12;
        const length = Math.min(
          dx - 52,
          135 - 18 * Math.abs(j) + Math.sin(t + j) * 20,
        );
        g.fillStyle(j % 2 ? 0x136fe8 : 0x1deedf, 0.68);
        g.fillTriangle(
          cx(dx - length),
          cy + offset * 1.5,
          cx(dx),
          cy + offset - 9,
          cx(dx),
          cy + offset + 9,
        );
      }
    for (const [scale, color, alpha] of [
      [1.44, 0x1451ed, 0.27],
      [1, 0x152c97, 1],
      [0.83, 0x08dfed, 1],
      [0.6, 0x92fffc, 1],
      [0.39, 0xffffff, 1],
    ]) {
      g.fillStyle(color, alpha);
      g.fillCircle(cx(dx), cy, r * scale);
    }
    for (let j = 0; j < 3; j++)
      arc(dx, 0, r * 1.23, r * 1.16, frame * 0.24 + j * 2.1, 1.75, 0x40ffe4, 5);
  } else if (technique === "rush") {
    const front = t < -rushFrames ? 72 : 172;
    const lift = a.crouched || f.y > 0 ? 0 : -24;
    for (let j = -2; j <= 2; j++) {
      const offset = j * 15;
      const tail =
        front - (t < -rushFrames ? 54 : 214) * charge + Math.abs(j) * 12;
      const flicker = Math.sin(frame * 1.7 + j * 1.4) * 9;
      const bolt = [
        [tail, offset * 1.25 + 12],
        [tail + (front - tail) * 0.5, offset - 15 + flicker],
        [tail + (front - tail) * 0.42, offset + 5 + flicker],
        [front, lift + offset * 0.48],
      ];
      line(bolt, 13, 0xff7c13, 0.28);
      line(bolt, 5, 0xffbb25, 0.95);
      line(bolt, 2, 0xfffee1, 1);
    }
    g.fillStyle(0xfffaaf, 0.89);
    g.fillCircle(cx(front), cy + lift, charge * 13);
  } else if (technique === "cyclone") {
    // Starting lanes trail the rear shoe until the first active frame.
    const sprint = pose === "special-1" || pose === "special-2";
    if (sprint) {
      const heel = pose === "special-1" ? -180 : -126;
      for (const lane of [-1, 0, 1]) {
        const base = y - 8 + lane * 8;
        const tail = heel - (lane === 0 ? 148 : 108) * Math.sqrt(charge);
        g.fillStyle(lane === 0 ? 0xffedf6 : 0xff4598, 0.6 + 0.4 * charge);
        g.fillTriangle(cx(tail), base, cx(heel), base - 3, cx(heel), base + 3);
      }
    }
    const p = t < 0 ? charge * 0.34 : 0.34 + (0.66 * t) / active;
    for (let j = 0; j < 3; j++) {
      arc(
        sprint ? -115 + 169 * charge : 54,
        sprint ? (y - cy - 46) * (1 - charge) : 0,
        (t < 0 ? 102 : 213) - j * 23,
        46 + 26 * j,
        Math.PI * (p * 2.5 + j * 0.48),
        Math.PI * 1.47,
        j === 1 ? 0xff99ec : 0xff289a,
        t < 0 ? 6 : 13,
      );
    }
  } else if (t >= 0 && technique === "intercept") {
    arc(18, 70, 161, 147, 1.1 - t * 0.13, -1.85, 0x81f8ff, 10);
  } else if (t >= 0 && technique === "axe") {
    arc(30, 10, 172, 157, -2.1 + t * 0.22, 1.95, 0xffb65a, 11);
  } else if (
    t >= 0 &&
    !a.crouched &&
    f.y === 0 &&
    (a.kind === "kick" || a.kind === "punch")
  ) {
    if (a.kind === "kick")
      arc(8, 57, 181, 121, 0.77 - t * 0.12, -1.33, 0xffedb1, 5);
    else
      line(
        [
          [55, 12],
          [154, -3],
        ],
        4,
        0xffefb6,
        0.68,
      );
  }
}
