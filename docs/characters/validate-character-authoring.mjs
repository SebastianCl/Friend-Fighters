#!/usr/bin/env node
// P10 audit only: no copying sources, generating images, or updating manifests.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { repoPath, sha256 } from "./repository-utils.mjs";
import { inspectAuthoringEvidence } from "./authoring-evidence-io.mjs";

let authoringPath = null;
let evidenceDirectory = null;
let requireEvidence = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  const flag = args[i];
  if (flag === "--require-evidence") {
    requireEvidence = true;
    continue;
  }
  if (!["--authoring", "--evidence-dir"].includes(flag))
    throw new Error("Unknown argument: " + flag);
  const value = args[++i];
  if (!value || value.startsWith("--"))
    throw new Error("Missing value for " + flag);
  if (flag === "--authoring") {
    repoPath(value);
    authoringPath = value;
  } else evidenceDirectory = resolve(value);
}
if (!authoringPath)
  throw new Error("Specify --authoring with a character authoring document");
const resolver = {
  readJson(path) {
    try {
      return JSON.parse(readFileSync(repoPath(path), "utf8"));
    } catch {
      return undefined;
    }
  },
  sha256(path) {
    try {
      return sha256(readFileSync(repoPath(path)));
    } catch {
      return null;
    }
  },
  inspectEvidence(evidence) {
    return inspectAuthoringEvidence(evidence, evidenceDirectory);
  },
};
const compiled = await build({
  entryPoints: [
    fileURLToPath(new URL("character-authoring-contract.ts", import.meta.url)),
  ],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  logLevel: "silent",
});
const { validateCharacterAuthoring } = await import(
  "data:text/javascript;base64," +
    Buffer.from(compiled.outputFiles[0].contents).toString("base64")
);
const report = validateCharacterAuthoring(
  resolver.readJson(authoringPath),
  resolver,
  { requireEvidence },
);
console.log(JSON.stringify(report, null, 2));
if (report.errors.length) process.exitCode = 1;
