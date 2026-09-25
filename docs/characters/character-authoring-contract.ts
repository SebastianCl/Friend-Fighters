// P10 authoring extension. Pure validation; no runtime imports or file writes.
import Ajv from "ajv";
import schema from "./schemas/character-authoring.schema.json";
import approvalSchema from "./schemas/authoring-approval.schema.json";
import type document from "./laura/character-authoring.json";
import {
  validateCharacterPackage,
  type ConfigResolver,
  type ConfigReport,
} from "./config-contract";
import { validateBaseMovementTemplate } from "./base-movement-contract";
import { validateGrabVisualTemplate } from "./grab-visual-contract";
import type specDocument from "./laura/character-spec.json";
import semantics from "./pose-semantics.json";

export interface AuthoringReference {
  path: string;
  sha256: string;
}
export interface HumanReview {
  status: "pending" | "approved";
  method: "human";
  reviewedBy: string | null;
  approval: AuthoringReference | null;
}
export interface ObservedMeasurement {
  id: string;
  kind: "observed-measurement";
  evidenceId: string;
  metric: "projected-distance" | "projected-distance-ratio";
  coordinateSpace: "source-image-pixels";
  points: { x: number; y: number }[];
  visibility: "visible";
  value: number;
  units: "pixels" | "ratio";
  method: "euclidean-two-points-v1" | "ratio-of-two-segments-v1";
  uncertainty: {
    status: "unquantified" | "bounded";
    lower: number | null;
    upper: number | null;
    reason: string;
  };
  review: HumanReview;
}
export interface MasterView {
  id: string;
  purpose: string;
  status: "pending" | "candidate" | "approved";
  artifact: AuthoringReference | null;
  review: HumanReview;
}
export interface AuthoringClaim {
  id: string;
  kind: "design-decision" | "adaptation";
  selection: string;
  statement: string;
  evidenceIds: string[];
  observationIds: string[];
  status: "pending" | "approved";
  review: HumanReview;
}
export type CharacterAuthoring = Omit<
  typeof document,
  "measurements" | "masterReference" | "designDecisions" | "adaptations"
> & {
  designDecisions: AuthoringClaim[];
  adaptations: AuthoringClaim[];
  measurements: {
    status: "pending" | "recorded";
    records: ObservedMeasurement[];
    procedure: string[];
  };
  masterReference: Omit<
    typeof document.masterReference,
    "views" | "review" | "facialLikenessReview"
  > & {
    views: MasterView[];
    review: HumanReview;
    facialLikenessReview: HumanReview;
  };
};
export type AuthoringEvidence = CharacterAuthoring["evidence"][number];
export interface EvidenceInspection {
  sha256: string;
  width: number;
  height: number;
  format: string;
}
export interface AuthoringResolver extends ConfigResolver {
  inspectEvidence(evidence: AuthoringEvidence): EvidenceInspection | null;
}
export interface AuthoringReport extends ConfigReport {
  evidenceVerified: string[];
  // A record of a human decision, never an automated likeness assessment.
  facialLikeness: "pending-human-review" | "human-approval-recorded";
}
interface Approval {
  schemaVersion: 1;
  id: string;
  origin: string;
  reviewedBy: string;
  scope: "design-only" | "visual-review" | "measurement-review";
  subjects: { id: string; kind: string; selection: string }[];
  excludes: string[];
  recordNote: string;
}
const ajv = new Ajv({ allErrors: true, strict: true });
const shape = ajv.compile<CharacterAuthoring>(schema);
const approvalShape = ajv.compile<Approval>(approvalSchema);
export const masterViewIds = [
  "front-neutral-full-body",
  "three-quarter-full-body",
  "side-full-body",
  "back-full-body",
  "head-front",
  "head-three-quarter",
  "approved-details",
  "technical-overlay",
] as const;
// Comparison tolerance is floating-point arithmetic only, not anatomical accuracy.
const numericallyEqual = (a: number, b: number) =>
  Math.abs(a - b) <=
  Number.EPSILON * 16 * Math.max(1, Math.abs(a), Math.abs(b));
