import { test, expect } from "@playwright/test";

const backgroundOf = (page: import("@playwright/test").Page) =>
  page.evaluate(
    () => getComputedStyle(document.querySelector("#game")!).backgroundImage,
  );

test("el escenario se elige antes de pelear, se aplica y se recuerda", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const missing: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().includes("/art/"))
      missing.push(response.url());
  });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true");
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-stage",
    "neon-street",
  );
  expect(await backgroundOf(page)).toContain("/art/visual-v1/neon-street.png");

  await page.getByRole("button", { name: "ENTRAR A PRÁCTICA" }).click();
  await expect(page.locator(".stage-selection")).toBeVisible();
  await expect(page.locator("button[data-stage]")).toHaveCount(4);
  await expect(
    page.locator('button[data-stage="neon-street"]'),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Elegir escenario RESBALÍN TROPICAL" })
    .click();
  await expect(
    page.locator('button[data-stage="tropical-slide"]'),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.locator('button[data-stage="neon-street"]'),
  ).toHaveAttribute("aria-pressed", "false");
  await page.screenshot({ path: "test-results/stage-selection.png" });
  await page.getByRole("button", { name: "PRACTICAR", exact: false }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-stage",
    "tropical-slide",
  );
  await expect(page.locator("canvas")).toHaveAttribute(
    "aria-label",
    "Arena de combate en RESBALÍN TROPICAL",
  );
  expect(await backgroundOf(page)).toContain("/art/stages/tropical-slide.webp");
  await page.screenshot({ path: "test-results/stage-tropical-fight.png" });
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("ff-stage")))
    .toBe("tropical-slide");

  await page.reload();
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true");
  expect(await backgroundOf(page)).toContain("/art/stages/tropical-slide.webp");
  await page.getByRole("button", { name: "JUGAR VERSUS" }).click();
  await expect(
    page.locator('button[data-stage="tropical-slide"]'),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Elegir escenario FINCA VANE" }).click();
  await page.getByRole("button", { name: "¡A PELEAR!" }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-stage",
    "finca-vane",
  );
  expect(await backgroundOf(page)).toContain("/art/stages/finca-vane.webp");
  expect(
    await page.evaluate(async () => {
      const image = new Image();
      image.src = "/art/stages/finca-vane.webp";
      await image.decode();
      return image.naturalWidth > 0 && image.naturalHeight > 0;
    }),
  ).toBe(true);
  await expect(page.locator("canvas")).toHaveAttribute(
    "aria-label",
    "Arena de combate en FINCA VANE",
  );
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("ff-stage")))
    .toBe("finca-vane");
  await page.screenshot({ path: "test-results/stage-finca-vane-fight.png" });
  expect(errors).toEqual([]);
  expect(missing).toEqual([]);
});

test("un escenario guardado inválido vuelve a Distrito Neón", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("ff-stage", "no-existe"));
  await page.reload();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-stage",
    "neon-street",
  );
  expect(
    await page.evaluate(
      () => getComputedStyle(document.querySelector("#game")!).backgroundImage,
    ),
  ).toContain("/art/visual-v1/neon-street.png");
});

test("el torneo también permite elegir escenario para sus combates", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "VER TORNEO" }).click();
  await expect(
    page.locator(".tournament-selection-panel .stage-selection"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Elegir escenario FASE II" }).click();
  await expect(
    page.locator('button[data-stage="club-fase-ii"]'),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "CREAR TORNEO" }).click();
  await expect(page.locator(".tournament-panel")).toBeVisible();
  await page.getByRole("button", { name: "PELEAR SIGUIENTE COMBATE" }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-stage",
    "club-fase-ii",
  );
  await expect(page.locator("#mode-label")).toContainText("TORNEO");
});
