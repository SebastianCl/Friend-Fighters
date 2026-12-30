import { test, expect } from "@playwright/test";

for (const [id, move, label, distance] of [
  ["sebastian", "pulse", "Pulso de tinta", 0],
  ["rata", "rush", "Rayo fugaz", 40],
  ["mariana", "cyclone", "Ciclón rosa", 60],
  ["melody", "bloom", "Flor ascendente", 70],
  ["vanessa", "coal", "Pata de carbón", 55],
] as const) {
  test("especial de " + id + " en práctica", async ({ page }) => {
    await page.goto("/");
    await page.locator("#practice").click();
    await page.locator(`[data-player="0"][data-character="${id}"]`).click();
    await expect(page.locator(".signature").first()).toContainText(label);
    await page.locator("#start").click();
    await page.clock.install();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    if (distance) {
      await page.keyboard.down("KeyD");
      await page.clock.runFor(distance * 17);
      await page.keyboard.up("KeyD");
    }
    await page.keyboard.down("KeyH");
    await page.clock.runFor(17 * 17);
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-p1-technique",
      move,
    );
    await page.keyboard.up("KeyH");
    await page.clock.runFor(48 * 17);
    await expect(page.locator(".player-1 .health-track")).toHaveAttribute(
      "aria-valuenow",
      "82",
    );
    await expect(page.locator(".player-0 .meter-name")).toContainText(
      label.toUpperCase(),
    );
    await page.locator("#reset-practice").click({ force: true });
    await page.clock.runFor(34);
    await expect(page.locator(".player-0 .meter-name")).toContainText("LISTO");
  });
}

test("técnicas relativas al rival y escape del agarre desde el teclado", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#versus").click();
  await page.locator("#start").click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const canvas = page.locator("canvas");
  const step = (ticks: number) => page.clock.runFor(ticks * 17);
  await page.keyboard.down("KeyA");
  await page.keyboard.down("KeyF");
  await step(2);
  await expect(canvas).toHaveAttribute("data-p1-technique", "intercept");
  await page.keyboard.up("KeyA");
  await page.keyboard.up("KeyF");
  await page.keyboard.down("ArrowLeft");
  await page.keyboard.down("KeyK");
  await step(2);
  await expect(canvas).toHaveAttribute("data-p2-technique", "axe");
  await page.keyboard.up("KeyK");
  await page.keyboard.down("KeyD");
  await step(95);
  await page.keyboard.up("KeyD");
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.down("KeyC");
  await step(8);
  await expect(canvas).toHaveAttribute("data-p1-animation", "grab-hold");
  await page.keyboard.down("KeyM");
  await step(2);
  await expect(canvas).toHaveAttribute("data-p2-technique", "escape");
  await page.keyboard.up("KeyC");
  await page.keyboard.up("KeyM");
  await step(65);
  await expect(page.locator(".player-1 .health-track")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
});