const safePath = (path: string) =>
  !/^(?:[a-zA-Z]:|\/)/.test(path) &&
  !path.includes("\\") &&
  !path.split("/").some((part) => part === ".." || part === "" || part === ".");

export function validateCharacterAuthoring(
  raw: unknown,
  resolver: AuthoringResolver,
  options: { requireEvidence?: boolean } = {},
): AuthoringReport {
  const errors: string[] = [],
    pending: string[] = [],
    evidenceVerified: string[] = [];
  const report = (): AuthoringReport => ({
    errors,
    pending: [...new Set(pending)],
    evidenceVerified,
    productionReady: false,
    facialLikeness: "pending-human-review",
  });
  if (!shape(raw)) {
    errors.push(
      ...(shape.errors ?? []).map((e) => `P10 ${e.instancePath}: ${e.message}`),
    );
    return report();
  }
  const data = raw;
  function unique(values: string[], scope: string) {
    if (new Set(values).size !== values.length)
      errors.push(`${scope}: duplicate IDs`);
  }
  function exact(values: string[], expected: readonly string[], scope: string) {
    unique(values, scope);
    if (
      values.length !== expected.length ||
      expected.some((id) => !values.includes(id))
    )
      errors.push(`${scope}: missing or unknown IDs`);
  }
  function reference(ref: AuthoringReference, scope: string): boolean {
    if (!safePath(ref.path) || resolver.sha256(ref.path) !== ref.sha256) {
      errors.push(`${scope}: missing reference or SHA-256 mismatch`);
      return false;
    }
    return true;
  }
  function review(
    value: HumanReview,
    id: string,
    kind: string,
    selection: string,
    scope: Approval["scope"],
  ) {
    if (value.status === "pending") {
      if (value.approval !== null || value.reviewedBy !== null)
        errors.push(`${id}: pending review has approval data`);
      return;
    }
    if (!value.reviewedBy || !value.approval) {
      errors.push(`${id}: missing human approval`);
      return;
    }
    if (!reference(value.approval, id)) return;
    const approval = resolver.readJson(value.approval.path);
    if (!approvalShape(approval)) {
      errors.push(`${id}: invalid human approval record`);
      return;
    }
    unique(
      approval.subjects.map((s) => s.id),
      `${id} approval subjects`,
    );
    if (scope === "design-only")
      for (const subject of approval.subjects) {
        if (
          ![...data.designDecisions, ...data.adaptations].some(
            (c) =>
              c.id === subject.id &&
              c.kind === subject.kind &&
              c.selection === subject.selection &&
              c.status === "approved",
          )
        )
          errors.push(
            `${subject.id}: approved design subject missing or changed`,
          );
      }
    if (
      approval.scope !== scope ||
      approval.reviewedBy !== value.reviewedBy ||
      approval.excludes.includes(id) ||
      !approval.subjects.some(
        (s) => s.id === id && s.kind === kind && s.selection === selection,
      )
    )
      errors.push(`${id}: human approval scope/subject/selection mismatch`);
  }
  for (const [name, ref] of Object.entries(data.contracts))
    reference(ref, `contract ${name}`);
  if (errors.length) return report();
  const global = resolver.readJson(data.contracts.global.path) as {
    pipelineVersion: string;
    sourceInventory: AuthoringReference;
    grabResourceIds: string[];
  };
  const rawSpec = resolver.readJson(data.contracts.characterSpec.path);
  const p05 = validateCharacterPackage(global, rawSpec, resolver, "draft", {
    schemaVersion: 1,
    pipelineVersion: global?.pipelineVersion,
    characterId: data.characterId,
    status: "pending",
    engineMapPath: data.contracts.engineMap.path,
    engineMapSchemaVersion: 1,
  });
  const p08 = validateBaseMovementTemplate(
    resolver.readJson(data.contracts.movementTemplate.path),
    resolver,
  );
  const p09 = validateGrabVisualTemplate(
    resolver.readJson(data.contracts.grabTemplate.path),
    resolver,
  );
  for (const [name, r] of [
    ["P05", p05],
    ["P08", p08],
    ["P09", p09],
  ] as const)
    errors.push(...r.errors.map((e) => `${name}: ${e}`));
  if (errors.length) return report();
  const spec = rawSpec as typeof specDocument;
  const catalogIds = [
    ...semantics.poses.map((p) => p.resourceId),
    ...global.grabResourceIds,
  ];
  exact(
    spec.resources.map((r) => r.id),
    catalogIds,
    "P05 catalogue (27)",
  );
  if (
    spec.identity.id !== data.characterId ||
    spec.status !== "draft" ||
    spec.resources.some((r) => r.status !== "pending")
  )
    errors.push(
      "P10 requires matching draft character and pending canonical resources",
    );
  if (spec.visual.statureGameUnits !== null || spec.visual.proportions !== null)
    errors.push("P10 v1: numerical character anatomy must remain pending");
  const movement = resolver.readJson(data.contracts.movementTemplate.path) as {
    references: Record<string, AuthoringReference>;
  };
  const grab = resolver.readJson(data.contracts.grabTemplate.path) as {
    references: Record<string, AuthoringReference>;
  };
  // Bind versions to the same global/landmark/template inputs; valid but unrelated contracts are not interchangeable.
  for (const contract of [movement, grab]) {
    const refs = Object.values(contract.references);
    for (const ref of [data.contracts.global]) {
      if (!refs.some((r) => r.path === ref.path && r.sha256 === ref.sha256))
        errors.push("P03/P05 contract reference differs across P08/P09");
    }
  }
  if (
    !Object.values(grab.references).some(
      (r) =>
        r.path === data.contracts.poseLandmarks.path &&
        r.sha256 === data.contracts.poseLandmarks.sha256,
    )
  )
    errors.push("P09 must reference the same P03 landmark contract");
  if (
    !Object.values(grab.references).some(
      (r) =>
        r.path === data.contracts.movementTemplate.path &&
        r.sha256 === data.contracts.movementTemplate.sha256,
    )
  )
    errors.push("P09 must reference the same P08 template");
  for (const [key, expected] of [
    ["legacyBase", catalogIds.filter((id) => id.startsWith("base_"))],
    ["legacyGrab", global.grabResourceIds],
  ] as const) {
    const manifest = resolver.readJson(data.contracts[key].path) as
      | { characterId?: string; resources?: { resourceId: string }[] }
      | undefined;
    if (
      manifest?.characterId !== data.characterId ||
      !Array.isArray(manifest?.resources)
    )
      errors.push(`${key}: incompatible legacy manifest`);
    else
      exact(
        manifest.resources.map((r) => r.resourceId),
        expected,
        key,
      );
  }
  const inventory = resolver.readJson(global.sourceInventory.path) as {
    files: {
      path: string;
      sha256: string;
      width: number;
      height: number;
      format: string;
    }[];
  };
  const evidence = new Map(data.evidence.map((e) => [e.id, e]));
  unique(
    data.evidence.map((e) => e.id),
    "evidence",
  );
  unique(
    data.evidence.map(
      (e) => `${e.location.kind}:${e.location.collectionId}:${e.location.path}`,
    ),
    "evidence locations",
  );
  function evidenceRefs(ids: string[], scope: string) {
    unique(ids, scope);
    for (const id of ids)
      if (!evidence.has(id)) errors.push(`${scope}: unknown evidence ${id}`);
  }
  for (const e of data.evidence) {
    if (!safePath(e.location.path))
      errors.push(`${e.id}: unsafe evidence path`);
    if (
      e.location.kind === "external-file" &&
      (!e.location.collectionId || e.location.path.includes("/"))
    )
      errors.push(`${e.id}: external evidence needs collection and basename`);
    if (e.location.kind === "repository-file") {
      if (e.location.collectionId !== null)
        errors.push(
          `${e.id}: repository evidence cannot have external collection`,
        );
      const item = inventory.files.find((f) => f.path === e.location.path);
      if (
        !item ||
        ["sha256", "width", "height", "format"].some(
          (k) => item[k as keyof typeof item] !== e[k as keyof typeof e],
        )
      )
        errors.push(`${e.id}: legacy source differs from P01`);
    }
    const permitted =
      e.classification === "primary-photographic"
        ? [
            "facial-identity",
            "hair",
            "visible-appearance",
            "qualitative-color",
            "projected-observations",
          ]
        : ["legacy-continuity", "approved-artistic-adaptation"];
    unique(e.permittedUses, `${e.id} permitted uses`);
    if (e.permittedUses.some((use) => !permitted.includes(use)))
      errors.push(`${e.id}: use exceeds source authority`);
    if (
      e.location.kind === "repository-file" &&
      (e.classification !== "secondary-legacy" ||
        e.provenance.origin !== "p01-registered-legacy")
    )
      errors.push(`${e.id}: repository legacy classification mismatch`);
    if (e.classification === "primary-photographic") {
      if (
        e.provenance.cameraOriginal !== "unverified" ||
        e.provenance.photographicMirror !== "unknown" ||
        e.provenance.origin !== "user-supplied-reference-file" ||
        e.designUse === "continuity"
      )
        errors.push(`${e.id}: invalid photographic provenance/authority`);
    } else if (
      e.designUse !== "continuity" ||
      e.provenance.cameraOriginal !== "not-applicable" ||
      e.provenance.photographicMirror !== "not-applicable" ||
      e.provenance.origin === "user-supplied-reference-file"
    )
      errors.push(`${e.id}: legacy cannot be primary photographic authority`);
    try {
      const actual = resolver.inspectEvidence(e);
      if (!actual) {
        pending.push(`evidence ${e.id}: external file unresolved`);
        if (options.requireEvidence || e.location.kind === "repository-file")
          errors.push(`evidence ${e.id}: file unavailable`);
      } else if (
        actual.sha256 !== e.sha256 ||
        actual.width !== e.width ||
        actual.height !== e.height ||
        actual.format !== e.format
      )
        errors.push(`evidence ${e.id}: SHA-256/format/dimensions mismatch`);
      else evidenceVerified.push(e.id);
    } catch {
      errors.push(`evidence ${e.id}: unreadable or malformed file`);
    }
  }
  const observations = new Map(data.observations.map((o) => [o.id, o]));
  const claims = [...data.designDecisions, ...data.adaptations];
  const claimMap = new Map(claims.map((c) => [c.id, c]));
  unique(
    [...data.observations, ...claims, ...data.measurements.records].map(
      (r) => r.id,
    ),
    "authoring records",
  );
  for (const o of data.observations) {
    evidenceRefs(o.evidenceIds, o.id);
    if (
      o.uncertainty.status !== "unquantified" ||
      o.uncertainty.lower !== null ||
      o.uncertainty.upper !== null
    )
      errors.push(
        `${o.id}: qualitative observation cannot claim numerical measurement bounds`,
      );
  }
  for (const [list, kind] of [
    [data.designDecisions, "design-decision"],
    [data.adaptations, "adaptation"],
  ] as const)
    for (const c of list) {
      if (c.kind !== kind)
        errors.push(
          `${c.id}: observation/design/adaptation kinds are independent`,
        );
      evidenceRefs(c.evidenceIds, c.id);
      unique(c.observationIds, `${c.id} observations`);
      for (const id of c.observationIds) {
        const o = observations.get(id);
        if (!o) errors.push(`${c.id}: unknown observation ${id}`);
        else if (
          !o.evidenceIds.some((source) => c.evidenceIds.includes(source))
        )
          errors.push(`${c.id}: observation provenance not declared`);
      }
      if (c.status !== c.review.status)
        errors.push(`${c.id}: claim/review status conflict`);
      if (
        c.status === "approved" &&
        (c.selection === "pending" || !c.evidenceIds.length)
      )
        errors.push(`${c.id}: approved design needs selection and provenance`);
      if (c.status === "pending")
        pending.push(`design ${c.id}: human decision pending`);
      if (
        kind === "adaptation" &&
        !c.evidenceIds.some(
          (id) => evidence.get(id)?.classification === "secondary-legacy",
        )
      )
        errors.push(`${c.id}: continuity adaptation requires legacy evidence`);
      review(c.review as HumanReview, c.id, kind, c.selection, "design-only");
    }
  unique(
    data.appearance.components.map((c) => c.id),
    "appearance components",
  );
  unique(
    data.appearance.asymmetries.map((a) => a.id),
    "appearance asymmetries",
  );
  for (const c of data.appearance.components) {
    const claim = claimMap.get(c.decisionId);
    if (!claim || claim.status !== "approved")
      errors.push(`${c.id}: appearance requires approved design/adaptation`);
    if (data.appearance.excludedDecisionIds.includes(c.decisionId))
      errors.push(`${c.id}: excluded design cannot be included`);
    if (
      c.category === "accessory" &&
      ["armlet", "scrunchie", "belt-chain"].includes(c.id) &&
      c.laterality.status !== "unknown"
    )
      errors.push(`${c.id}: anatomical laterality remains unknown`);
    if (["armlet", "scrunchie"].includes(c.id) && c.quantity !== 1)
      errors.push(`${c.id}: exactly one approved accessory`);
    if (c.laterality.status === "unknown")
      pending.push(`${c.id}: anatomical laterality unknown`);
  }
  for (const id of data.appearance.excludedDecisionIds)
    if (claimMap.get(id)?.status !== "approved")
      errors.push(`${id}: exclusion requires approved decision`);
  for (const a of data.appearance.asymmetries) {
    evidenceRefs(a.evidenceIds, a.id);
    if (a.laterality.status !== "unknown")
      errors.push(
        `${a.id}: asymmetric detail requires pending anatomical laterality`,
      );
  }
  const records = data.measurements.records;
  if ((records.length === 0) !== (data.measurements.status === "pending"))
    errors.push("measurement status/records conflict");
  exact(
    data.anatomy.observedMeasurementIds,
    records.map((m) => m.id),
    "observed measurement references",
  );
  for (const m of records) {
    evidenceRefs([m.evidenceId], m.id);
    const source = evidence.get(m.evidenceId);
    if (source?.classification !== "primary-photographic")
      errors.push(
        `${m.id}: body observations require photographic evidence, not legacy anatomy`,
      );
    if (
      m.points.some(
        (p) =>
          !Number.isFinite(p.x) ||
          !Number.isFinite(p.y) ||
          p.x < 0 ||
          p.y < 0 ||
          p.x > (source?.width ?? 0) ||
          p.y > (source?.height ?? 0),
      )
    )
      errors.push(`${m.id}: coordinates outside source image`);
    const ratio = m.metric === "projected-distance-ratio";
    if (
      m.points.length !== (ratio ? 4 : 2) ||
      m.units !== (ratio ? "ratio" : "pixels") ||
      m.method !==
        (ratio ? "ratio-of-two-segments-v1" : "euclidean-two-points-v1")
    ) {
      errors.push(`${m.id}: measurement method/units/point count mismatch`);
      continue;
    }
    const length = (a: number, b: number) =>
      Math.hypot(m.points[a].x - m.points[b].x, m.points[a].y - m.points[b].y);
    const computed = length(0, 1) / (ratio ? length(2, 3) : 1);
    if (
      !Number.isFinite(computed) ||
      !Number.isFinite(m.value) ||
      !numericallyEqual(computed, m.value)
    )
      errors.push(
        `${m.id}: recorded value differs from reproducible calculation`,
      );
    const u = m.uncertainty;
    if (
      u.status === "unquantified"
        ? u.lower !== null || u.upper !== null
        : u.lower === null ||
          u.upper === null ||
          u.lower < 0 ||
          u.lower > m.value ||
          u.upper < m.value
    )
      errors.push(`${m.id}: contradictory uncertainty`);
    review(
      m.review,
      m.id,
      "observed-measurement",
      JSON.stringify({
        evidenceSha256: source?.sha256,
        metric: m.metric,
        points: m.points,
        value: m.value,
      }),
      "measurement-review",
    );
  }
  unique(
    data.palette.families.map((f) => f.id),
    "palette families",
  );
  for (const f of data.palette.families) {
    evidenceRefs(f.evidenceIds, f.id);
    const expected =
      f.basis === "photographic-observation"
        ? "primary-photographic"
        : "secondary-legacy";
    if (
      f.evidenceIds.some((id) => evidence.get(id)?.classification !== expected)
    )
      errors.push(`${f.id}: palette provenance/basis mismatch`);
  }
  if (data.palette.review.status !== "pending")
    errors.push("Palette swatches have not been approved");
  review(
    data.palette.review as HumanReview,
    "palette-swatches",
    "design-decision",
    "pending",
    "design-only",
  );
  const master = data.masterReference;
  exact(
    master.views.map((v) => v.id),
    masterViewIds,
    "master views",
  );
  const artifacts = master.views.filter((v) => v.artifact !== null);
  unique(
    artifacts.map((v) => v.artifact!.path),
    "master artifact paths (overlay must be separate)",
  );
  for (const view of master.views) {
    if (
      (view.status === "pending") !== (view.artifact === null) ||
      (view.status === "approved") !== (view.review.status === "approved")
    )
      errors.push(`${view.id}: artifact/status/review conflict`);
    if (view.artifact) {
      reference(view.artifact, view.id);
      if (
        data.evidence.some((e) => e.sha256 === view.artifact!.sha256) ||
        view.artifact.path.includes("/legacy/") ||
        view.artifact.path.startsWith("public/")
      )
        errors.push(
          `${view.id}: master cannot reuse a photo/legacy/production artifact`,
        );
    }
    review(
      view.review,
      view.id,
      "master-view",
      view.artifact?.sha256 ?? "pending",
      "visual-review",
    );
  }
  if ((master.status === "not-generated") !== (artifacts.length === 0))
    errors.push("Master status conflicts with artifacts");
  const masterSelection = master.views
    .map((v) => `${v.id}:${v.artifact?.sha256 ?? "pending"}`)
    .join("|");
  review(
    master.facialLikenessReview,
    "facial-likeness",
    "facial-likeness",
    masterSelection,
    "visual-review",
  );
  review(
    master.review,
    "master-reference",
    "master-reference",
    masterSelection,
    "visual-review",
  );
  if (
    master.facialLikenessReview.status === "approved" &&
    artifacts.length === 0
  )
    errors.push("Facial likeness cannot be approved without images");
  if (master.status === "approved" || master.review.status === "approved")
    errors.push(
      "P10 v1 master approval blocked: numerical design anatomy and camera remain pending; visual candidates may be reviewed independently",
    );
  pending.push(
    "Design proportions and stature require future artistic approval, not real-person measurement",
    "Canonical pelvis/landmarks/P09 surfaces/anchors and 27 resources remain pending",
    "Palette swatches and common camera/projection require human visual review",
    "Master Reference is not complete; package is not production-ready",
  );
  const result = report();
  if (!errors.length && master.facialLikenessReview.status === "approved")
    result.facialLikeness = "human-approval-recorded";
  return result;
}
