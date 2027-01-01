import { expect, test, type Locator } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});

async function point(control: Locator, id: number) {
  const box = await control.boundingBox();
  if (!box) throw new Error("Expected a visible touch control.");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
]) {
  test(`separa los controles en tres filas en vertical a ${viewport.width} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator("#practice").tap();
    await page.locator("#start").tap();

    const controls = page.locator(".touch-controls");
    const arena = (await page.locator(".arcade-stage").boundingBox())!;
    const directions = (await controls
      .getByRole("group", { name: "Cruceta" })
      .boundingBox())!;
    const actions = (await controls
      .getByRole("group", { name: "Acciones" })
      .boundingBox())!;
    const getButtonBox = (name: string) =>
      controls.getByRole("button", { name, exact: true }).boundingBox();
    const [special, block, grab, punch, kick, pause] = (
      await Promise.all(
        [
          "Especial",
          "Bloqueo",
          "Agarre",
          "Puño",
          "Patada",
          "Pausar combate",
        ].map(getButtonBox),
      )
    ).map((box) => {
      if (!box) throw new Error("Expected a visible touch control.");
      return box;
    });

    expect(arena.y).toBeGreaterThanOrEqual(0);
    expect(arena.width).toBeCloseTo(viewport.width, 0);
    expect(pause.y).toBeGreaterThanOrEqual(arena.y + arena.height);
    expect(pause.y + pause.height).toBeLessThan(special.y);
    expect(directions.x + directions.width).toBeLessThan(actions.x);
    expect(actions.x + actions.width).toBeLessThanOrEqual(viewport.width);
    expect(block.y - (special.y + special.height)).toBeGreaterThanOrEqual(10);
    expect(punch.y - (block.y + block.height)).toBeGreaterThanOrEqual(10);
    expect(grab.y).toBe(block.y);
    expect(kick.y).toBe(punch.y);
    expect(grab.x - (block.x + block.width)).toBeGreaterThanOrEqual(10);
    expect(kick.x - (punch.x + punch.width)).toBeGreaterThanOrEqual(10);
    expect(kick.y + kick.height).toBeLessThanOrEqual(viewport.height);
  });
}

test("permite ataques simultáneos, giro y pausa con el mando táctil", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.locator("#practice").tap();
  await expect(page.locator("#device-0")).toHaveValue("touch");
  await page.locator("#start").tap();

  const controls = page.locator(".touch-controls");
  const arena = page.locator(".arcade-stage");
  const right = controls.getByRole("button", { name: "Derecha", exact: true });
  const diagonal = controls.getByRole("button", {
    name: "Saltar a la derecha",
    exact: true,
  });
  const punch = controls.getByRole("button", { name: "Puño", exact: true });
  await expect(controls).toBeVisible();
  const portraitArena = (await arena.boundingBox())!;
  const portraitControls = (await controls.boundingBox())!;
  expect(portraitControls.y).toBeGreaterThanOrEqual(
    portraitArena.y + portraitArena.height - 1,
  );
  await expect(page.locator("#pause-button")).toBeHidden();

  const client = await context.newCDPSession(page);
  const direction = await point(right, 1);
  const attack = await point(punch, 2);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [direction],
  });
  await expect(right).toHaveAttribute("data-held", "");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [await point(diagonal, 1)],
  });
  await expect(diagonal).toHaveAttribute("data-held", "");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [direction],
  });
  await expect(right).toHaveAttribute("data-held", "");
  await expect(diagonal).not.toHaveAttribute("data-held", "");
  // Close the starting distance while holding the direction with the first finger.
  await page.waitForTimeout(1800);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [direction, attack],
  });
  await expect(right).toHaveAttribute("data-held", "");
  await expect(punch).toHaveAttribute("data-held", "");
  await expect(
    page.getByRole("progressbar", { name: "Vida jugador 2" }),
  ).not.toHaveAttribute("aria-valuenow", "100");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [attack],
  });
  await expect(punch).not.toHaveAttribute("data-held", "");
  await expect(right).toHaveAttribute("data-held", "");

  await page.setViewportSize({ width: 844, height: 390 });
  await expect(right).not.toHaveAttribute("data-held", "");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  const landscapeArena = (await arena.boundingBox())!;
  const landscapeControls = (await controls.boundingBox())!;
  expect(landscapeControls.y).toBeLessThan(
    landscapeArena.y + landscapeArena.height,
  );
  const landscapeBlock = await point(
    controls.getByRole("button", { name: "Bloqueo" }),
    1,
  );
  const landscapeGrab = await point(
    controls.getByRole("button", { name: "Agarre" }),
    1,
  );
  const landscapeSpecial = await point(
    controls.getByRole("button", { name: "Especial" }),
    1,
  );
  expect(landscapeBlock.y).toBe(landscapeSpecial.y);
  expect(landscapeGrab.y).toBe(landscapeSpecial.y);
  expect(landscapeBlock.x).toBeLessThan(landscapeGrab.x);
  expect(landscapeGrab.x).toBeLessThan(landscapeSpecial.x);
  await controls.getByRole("button", { name: "Pausar combate" }).tap();
  await expect(controls).toBeHidden();
  await page.locator("#resume").tap();
  await expect(controls).toBeVisible();
  await controls.getByRole("button", { name: "Pausar combate" }).tap();
  await page.locator("#exit").tap();
  await expect(page.locator("#practice")).toBeVisible();
});

test("el jugador táctil tiene rivales CPU en Versus, 2v2 y Torneo", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#versus").tap();
  await expect(page.locator("#device-0")).toHaveValue("touch");
  await expect(page.locator("#opponent-control")).toHaveValue("CPU");
  await page.locator("#back").tap();
  await page.locator("#team-versus").tap();
  await expect(page.locator("#device-0")).toHaveValue("touch");
  for (const slot of [1, 2, 3])
    await expect(page.locator(`#device-${slot}`)).toHaveValue("cpu");
  await page.locator("#start").tap();
  await expect(page.locator(".touch-controls")).toBeVisible();
  await expect(page.locator("#hud")).toContainText("P4 CPU");
  await page.getByRole("button", { name: "Pausar combate" }).tap();
  await page.locator("#exit").tap();

  await page.locator("#tournament").tap();
  await page.locator("#tournament-confirm").tap();
  await expect(page.locator(".tournament-actions")).toContainText(
    "PLAYER VS CPU 1",
  );
  await page.locator("#tournament-start").tap();
  await expect(page.locator(".touch-controls")).toBeVisible();
  await expect(page.locator(".player-1 .player-number")).toHaveText("CPU");
});
