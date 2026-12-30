import { expect, test } from "@playwright/test";

test("la arena ocupa la pantalla y la pausa reúne los controles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await expect(page.locator("#app")).toHaveAttribute("data-ready", "true");
  await page.getByRole("button", { name: "ENTRAR A PRÁCTICA" }).click();
  await page.getByRole("button", { name: "PRACTICAR", exact: false }).click();
  await expect(page.locator(".arena-header")).toBeHidden();
  await expect(page.locator(".game-toolbar")).toBeHidden();
  await expect(page.locator(".health-track")).toHaveCount(2);
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-p1-rendered-height",
    "357.000",
  );
  const arena = await page.locator(".arena").boundingBox();
  const hud = await page.locator(".health-row").boundingBox();
  expect(hud!.y - arena!.y).toBeCloseTo(20, 0);
  await page.getByRole("button", { name: "PAUSA" }).click();
  await expect(page.locator("#pause-reset")).toBeVisible();
  await page.locator("#pause-sound").click();
  await expect(page.locator("#pause-sound")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.locator("#pause-music").click();
  await expect(page.locator("#pause-music")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(page.locator("#pause-fullscreen")).toBeVisible();
  await expect(page.locator("#pause-visual")).toBeVisible();
  await page.locator("#pause-controls").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar controles" }).click();
  await page.locator("#resume").click();
  await expect(page.locator("#pause-button")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#exit").click();
  await expect(page.locator(".arena-header")).toBeVisible();
  await expect(page.locator(".game-toolbar")).toBeVisible();
});
