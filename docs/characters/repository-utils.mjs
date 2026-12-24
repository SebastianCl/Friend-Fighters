import { createHash } from "node:crypto";
import { resolve, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
export function repoPath(path) {
  const full = resolve(repositoryRoot, path);
  const diff = relative(repositoryRoot, full);
  if (isAbsolute(path) || diff.startsWith("..") || isAbsolute(diff))
    throw new Error(`Path outside repository: ${path}`);
  return full;
}
export const sha256 = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
