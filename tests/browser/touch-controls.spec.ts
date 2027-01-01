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
