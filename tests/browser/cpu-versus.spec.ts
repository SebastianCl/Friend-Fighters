import { expect, test } from "@playwright/test";

const mixedControls = [
  { cpu: 1, human: 2, label: "CPU VS PLAYER", hud: ["CPU", "P2"] },
  { cpu: 2, human: 1, label: "PLAYER VS CPU", hud: ["P1", "CPU"] },
] as const;

for (const { cpu, human, label, hud } of mixedControls) {
  test(`la CPU controla al jugador ${cpu} en Versus`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "JUGAR VERSUS" }).click();

    const cpuControl = page.getByLabel(`Control del jugador ${cpu}`);
    await cpuControl.selectOption("CPU");
    await expect(cpuControl).toBeFocused();
    await expect(page.locator(`#device-${cpu - 1}`)).toBeDisabled();
    await expect(page.locator(`#device-${human - 1}`)).toBeEnabled();

    await page.getByRole("button", { name: "¡A PELEAR!" }).click();
    await expect(page.locator("#mode-label")).toContainText(label);
    await expect(page.locator("#hud .player-number")).toHaveText([...hud]);
    await expect(
      page.getByRole("progressbar", { name: `Vida jugador ${human}` }),
    ).not.toHaveAttribute("aria-valuenow", "100", { timeout: 15_000 });
  });
}

test("dos CPU pelean, se pueden pausar y conservan el control en la revancha", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "JUGAR VERSUS" }).click();
  await page.getByLabel("Control del jugador 1").selectOption("CPU");
  await page.getByLabel("Control del jugador 2").selectOption("CPU");
  await expect(page.locator("#device-0")).toBeDisabled();
  await expect(page.locator("#device-1")).toBeDisabled();

  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1_000));
  await page.getByRole("button", { name: "¡A PELEAR!" }).click({ force: true });
  await expect(page.locator("#mode-label")).toContainText("CPU VS CPU");
  await expect(page.locator("#hud .player-number")).toHaveText(["CPU", "CPU"]);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "PAUSA" })).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(page.locator(".round-clock strong")).toHaveText("60");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "PAUSA" })).toBeHidden();

  await page.clock.runFor(8_000);
  await expect(
    page.locator('.health-track:not([aria-valuenow="100"])').first(),
  ).toBeVisible();

  const rematch = page.getByRole("button", { name: "OTRA RONDA ENTRE AMIGOS" });
  for (
    let interval = 0;
    interval < 20 && !(await rematch.isVisible());
    interval++
  ) {
    await page.clock.runFor(10_000);
  }
  await expect(page.locator(".result-panel p").last()).toContainText("CPU");
  await rematch.click({ force: true });
  await expect(page.locator(".round-clock span")).toHaveText("ROUND 1");
  await expect(page.locator("#hud .player-number")).toHaveText(["CPU", "CPU"]);
});
