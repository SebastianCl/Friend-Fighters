import { test, expect } from "@playwright/test";
import { visualFighter, visualStage } from "../../src/visual-assets";

for (const size of [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]) {
  test(`arena visual completa a ${size.width} × ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const missing: string[] = [];
    page.on("response", (response) => {
      if (response.status() >= 400 && response.url().includes("/art/"))
        missing.push(response.url());
    });
    await page.goto("/visual-preview.html");
    await expect(page.locator("#visual-app")).toHaveAttribute(
      "data-ready",
      "true",
    );
    const arena = await page.locator(".arena").boundingBox();
    expect(arena).not.toBeNull();
    expect(arena!.width).toBeCloseTo(size.width, 0);
    expect(arena!.height).toBeCloseTo(size.height, 0);
    const positions = await page.locator(".fighter").evaluateAll(
      (elements, asset) =>
        elements.map((el) => {
          const element = el as HTMLElement;
          const scale =
            Number.parseFloat(element.style.height) / asset.sourceSize.height;
          return {
            anchorX:
              Number.parseFloat(element.style.left) +
              asset.groundAnchor.x * scale,
            bottom:
              Number.parseFloat(element.style.top) +
              asset.groundAnchor.y * scale,
            visibleHeight:
              (asset.visibleBounds.bottom - asset.visibleBounds.top) * scale,
            clip: element.style.clipPath,
          };
        }),
      visualFighter,
    );
    expect(positions[0].anchorX).toBeCloseTo(360, 2);
    expect(positions[1].anchorX).toBeCloseTo(920, 2);
    for (const position of positions) {
      expect(position.visibleHeight).toBeCloseTo(420, 2);
      expect(position.bottom).toBeCloseTo(visualStage.groundY, 2);
      expect(position.clip).toMatch(/^inset\(/);
    }
    await expect(page.locator(".fighter-two")).toHaveCSS(
      "transform",
      "matrix(-1, 0, 0, 1, 0, 0)",
    );
    await expect(page.getByText("SIN COMBATE", { exact: true })).toBeVisible();
    await page.screenshot({
      path: `test-results/visual-arena-${size.width}.png`,
    });
    expect(errors).toEqual([]);
    expect(missing).toEqual([]);
  });
}

test("sprite con alfa real, márgenes completos y dimensiones registradas", async ({
  page,
}) => {
  await page.goto("/visual-preview.html");
  await expect(page.locator("#visual-app")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const result = await page
    .locator<HTMLImageElement>(".fighter-one")
    .evaluate((img, asset) => {
      const bounds = asset.visibleBounds;
      const canvas = document.createElement("canvas");
      canvas.width = bounds.right - bounds.left;
      canvas.height = bounds.bottom - bounds.top;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(
        img,
        bounds.left,
        bounds.top,
        canvas.width,
        canvas.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let solid = 0;
      let transparent = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] > 128) solid++;
        if (pixels[i] === 0) transparent++;
      }
      return {
        width: img.naturalWidth,
        height: img.naturalHeight,
        solid,
        transparent,
      };
    }, visualFighter);
  expect(result.width).toBe(visualFighter.sourceSize.width);
  expect(result.height).toBe(visualFighter.sourceSize.height);
  expect(result.solid).toBeGreaterThan(10000);
  expect(result.transparent).toBeGreaterThan(1000);
});

test("retrato, comparación, menú y pantalla completa accesibles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/visual-preview.html");
  await expect(page.locator("#visual-app")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.getByRole("button", { name: "01 RETRATO" }).click();
  await expect(
    page.getByRole("dialog", { name: "LA IDENTIDAD ESTÁ EN LOS DETALLES." }),
  ).toBeVisible();
  await page.screenshot({ path: "test-results/visual-portrait-view.png" });
  await page.keyboard.press("Escape");
  await expect(page.locator("#portrait-dialog")).not.toBeVisible();
  await expect(page.locator('[data-dialog="portrait"]')).toBeFocused();
  await page.getByRole("button", { name: "02 COMPARAR REFERENCIA" }).click();
  await expect(page.locator("#compare-dialog img")).toHaveCount(3);
  await page.screenshot({ path: "test-results/visual-comparison.png" });
  await page.getByRole("button", { name: "Cerrar comparación" }).click();
  await page
    .getByRole("button", { name: "MENÚ", exact: false })
    .first()
    .click();
  await expect(page.locator("#menu-dialog")).toBeVisible();
  await page.getByRole("button", { name: "EXPLORAR PERSONAJE" }).click();
  await expect(page.locator("#menu-dialog")).not.toBeVisible();
  await expect(page.locator("#portrait-dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar retrato" }).click();
  await page
    .getByRole("button", { name: "Pantalla completa", exact: true })
    .click();
  await expect(page.locator("#fullscreen")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page
    .getByRole("button", { name: "Salir de pantalla completa", exact: true })
    .click();
  await expect(page.locator("#fullscreen")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("el juego enlaza a la referencia visual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "NUEVO ESTILO VISUAL" }).click();
  await expect(page).toHaveURL(/visual-preview.html/);
  await expect(page.locator("#visual-app")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.getByRole("link", { name: "Volver al juego" }).click();
  await expect(
    page.getByRole("button", { name: "JUGAR VERSUS" }),
  ).toBeVisible();
});
