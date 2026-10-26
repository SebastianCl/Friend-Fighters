import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import document from "../docs/characters/laura/character-authoring.json";
import {
  validateCharacterAuthoring,
  masterViewIds,
  type CharacterAuthoring,
  type AuthoringResolver,
  type ObservedMeasurement,
} from "../docs/characters/character-authoring-contract";
import {
  imageHeader,
  inspectAuthoringEvidence,
} from "../docs/characters/authoring-evidence-io.mjs";

const sha = (bytes: string | Buffer) =>
  createHash("sha256").update(bytes).digest("hex");
const fileHash = (path: string) => sha(readFileSync(path));
const fixture = () => structuredClone(document) as CharacterAuthoring;
// Pure tests simulate the registered file metadata. Actual external originals are
// verified by the CLI with --evidence-dir --require-evidence, never checked in.
const resolver: AuthoringResolver = {
  readJson(path) {
    try {
      return JSON.parse(readFileSync(path, "utf8"));
    } catch {
      return undefined;
    }
  },
  sha256(path) {
    try {
      return fileHash(path);
    } catch {
      return null;
    }
  },
  inspectEvidence(source) {
    const original = document.evidence.find((e) => e.id === source.id);
    return original
      ? {
          sha256: original.sha256,
          width: original.width,
          height: original.height,
          format: original.format,
        }
      : null;
  },
};
const validate = (data: unknown = fixture(), sourceResolver = resolver) =>
  validateCharacterAuthoring(data, sourceResolver);
// Synthetic visible points only; these are not measurements of Laura.
function measuredFixture(): CharacterAuthoring {
  const data = fixture();
  const measurement: ObservedMeasurement = {
    id: "synthetic-distance",
    kind: "observed-measurement",
    evidenceId: "F1",
    metric: "projected-distance",
    coordinateSpace: "source-image-pixels",
    points: [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
    ],
    visibility: "visible",
    value: 5,
    units: "pixels",
    method: "euclidean-two-points-v1",
    uncertainty: {
      status: "bounded",
      lower: 4,
      upper: 6,
      reason: "Synthetic fixture bounds, not anatomy",
    },
    review: {
      status: "pending",
      method: "human",
      reviewedBy: null,
      approval: null,
    },
  };
  data.measurements.status = "recorded";
  data.measurements.records.push(measurement);
  data.anatomy.observedMeasurementIds.push(measurement.id);
  return data;
}
function revisedSpec(
  mutator: (
    spec: typeof import("../docs/characters/laura/character-spec.json"),
  ) => void,
) {
  const data = fixture();
  const path = data.contracts.characterSpec.path;
  const spec = structuredClone(
    resolver.readJson(path),
  ) as typeof import("../docs/characters/laura/character-spec.json");
  mutator(spec);
  const hash = sha(JSON.stringify(spec));
  data.contracts.characterSpec.sha256 = hash;
  return validate(data, {
    ...resolver,
    readJson: (p) => (p === path ? spec : resolver.readJson(p)),
    sha256: (p) => (p === path ? hash : resolver.sha256(p)),
  });
}

