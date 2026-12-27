import { expect, test } from "@playwright/test";

test("Melody en ambas esquinas, secuencias independientes y pausa", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  await page.locator("#versus").click();
  for (const player of [0, 1]) {
    const pick = page.locator(
      `[data-player="${player}"][data-character="melody"]`,
    );
    await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await expect(pick.locator("img")).toHaveJSProperty("naturalWidth", 100);
  }
  await page.locator("#start").click();
  const canvas = page.locator("canvas");
  for (const side of [1, 2])
    await expect(canvas).toHaveAttribute(
      "data-p" + side + "-character",
      "melody",
    );
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.keyboard.down("KeyD");
  // Let the fixed update consume the key before sampling a complete walk cycle.
  await page.clock.runFor(51);
  await expect(canvas).toHaveAttribute("data-p1-frame", /^walk-/);
  const walk = new Set();
  for (let i = 0; i < 25; i++) {
    await page.clock.runFor(17);
    walk.add(await canvas.getAttribute("data-p1-frame"));
  }
  expect(walk).toEqual(
    new Set(["walk-1", "walk-2", "walk-3", "walk-4", "walk-5", "walk-6"]),
  );
  await page.keyboard.up("KeyD");
  await page.keyboard.down("KeyL");
  await page.clock.runFor(11 * 17);
  await expect(canvas).toHaveAttribute("data-p2-frame", /^special-[345]$/);
  await expect(canvas).toHaveAttribute("data-p1-frame", /^guard-/);
  await page.keyboard.press("Escape");
  await page.clock.runFor(34);
  await expect(page.locator(".pause-panel")).toBeVisible();
  const held = await canvas.getAttribute("data-p2-frame");
  await page.clock.runFor(1000);
  await expect(canvas).toHaveAttribute("data-p2-frame", held!);
  await page.keyboard.up("KeyL");
  await page.keyboard.press("Escape");
  await page.clock.runFor(1000);
  await expect(canvas).toHaveAttribute("data-p2-frame", /^guard-/);
  expect(errors).toEqual([]);
});

test("Melody llega al primer combate del torneo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "VER TORNEO" }).click();
  await page.locator('[data-tournament-character="melody"]').click();
  await expect(page.locator(".signature")).toContainText("Flor ascendente");
  await page.locator("#tournament-confirm").click();
  await expect(
    page.locator('.tournament-match[data-round="1"][data-match="1"]'),
  ).toContainText("MELODY");
  await page.getByRole("button", { name: "PELEAR SIGUIENTE COMBATE" }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-p1-character",
    "melody",
  );
  await expect(page.locator("#mode-label")).toContainText("TORNEO");
  await expect(page.locator(".player-0 .meter-name")).toContainText(
    "FLOR ASCENDENTE",
  );
});

test("la CPU puede jugar con Melody en versus", async ({ page }) => {
  await page.goto("/");
  await page.locator("#versus").click();
  await page.locator('[data-player="1"][data-character="melody"]').click();
  await page.getByLabel("Control del jugador 2").selectOption("CPU");
  await page.locator("#start").click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-p2-character",
    "melody",
  );
  await expect(page.locator("#hud .player-number").last()).toContainText("CPU");
  await expect(page.locator(".player-0 .health-track")).not.toHaveAttribute(
    "aria-valuenow",
    "100",
    { timeout: 15000 },
  );
});
