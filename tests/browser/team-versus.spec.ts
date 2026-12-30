import { expect, test, type Page } from "@playwright/test";

async function openTeamSelection(page: Page) {
  await page.addInitScript(() => {
    const pads = Array.from({ length: 4 }, (_, index) => ({
      index,
      id: `Mando de prueba ${index + 1}`,
      connected: true,
      axes: [0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    }));
    Object.defineProperty(navigator, "getGamepads", { value: () => pads });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "JUGAR 2 CONTRA 2" }).click();
}

async function assign(page: Page, devices: string[]) {
  for (const [i, device] of devices.entries())
    await page.getByLabel(`Control del jugador ${i + 1}`).selectOption(device);
}

async function holdPad(
  page: Page,
  pad: number,
  button: number,
  pressed: boolean,
) {
  await page.evaluate(
    ([pad, button, pressed]) => {
      const control = navigator.getGamepads()[pad]!.buttons[button];
      Object.assign(control, { pressed, value: pressed ? 1 : 0 });
    },
    [pad, button, pressed] as const,
  );
}

test("2 contra 2 con teclado y dos mandos, dos KO por ronda y revancha", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openTeamSelection(page);
  await page.getByLabel("Luchador del jugador 4").selectOption("vanessa");
  await assign(page, ["keyboard-1", "keyboard-2", "keyboard-1", "keyboard-2"]);
  const start = page.getByRole("button", { name: "¡A PELEAR!" });
  await start.click();
  await expect(
    page.getByRole("status").filter({ hasText: "perfil de teclado distinto" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "VERSUS 2 CONTRA 2" }),
  ).toBeVisible();

  await assign(page, ["keyboard-1", "keyboard-2", "0", "1"]);
  await page.getByLabel("Duración de la ronda").selectOption("unlimited");
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await start.click({ force: true });
  await page.clock.runFor(34);
  await expect(page.getByRole("progressbar")).toHaveCount(4);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-p4-character", "vanessa");
  await expect(canvas).toHaveAttribute("data-p2-character", "mariana");
  await page.keyboard.down("ArrowUp");
  await holdPad(page, 0, 12, true);
  await page.clock.runFor(100);
  await expect(canvas).not.toHaveAttribute("data-p2-y", "0");
  await expect(canvas).not.toHaveAttribute("data-p3-y", "0");
  await expect(canvas).toHaveAttribute("data-p4-y", "0");
  await holdPad(page, 0, 12, false);
  await page.keyboard.up("ArrowUp");
  await page.clock.runFor(700);

  const life = (i: number) =>
    page.getByRole("progressbar", { name: `Vida jugador ${i}` });
  for (let round = 1; round <= 2; round++) {
    await expect(page.locator(".round-clock span")).toHaveText(
      `ROUND ${round}`,
    );
    await page.keyboard.down("KeyD");
    await page.clock.runFor(1500);
    for (const rival of [3, 4]) {
      for (
        let hit = 0;
        hit < 14 && (await life(rival).getAttribute("aria-valuenow")) !== "0";
        hit++
      ) {
        await page.keyboard.press("KeyG");
        await page.clock.runFor(800);
      }
      await expect(life(rival)).toHaveAttribute("aria-valuenow", "0");
      if (rival === 3) {
        await expect(page.locator(".round-message")).toHaveCount(0);
        await page.clock.runFor(1200);
      }
    }
    await page.keyboard.up("KeyD");
    await expect(life(2)).toHaveAttribute("aria-valuenow", "100");
    if (round === 1) {
      await expect(page.locator(".round-message")).toContainText(
        "EQUIPO 1 GANA",
      );
      await page.clock.runFor(2600);
    }
  }
  await expect(page.locator(".result-panel h2")).toHaveText("EQUIPO 1 GANA");
  await page
    .getByRole("button", { name: "OTRA RONDA ENTRE AMIGOS" })
    .click({ force: true });
  await expect(page.locator(".round-clock span")).toHaveText("ROUND 1");
  await expect(page.locator('.health-track[aria-valuenow="100"]')).toHaveCount(
    4,
  );
  expect(errors).toEqual([]);
});

test("cada uno de los cuatro mandos controla un luchador distinto", async ({
  page,
}) => {
  await openTeamSelection(page);
  await assign(page, ["0", "1", "2", "2"]);
  const start = page.getByRole("button", { name: "¡A PELEAR!" });
  await start.click();
  await expect(page.locator("#device-hint")).toContainText(
    "mando o perfil de teclado distinto",
  );
  await assign(page, ["0", "1", "2", "3"]);
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await start.click({ force: true });
  const canvas = page.locator("canvas");
  for (let index = 0; index < 4; index++) {
    await holdPad(page, index, 12, true);
    await page.clock.runFor(100);
    for (let player = 0; player < 4; player++) {
      const marker = expect(canvas);
      const height = `data-p${player + 1}-y`;
      if (player === index) await marker.not.toHaveAttribute(height, "0");
      else await marker.toHaveAttribute(height, "0");
    }
    await holdPad(page, index, 12, false);
    await page.clock.runFor(700);
  }
});

test("la CPU puede llenar plazas de ambos equipos", async ({ page }) => {
  await openTeamSelection(page);
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByRole("button", { name: "¡A PELEAR!" }).click({ force: true });
  await expect(page.locator("#hud .player-number")).toHaveText([
    "P1",
    "P2 CPU",
    "P3 CPU",
    "P4 CPU",
  ]);
  const canvas = page.locator("canvas");
  await page.clock.runFor(100);
  const before = await canvas.getAttribute("data-p3-x");
  await page.clock.runFor(1500);
  await expect(canvas).not.toHaveAttribute("data-p3-x", before!);
});
