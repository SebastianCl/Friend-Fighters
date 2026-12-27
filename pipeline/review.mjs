import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const id = process.argv[2];
if (!/^[a-z][a-z0-9-]*$/.test(id ?? ""))
  throw Error("Uso: node pipeline/review.mjs <id>");
const root = fileURLToPath(new URL("../", import.meta.url));
const server = await createServer({
  root,
  configFile: false,
  server: { host: "127.0.0.1", open: false, hmr: false },
  logLevel: "error",
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 760 },
  });
  page.on("pageerror", (error) => console.error(error.message));
  await page.goto(
    server.resolvedUrls.local[0] + "pipeline/review.html?id=" + id,
  );
  await page.waitForSelector("body[data-ready],body[data-error]");
  const error = await page.getAttribute("body", "data-error");
  if (error) throw Error(error);
  const dir = new URL("./generated/" + id + "/", import.meta.url);
  await mkdir(dir, { recursive: true });
  const path = fileURLToPath(new URL("review.png", dir));
  await page.locator("main").screenshot({ path });
  const thumbnail = await page
    .locator(".character-card img")
    .getAttribute("src");
  await writeFile(
    new URL("avatar.png", dir),
    Buffer.from(thumbnail.split(",")[1], "base64"),
  );
  console.log(path);
} finally {
  await browser?.close();
  await server.close();
}