describe("P10 documentary character authoring", () => {
  it("accepts approved design but leaves anatomy, master, likeness and all 27 canonical resources pending", () => {
    const r = validate();
    expect(r.errors).toEqual([]);
    expect(r.evidenceVerified).toHaveLength(8);
    expect(r.productionReady).toBe(false);
    expect(r.facialLikeness).toBe("pending-human-review");
    expect(
      document.designDecisions.filter((c) => c.status === "approved"),
    ).toHaveLength(8);
    expect(document.adaptations.map((c) => c.id)).toEqual(["light-sneakers"]);
    expect(document.masterReference.views.map((v) => v.id)).toEqual(
      masterViewIds,
    );
    expect(document.measurements.records).toEqual([]);
    expect(document.anatomy.designProportions.requiresBetterPhotographs).toBe(
      false,
    );
    expect(
      document.evidence
        .filter((e) => e.designUse === "primary")
        .map((e) => e.id),
    ).toEqual(["F1", "F5"]);
    expect(
      document.evidence
        .filter((e) => e.designUse === "complementary")
        .map((e) => e.id),
    ).toEqual(["F2", "F3", "F4"]);
  });

  // Intentionally malformed JSON fixtures: the validator, not TS, is under test.
  const invalid: [string, (data: any) => void][] = [
    ["unknown schema", (d) => (d.schemaVersion = 2)],
    ["unknown extension", (d) => (d.authoringVersion = "2.0.0")],
    ["production status", (d) => (d.status = "production-ready")],
    ["extra appearance anatomy", (d) => (d.appearance.humerusLength = 100)],
    ["missing anatomy", (d) => delete d.anatomy],
    ["duplicate evidence", (d) => d.evidence.push(d.evidence[0])],
    [
      "unknown observation source",
      (d) => (d.observations[0].evidenceIds = ["missing"]),
    ],
    ["wrong source hash", (d) => (d.evidence[0].sha256 = "f".repeat(64))],
    ["wrong dimensions", (d) => d.evidence[0].width++],
    ["wrong format", (d) => (d.evidence[0].format = "PNG")],
    [
      "camera original assertion",
      (d) => (d.evidence[0].provenance.cameraOriginal = "verified"),
    ],
    [
      "source authority inflated",
      (d) => d.evidence[0].permittedUses.push("real-height"),
    ],
    [
      "legacy photographic authority",
      (d) => (d.evidence[5].classification = "primary-photographic"),
    ],
    [
      "legacy source substituted",
      (d) => (d.evidence[6].location.path = d.evidence[5].location.path),
    ],
    ["source escape", (d) => (d.evidence[0].location.path = "../photo.jpeg")],
    [
      "absolute reference",
      (d) => (d.contracts.characterSpec.path = "/tmp/spec.json"),
    ],
    [
      "broken contract hash",
      (d) => (d.contracts.grabTemplate.sha256 = "a".repeat(64)),
    ],
    ["duplicate records", (d) => (d.observations[1].id = d.observations[0].id)],
    [
      "observation as approval",
      (d) => (d.observations[0].kind = "design-decision"),
    ],
    [
      "observation as measurement",
      (d) =>
        (d.observations[0].uncertainty = {
          status: "bounded",
          lower: 1,
          upper: 2,
          reason: "invented",
        }),
    ],
    [
      "design as observation",
      (d) => (d.designDecisions[0].kind = "observation"),
    ],
    [
      "adaptation as design",
      (d) => (d.adaptations[0].kind = "design-decision"),
    ],
    [
      "adaptation without legacy",
      (d) => (d.adaptations[0].evidenceIds = ["F1"]),
    ],
    ["approved decision removed", (d) => d.designDecisions.shift()],
    [
      "approved selection changed",
      (d) => (d.designDecisions[0].selection = "horizontal-top"),
    ],
    [
      "unknown observation",
      (d) => (d.designDecisions[0].observationIds = ["missing"]),
    ],
    [
      "approved pending conflict",
      (d) => (d.designDecisions[0].status = "pending"),
    ],
    [
      "automatic human review",
      (d) => (d.designDecisions[0].review.method = "automatic"),
    ],
    [
      "missing reviewer",
      (d) => (d.designDecisions[0].review.reviewedBy = null),
    ],
    ["missing approval", (d) => (d.designDecisions[0].review.approval = null)],
    [
      "pending with approval",
      (d) =>
        (d.designDecisions[8].review.approval =
          d.designDecisions[0].review.approval),
    ],
    [
      "unknown appearance decision",
      (d) => (d.appearance.components[0].decisionId = "missing"),
    ],
    [
      "excluded included",
      (d) => (d.appearance.components[0].decisionId = "exclude-green-band"),
    ],
    [
      "unapproved numeric proportions",
      (d) => (d.anatomy.designProportions.values = { height: 7 }),
    ],
    [
      "real measures",
      (d) => (d.anatomy.realPhysicalMeasurements = "estimated"),
    ],
    [
      "better photos required",
      (d) => (d.anatomy.designProportions.requiresBetterPhotographs = true),
    ],
    [
      "invented pelvis",
      (d) =>
        (d.anatomy.canonicalGeometry.neutralPelvisReference = {
          x: 160,
          y: 200,
        }),
    ],
    [
      "anatomical screen inference",
      (d) => (d.appearance.components[5].laterality.anatomicalSide = "left"),
    ],
    [
      "scrunchie side ignored",
      (d) => (d.appearance.components[6].laterality.status = "not-applicable"),
    ],
    ["two bracelets", (d) => (d.appearance.components[5].quantity = 2)],
    [
      "numeric palette",
      (d) => (d.palette.families[0].canonicalColor = "#ffffff"),
    ],
    [
      "legacy palette as photo",
      (d) => (d.palette.families.at(-1).basis = "photographic-observation"),
    ],
    [
      "palette auto approval",
      (d) => (d.palette.review = d.designDecisions[0].review),
    ],
    [
      "master is base01",
      (d) => (d.masterReference.neutralPose.resourceId = "base_01"),
    ],
    [
      "master combat stance",
      (d) => (d.masterReference.neutralPose.combatIntent = true),
    ],
    ["missing master view", (d) => d.masterReference.views.pop()],
    [
      "duplicate master view",
      (d) => (d.masterReference.views[1].id = d.masterReference.views[0].id),
    ],
    [
      "new resource",
      (d) => (d.masterReference.views[0].resourceId = "neutral_01"),
    ],
    [
      "master phantom candidate",
      (d) => (d.masterReference.status = "candidate"),
    ],
    [
      "master phantom image",
      (d) => (d.masterReference.views[0].status = "candidate"),
    ],
    [
      "camera frozen",
      (d) => (d.masterReference.camera.projection = "orthographic"),
    ],
    [
      "design approves facial likeness",
      (d) =>
        (d.masterReference.facialLikenessReview = d.designDecisions[0].review),
    ],
    [
      "design approves master",
      (d) => (d.masterReference.review = d.designDecisions[0].review),
    ],
    [
      "master approves resources",
      (d) => (d.resourcePolicy.masterApprovalApprovesResources = true),
    ],
    ["remove reserve", (d) => d.resourcePolicy.reserveIds.pop()],
  ];
  it.each(invalid)("rejects %s", (_, mutate) => {
    const d = fixture();
    mutate(d);
    expect(validate(d).errors.length).toBeGreaterThan(0);
    expect(validate(d).productionReady).toBe(false);
  });

  it("distinguishes portable incomplete validation from full evidence audit", () => {
    const unresolved: AuthoringResolver = {
      ...resolver,
      inspectEvidence: (e) =>
        e.location.kind === "external-file"
          ? null
          : resolver.inspectEvidence(e),
    };
    const r = validate(fixture(), unresolved);
    expect(r.errors).toEqual([]);
    expect(r.evidenceVerified).toHaveLength(2);
    expect(
      r.pending.filter((p) => p.includes("external file unresolved")),
    ).toHaveLength(6);
    expect(
      validateCharacterAuthoring(fixture(), unresolved, {
        requireEvidence: true,
      }).errors,
    ).toHaveLength(6);
  });
  it("rejects missing production evidence and corrupt external input", () => {
    expect(
      validate(fixture(), { ...resolver, inspectEvidence: () => null }).errors
        .length,
    ).toBe(2);
    expect(
      validate(fixture(), {
        ...resolver,
        inspectEvidence: () => {
          throw new Error("corrupt");
        },
      }).errors.length,
    ).toBe(8);
  });
  it("requires the P05 catalogue to contain exactly 27 existing pending resources", () => {
    expect(
      revisedSpec((s) => {
        s.resources.pop();
      }).errors.join(),
    ).toContain("catalogue (27)");
    expect(
      revisedSpec((s) => {
        s.resources[1].id = s.resources[0].id;
      }).errors.length,
    ).toBeGreaterThan(0);
    expect(
      revisedSpec((s) => {
        s.resources[0].id = "base_25";
      }).errors.length,
    ).toBeGreaterThan(0);
  });
  it("accepts reproducible projected measurement without adopting it as design anatomy", () => {
    const d = measuredFixture();
    expect(validate(d).errors).toEqual([]);
    expect(d.anatomy.designProportions.values).toBeNull();
    expect(validate(d).productionReady).toBe(false);
    const m = d.measurements.records[0];
    m.points.push({ x: 0, y: 0 }, { x: 6, y: 8 });
    m.metric = "projected-distance-ratio";
    m.units = "ratio";
    m.method = "ratio-of-two-segments-v1";
    m.value = 0.5;
    m.uncertainty = {
      status: "unquantified",
      lower: null,
      upper: null,
      reason: "Not estimated",
    };
    expect(validate(d).errors).toEqual([]);
  });
  it.each([
    ["out of image", (d: any) => (d.measurements.records[0].points[0].x = -1)],
    ["wrong value", (d: any) => (d.measurements.records[0].value = 6)],
    ["wrong units", (d: any) => (d.measurements.records[0].units = "cm")],
    [
      "wrong method",
      (d: any) =>
        (d.measurements.records[0].method = "ratio-of-two-segments-v1"),
    ],
    [
      "hidden point",
      (d: any) => (d.measurements.records[0].visibility = "occluded"),
    ],
    [
      "unknown measurement",
      (d: any) => (d.anatomy.observedMeasurementIds = ["absent"]),
    ],
    [
      "legacy anatomy",
      (d: any) => (d.measurements.records[0].evidenceId = "legacy-base"),
    ],
    ["false pending", (d: any) => (d.measurements.status = "pending")],
    [
      "false uncertainty",
      (d: any) => (d.measurements.records[0].uncertainty.upper = 4),
    ],
    ["non-finite", (d: any) => (d.measurements.records[0].value = Infinity)],
  ])("rejects measurement %s", (_, mutate) => {
    const d = measuredFixture();
    (mutate as (d: unknown) => void)(d);
    expect(validate(d).errors.length).toBeGreaterThan(0);
  });

  it("does not approve likeness of a valid candidate; a scoped human record can be reported", () => {
    const d = fixture();
    d.masterReference.status = "candidate";
    const path = "tests/synthetic-master.png",
      hash = "b".repeat(64);
    d.masterReference.views[0].status = "candidate";
    d.masterReference.views[0].artifact = { path, sha256: hash };
    let r: AuthoringResolver = {
      ...resolver,
      sha256: (p) => (p === path ? hash : resolver.sha256(p)),
    };
    expect(validate(d, r).errors).toEqual([]);
    expect(validate(d, r).facialLikeness).toBe("pending-human-review");
    const approvalPath = "tests/synthetic-human-review.json";
    const approval = {
      schemaVersion: 1,
      id: "synthetic-review",
      origin: "explicit-user-instruction-in-task",
      reviewedBy: "synthetic-human",
      scope: "visual-review",
      subjects: [
        {
          id: "facial-likeness",
          kind: "facial-likeness",
          selection: d.masterReference.views
            .map((v) => `${v.id}:${v.artifact?.sha256 ?? "pending"}`)
            .join("|"),
        },
      ],
      excludes: [],
      recordNote: "Synthetic approval fixture, never approval of Laura",
    };
    const approvalHash = sha(JSON.stringify(approval));
    const prev = r;
    r = {
      ...prev,
      readJson: (p) => (p === approvalPath ? approval : prev.readJson(p)),
      sha256: (p) => (p === approvalPath ? approvalHash : prev.sha256(p)),
    };
    d.masterReference.facialLikenessReview = {
      status: "approved",
      method: "human",
      reviewedBy: "synthetic-human",
      approval: { path: approvalPath, sha256: approvalHash },
    };
    expect(validate(d, r).errors).toEqual([]);
    expect(validate(d, r).facialLikeness).toBe("human-approval-recorded");
    expect(validate(d, r).productionReady).toBe(false);
    d.masterReference.views[1].status = "candidate";
    d.masterReference.views[1].artifact = { path, sha256: hash };
    expect(validate(d, r).errors.join()).toContain("duplicate");
  });

  it("reads headers and hashes without depending on filename extensions or writing images", () => {
    const e = document.evidence.find((e) => e.id === "legacy-base")!;
    expect(inspectAuthoringEvidence(e)).toMatchObject({
      sha256: e.sha256,
      width: e.width,
      height: e.height,
      format: e.format,
    });
    const grab = document.evidence.find((e) => e.id === "legacy-grab")!;
    expect(imageHeader(readFileSync(grab.location.path))).toEqual({
      width: 1942,
      height: 809,
      format: "PNG",
    });
    expect(() => imageHeader(Buffer.from("not an image"))).toThrow();
    expect(() =>
      imageHeader(Buffer.from([255, 216, 255, 192, 0, 40])),
    ).toThrow();
    const dir = mkdtempSync(resolve(tmpdir(), "p10-evidence-"));
    try {
      const external = structuredClone(e);
      external.location = {
        kind: "external-file",
        collectionId: "laura-user-references",
        path: "fixture.bin",
      };
      cpSync(e.location.path, resolve(dir, "fixture.bin"));
      expect(inspectAuthoringEvidence(external, dir)).toMatchObject({
        sha256: e.sha256,
      });
      external.location.path = "../escape.jpeg";
      expect(() => inspectAuthoringEvidence(external, dir)).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("runs the portable CLI and fails a strict audit without external originals", () => {
    const before = fileHash("docs/characters/laura/character-authoring.json");
    const r = JSON.parse(
      execFileSync(
        "node",
        ["docs/characters/validate-character-authoring.mjs"],
        { encoding: "utf8" },
      ),
    );
    expect(r.errors).toEqual([]);
    expect(r.evidenceVerified).toEqual(["legacy-base", "legacy-grab"]);
    const missing = spawnSync(
      "node",
      [
        "docs/characters/validate-character-authoring.mjs",
        "--require-evidence",
      ],
      { encoding: "utf8" },
    );
    expect(missing.status).toBe(1);
    expect(JSON.parse(missing.stdout).errors).toHaveLength(6);
    expect(fileHash("docs/characters/laura/character-authoring.json")).toBe(
      before,
    );
  });

  it("preserves P10, P05 and production during real P06/P07 writes in an isolated temporary repository", () => {
    const dir = mkdtempSync(resolve(tmpdir(), "p10-reimport-"));
    try {
      cpSync("docs/characters", resolve(dir, "docs/characters"), {
        recursive: true,
      });
      cpSync(
        "public/art/characters/laura",
        resolve(dir, "public/art/characters/laura"),
        { recursive: true },
      );
      cpSync("src", resolve(dir, "src"), { recursive: true });
      cpSync("package.json", resolve(dir, "package.json"));
      // "junction" needs no elevated privileges on Windows; POSIX ignores the type.
      symlinkSync(
        resolve("node_modules"),
        resolve(dir, "node_modules"),
        "junction",
      );
      const paths = [
        "docs/characters/laura/character-authoring.json",
        "docs/characters/laura/p10-design-approval.json",
        "docs/characters/laura/character-spec.json",
        ...[
          "source-sheet.jpg",
          "atlas.png",
          "guard.png",
          "portrait.png",
          "grab-sheet.png",
        ].map((p) => `public/art/characters/laura/${p}`),
      ];
      const before = paths.map((p) => fileHash(resolve(dir, p)));
      for (const name of ["base", "grab"]) {
        const r = JSON.parse(
          execFileSync(
            "node",
            [`docs/characters/laura/import-legacy-${name}.mjs`],
            { cwd: dir, encoding: "utf8" },
          ),
        );
        expect(r.errors).toEqual([]);
        expect(paths.map((p) => fileHash(resolve(dir, p)))).toEqual(before);
      }
      const r = JSON.parse(
        execFileSync(
          "node",
          ["docs/characters/validate-character-authoring.mjs"],
          { cwd: dir, encoding: "utf8" },
        ),
      );
      expect(r.errors).toEqual([]);
      expect(r.productionReady).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);
});
