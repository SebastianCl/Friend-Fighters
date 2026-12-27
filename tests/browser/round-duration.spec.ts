import { expect, test } from "@playwright/test";

const durations = [
  { value: "unlimited", clock: "∞" },
  { value: "60", clock: "60" },
  { value: "120", clock: "120" },
  { value: "180", clock: "180" },
];

for (const { value, clock } of durations) {
  test(`Versus inicia la ronda con ${clock}`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "JUGAR VERSUS" }).click();
    const duration = page.getByLabel("Duración de la ronda");
    await expect(duration).toHaveValue("60");
    await expect(duration.getByRole("option")).toHaveText([
      "Sin tiempo",
      "60 segundos",
      "120 segundos",
      "180 segundos",
    ]);
    await duration.selectOption(value);
    if (value === "180") {
      await page.locator("#opponent-control").selectOption("CPU");
      await expect(duration).toHaveValue(value);
    }
    await page.getByRole("button", { name: "¡A PELEAR!" }).click();
    await expect(page.locator(".round-clock span")).toHaveText("ROUND 1");
    await expect(page.locator(".round-clock strong")).toHaveText(clock);
  });
}

test("la revancha conserva la duración elegida", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "JUGAR VERSUS" }).click();
  await page.getByLabel("Duración de la ronda").selectOption("unlimited");
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByRole("button", { name: "¡A PELEAR!" }).click({ force: true });

  for (let round = 1; round <= 2; round++) {
    await expect(page.locator(".round-clock span")).toHaveText(
      `ROUND ${round}`,
    );
    await expect(page.locator(".round-clock strong")).toHaveText("∞");
    await page.keyboard.down("KeyD");
    await page.clock.runFor(1600);
    for (let hit = 0; hit < 20; hit++) {
      if (await page.locator(".round-message, .result-panel").count()) break;
      await page.keyboard.down("KeyF");
      await page.clock.runFor(34);
      await page.keyboard.up("KeyF");
      await page.clock.runFor(416);
    }
    await page.keyboard.up("KeyD");
    if (round === 1) {
      await expect(page.locator(".round-message")).toBeVisible();
      await page.clock.runFor(2600);
    }
  }

  await page.getByRole("button", { name: "OTRA RONDA ENTRE AMIGOS" }).click({
    force: true,
  });
  await expect(page.locator(".round-clock span")).toHaveText("ROUND 1");
  await expect(page.locator(".round-clock strong")).toHaveText("∞");
});
