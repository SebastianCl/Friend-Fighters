import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import layout from "../src/sequence-layout.json" with { type: "json" };
import {
  assemble,
  bounds,
  cell,
  digest,
  frames,
  readImage,
  validFile,
} from "./atlas.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
function json(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}
function save(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
}

function run([action, id, argument, ...extra]) {
  if (action === "grid") {
    const image = readImage(id);
    const [cols, rows] = [Number(argument), Number(extra[0])];
    if (![cols, rows].every((n) => Number.isInteger(n) && n >= 1 && n <= 16))
      throw Error("Usa grid <PNG> <columnas> <filas>");
    const entries = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = Math.floor((image.width * c) / cols),
          y = Math.floor((image.height * r) / rows);
        const rect = [
          x,
          y,
          Math.floor((image.width * (c + 1)) / cols) - x,
          Math.floor((image.height * (r + 1)) / rows) - y,
        ];
        try {
          const b = bounds(image, rect);
          entries.push({
            rect,
            root: [Math.round((b.left + b.right) / 2), b.bottom],
            referenceHeight: null,
          });
        } catch (error) {
          entries.push({ rect, error: error.message });
        }
      }
    console.log(JSON.stringify(entries, null, 2));
    return;
  }
  if (action === "inspect") {
    const image = readImage(id);
    const rect = argument ? [argument, ...extra].map(Number) : undefined;
    console.log({
      width: image.width,
      height: image.height,
      content: bounds(image, rect),
    });
    return;
  }
  if (!/^[a-z][a-z0-9-]*$/.test(id ?? ""))
    throw Error("Indica un id en kebab-case");
  const folder = join(root, "docs/characters", id);
  const meta = join(folder, "character.json");
  const map = join(folder, "frames.json");
  if (action === "init") {
    if (existsSync(meta))
      throw Error("Ficha existente. Usa status para continuar.");
    mkdirSync(folder, { recursive: true });
    save(meta, {
      id,
      name: argument || id,
      design: {
        image: "design-v1.png",
        prompt: "design-v1.md",
        referenceHeight: null,
        anchorX: null,
        face: null,
        approvedHash: null,
      },
      appearance: "",
      special: { name: "", description: "" },
    });
  }
  if (action === "photos") {
    const path = argument
      ? resolve(argument)
      : resolve(root, "../Fighter_Friends-Personajes", id);
    const images = readdirSync(path, { withFileTypes: true })
      .filter((f) => f.isFile() && /\.(jpe?g|png|webp|avif)$/i.test(f.name))
      .map((f) => f.name)
      .sort();
    if (!images.length) throw Error("Sin referencias en " + path);
    console.log({ path, images });
    return;
  }
  const spec = json(meta);
  if (id !== spec.id) throw Error("El id no coincide con la carpeta");
  const design = join(folder, validFile(spec.design.image));
  const hash = existsSync(design) ? digest(readFileSync(design)) : null;
  const approved = Boolean(hash && spec.design.approvedHash === hash);
  const record = existsSync(map) ? json(map) : null;
  const missing = frames.filter(
    (key) =>
      !record?.frames[key] ||
      !existsSync(join(folder, validFile(record.frames[key].file))),
  );
  if (["init", "status"].includes(action)) {
    const designMatchesPlan = approved && record?.designHash === hash;
    console.log({
      id,
      design: spec.design.image,
      hash,
      approved,
      expected: frames.length,
      missing,
      designMatchesPlan,
      readyToCheck: designMatchesPlan && missing.length === 0,
    });
    return;
  }
  if (!approved)
    throw Error(
      "Falta la aprobación del diseño actual. Detenerse antes de animar.",
    );
  if (action === "plan") {
    save(map, {
      designHash: hash,
      frames: Object.fromEntries(frames.map((id) => [id, null])),
    });
    return;
  }
  if (!["check", "build"].includes(action))
    throw Error("Usa photos, init, status, inspect, grid, plan, check o build");
  if (record?.designHash !== hash)
    throw Error("El plan de dibujos no corresponde al diseño aprobado");
  if (missing.length) throw Error("Faltan dibujos: " + missing.join(", "));
  const images = new Map();
  const bytes = assemble(record.frames, (file) => {
    if (!images.has(file)) images.set(file, readImage(join(folder, file)));
    return images.get(file);
  });
  const target = join(root, "pipeline/generated", id);
  if (action === "build") {
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, "animation-atlas.png"), bytes);
    const template = readFileSync(join(root, "pipeline/motion.html"), "utf8");
    const viewer = template.replace(
      /(<script type="application\/json" id="manifest">)[\s\S]*?<\/script>/,
      "$1" + JSON.stringify({ id, ...layout }) + "</script>",
    );
    writeFileSync(join(target, "motion.html"), viewer);
  }
  console.log({
    id,
    cell,
    frames: frames.length,
    sha256: digest(bytes),
    output: action === "build" ? target : undefined,
  });
}
try {
  run(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
