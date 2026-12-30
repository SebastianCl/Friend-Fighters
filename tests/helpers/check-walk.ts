import { expect, type Locator, type Page } from "@playwright/test";

export async function checkWalk(page: Page, canvas: Locator) {
  for (const { key, frames, direction } of [
    {
      key: "KeyD",
      frames: ["walk-4", "walk-5", "walk-3", "walk-4"],
      direction: 1,
    },
    {
      key: "KeyA",
      frames: ["walk-4", "walk-3", "walk-5", "walk-4"],
      direction: -1,
    },
  ]) {
    const startX = Number(await canvas.getAttribute("data-p1-x"));
    await page.keyboard.down(key);
    const observed: string[] = [];
    for (let tick = 0; tick < 25; tick++) {
      await page.clock.runFor(17);
      const frame = await canvas.getAttribute("data-p1-frame");
      if (frame?.startsWith("walk-") && frame !== observed.at(-1)) {
        observed.push(frame);
      }
    }
    const endX = Number(await canvas.getAttribute("data-p1-x"));
    await page.keyboard.up(key);
    await page.clock.runFor(34);
    expect(observed).toEqual(frames);
    expect(direction * (endX - startX)).toBeGreaterThan(0);
    await expect(canvas).toHaveAttribute("data-p1-frame", /^guard-/);
  }
}
