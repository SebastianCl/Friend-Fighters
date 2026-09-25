// Read-only source inspection. Hash full bytes; read dimensions from file headers.
// This does not decode artwork, infer landmarks, modify EXIF or export images.
import { readFileSync, realpathSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
import { sha256, repoPath } from "./laura/legacy-import-common.mjs";

export function imageHeader(bytes) {
  if (
    bytes.length >= 33 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    if (
      bytes.readUInt32BE(8) !== 13 ||
      bytes.toString("ascii", 12, 16) !== "IHDR"
    )
      throw new Error("Invalid PNG header");
    return {
      format: "PNG",
      width: bytes.readUInt32BE(16),
      height: bytes.readUInt32BE(20),
    };
  }
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8)
    throw new Error("Expected PNG or JPEG");
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 255) throw new Error("Invalid JPEG marker");
    while (bytes[i] === 255) i++;
    const marker = bytes[i++];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 1 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (i + 2 > bytes.length) break;
    const length = bytes.readUInt16BE(i);
    if (length < 2 || i + length > bytes.length)
      throw new Error("Truncated JPEG segment");
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      if (length < 8) throw new Error("Invalid JPEG frame header");
      return {
        format: "JPEG",
        width: bytes.readUInt16BE(i + 5),
        height: bytes.readUInt16BE(i + 3),
      };
    }
    i += length;
  }
  throw new Error("JPEG dimensions unavailable");
}

export function inspectAuthoringEvidence(evidence, evidenceDirectory = null) {
  let path;
  if (evidence.location.kind === "repository-file")
    path = repoPath(evidence.location.path);
  else {
    if (!evidenceDirectory) return null;
    if (
      evidence.location.collectionId !== "laura-user-references" ||
      /[\\/]/.test(evidence.location.path) ||
      [".", ".."].includes(evidence.location.path)
    )
      throw new Error("Invalid external collection/path");
    const directory = realpathSync(evidenceDirectory);
    path = realpathSync(resolve(directory, evidence.location.path));
    const rel = relative(directory, path);
    if (rel.startsWith("..") || isAbsolute(rel))
      throw new Error("Evidence outside provided directory");
  }
  const bytes = readFileSync(path);
  const dimensions = imageHeader(bytes);
  if (!dimensions.width || !dimensions.height)
    throw new Error("Empty image dimensions");
  return { sha256: sha256(bytes), ...dimensions };
}
