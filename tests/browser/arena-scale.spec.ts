import { test, expect } from "@playwright/test";
import { combatSpace as arenaLimits } from "../../src/combat";
import { presentation } from "../../src/arena-geometry";
import { stageById } from "../../src/stages";
import { visualCharacters } from "../../src/visual-assets";

test("encuadre de la finca, guardias completas y composición estática por equipos", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await page.locator("#versus").click();
  await page.locator('[data-stage="finca-vane"]').click();
  await page.locator('[data-player="0"][data-character="melody"]').click();
  await page.locator('[data-player="1"][data-character="mariana"]').click();
  await page.locator("#start").click();
  const canvas = page.locator("#game canvas");
  await expect(canvas).toHaveAttribute("data-p1-rendered-height", "357.000");
  await expect(canvas).toHaveAttribute("data-p1-x", "360");
  await expect(canvas).toHaveAttribute("data-p2-x", "920");
  await expect(canvas).toHaveAttribute("data-stage", "finca-vane");
  await page.evaluate(async (url) => {
    const background = new Image();
    background.src = url;
    await background.decode();
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  }, stageById("finca-vane").background);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: info.outputPath("finca-1v1.png") });
  await page.setViewportSize({ width: 1920, height: 910 });
  await page.screenshot({ path: info.outputPath("finca-ancha.png") });
  await page.setViewportSize({ width: 1280, height: 720 });

  // Draw only in the test page. No extra players or controls in the live game.
  const gaps = await page.evaluate(
    async ({ roster, geometry, limits }) => {
      const modulePath = "/src/fighter-render.ts";
      const { renderPose }: typeof import("../../src/fighter-render") =
        await import(modulePath);
      const { unit, offsetX, width, height, groundY } = geometry;
      const layer = document.createElement("canvas");
      layer.width = width;
      layer.height = height;
      const ctx = layer.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "rgba(9,4,31,0.16)";
      ctx.fillRect(0, 0, width, height);
      const poses = new Map();
      for (const c of roster) {
        const image = new Image();
        image.src = c.sprite;
        await image.decode();
        for (const region of c.regions.filter((r) =>
          /^(guard(-\d+)?|breathe)$/.test(r.key),
        )) {
          const pose = renderPose(image, region);
          const { bounds, anchorX } = pose;
          for (const edge of [limits.minX, limits.maxX]) {
            const center = Math.round(edge * unit + offsetX);
            const radius =
              (1 + Math.max(anchorX - bounds.left, bounds.right - anchorX)) *
              unit;
            if (center - radius < 0 || center + radius > width)
              throw Error(c.id + " clipped");
          }
          if (!poses.has(c.id)) poses.set(c.id, pose);
        }
      }
      const lineup = ["sebastian", "melody", "mariana", "vanessa"];
      let previous = 0;
      const spaces = lineup.map((id, i) => {
        const x = [145, 430, 850, 1135][i],
          direction = i < 2 ? 1 : -1;
        const pose = poses.get(id);
        const color = i < 2 ? "#78edff" : "#ff85e1";
        ctx.fillStyle = "rgba(8,2,26,.55)";
        ctx.beginPath();
        ctx.ellipse(x, groundY + 2, 81, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(x, groundY);
        ctx.scale(unit * direction, unit);
        ctx.drawImage(pose.canvas, -pose.anchorX, -pose.footY);
        ctx.restore();
        ctx.textAlign = "center";
        ctx.font = "bold 14px monospace";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#100723";
        ctx.fillStyle = color;
        ctx.strokeText(id.toUpperCase(), x, groundY + 30);
        ctx.fillText(id.toUpperCase(), x, groundY + 30);
        const edges = [pose.bounds.left, pose.bounds.right].map(
          (v) => x + direction * (v - pose.anchorX) * unit,
        );
        const gap = Math.min(...edges) - previous;
        previous = Math.max(...edges);
        return gap;
      });
      document.querySelector("#game")!.replaceChildren(layer);
      document.querySelector<HTMLElement>("#hud")!.hidden = true;
      document.querySelector("#pause-button")!.remove();
      return [...spaces, width - previous];
    },
    { roster: visualCharacters, geometry: presentation, limits: arenaLimits },
  );
  expect(Math.min(...gaps)).toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("finca-2v2.png") });
});
