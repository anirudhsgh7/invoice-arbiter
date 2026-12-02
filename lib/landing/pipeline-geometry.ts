/**
 * Fixed geometry and copy for the landing hero pipeline diagram.
 *
 * The diagram is illustrative: three seeded invoice examples flow through one
 * shared pipeline. Keep the X positions, Y ports, and stage labels here so the
 * SVG paths, HTML card positions, and tests cannot drift apart.
 *
 * ViewBox: 600 x 460.
 * Zones: invoices 0–20%, stages 33–65%, outcomes 78–100%.
 * Gutters: 13% each (78 viewBox units).
 *
 * Topology:
 * - Three horizontal feeders join a collector spine at x=166.
 * - The spine is drawn bottom-to-top and the top arch enters stage 01.
 * - The stages are chained vertically at x=294.
 * - Stage 03 exits right into a curved sweep to the decision card's bottom.
 */

export const PIPELINE_VIEWBOX = {
  width: 600,
  height: 460,
} as const;

export const PIPELINE_ZONES = {
  invoices: { leftPct: 0, widthPct: 20 },
  stages: { leftPct: 33, widthPct: 32 },
  outcomes: { leftPct: 77.333, widthPct: 22.667 },
} as const;

export const PIPELINE_GUTTER_PCT =
  PIPELINE_ZONES.stages.leftPct -
  (PIPELINE_ZONES.invoices.leftPct + PIPELINE_ZONES.invoices.widthPct);

export const PIPELINE_RIGHT_GUTTER_PCT =
  PIPELINE_ZONES.outcomes.leftPct -
  (PIPELINE_ZONES.stages.leftPct + PIPELINE_ZONES.stages.widthPct);

export const PIPELINE_CYCLE_MS = 3000;

export const PIPELINE_VERTICAL = {
  invoice: {
    topsPct: [21.5, 43.75, 66],
    heightPct: 12.5,
  },
  stage: {
    topsPct: [15, 43.5, 72],
    heightPct: 13,
  },
  outcome: {
    // Full-height stack so the fixed 32% card resolves to 147.2 units.
    topPct: 0,
    heightPct: 100,
  },
} as const;

export const PIPELINE_DECISION_CARD = {
  leftPct: 77.333,
  widthPct: 22.667,
  heightPct: 23,
  centerX: 532,
  centerY: 230,
  top: 177.1,
  bottom: 282.9,
} as const;

export const PIPELINE_X = {
  invoiceRight: 120,
  spine: 166,
  stageLeft: 198,
  stageCenter: 294,
  stageRight: 390,
  outcomeLeft: 464,
  outcomeCenter: 532,
} as const;

export const PIPELINE_Y = {
  invoicePorts: [127.7, 230, 332.3],
  spineTop: 54,
  spineBottom: 332.3,
  stageTops: [69, 200.1, 331.2],
  stageBottoms: [128.8, 259.9, 391],
  stageCenters: [98.9, 230, 361.1],
  decisionTop: 177.1,
  decisionCenter: 230,
  decisionBottom: 282.9,
} as const;

export const PIPELINE_WIRES = {
  inputTop: `M ${PIPELINE_X.invoiceRight} ${PIPELINE_Y.invoicePorts[0]} H ${PIPELINE_X.spine}`,
  inputMiddle: `M ${PIPELINE_X.invoiceRight} ${PIPELINE_Y.invoicePorts[1]} H ${PIPELINE_X.spine}`,
  inputBottom: `M ${PIPELINE_X.invoiceRight} ${PIPELINE_Y.invoicePorts[2]} H ${PIPELINE_X.spine}`,
  spine: `M ${PIPELINE_X.spine} ${PIPELINE_Y.spineBottom} L ${PIPELINE_X.spine} ${PIPELINE_Y.spineTop}`,
  intakeToStage1: `M ${PIPELINE_X.spine} ${PIPELINE_Y.spineTop} C ${PIPELINE_X.spine} 34 ${PIPELINE_X.stageCenter} 34 ${PIPELINE_X.stageCenter} ${PIPELINE_Y.stageTops[0]}`,
  stage1To2: `M ${PIPELINE_X.stageCenter} ${PIPELINE_Y.stageBottoms[0]} L ${PIPELINE_X.stageCenter} ${PIPELINE_Y.stageTops[1]}`,
  stage2To3: `M ${PIPELINE_X.stageCenter} ${PIPELINE_Y.stageBottoms[1]} L ${PIPELINE_X.stageCenter} ${PIPELINE_Y.stageTops[2]}`,
  output: `M ${PIPELINE_X.stageRight} ${PIPELINE_Y.stageCenters[2]} C 474 361.1 ${PIPELINE_X.outcomeCenter} 327 ${PIPELINE_X.outcomeCenter} ${PIPELINE_Y.decisionBottom}`,
} as const;

export const PIPELINE_PULSES = [
  "inputTop",
  "inputMiddle",
  "inputBottom",
  "spine",
  "intakeToStage1",
  "stage1To2",
  "stage2To3",
  "output",
] as const satisfies ReadonlyArray<keyof typeof PIPELINE_WIRES>;

export type PipelinePortEdge = "top" | "bottom" | "left" | "right";

export const PIPELINE_PORTS = [
  {
    key: "invoice-bp-1184",
    x: PIPELINE_X.invoiceRight,
    y: PIPELINE_Y.invoicePorts[0],
    edge: "right",
  },
  {
    key: "invoice-rl-3328",
    x: PIPELINE_X.invoiceRight,
    y: PIPELINE_Y.invoicePorts[1],
    edge: "right",
  },
  {
    key: "invoice-sc-7710",
    x: PIPELINE_X.invoiceRight,
    y: PIPELINE_Y.invoicePorts[2],
    edge: "right",
  },
  {
    key: "stage-01-entry",
    x: PIPELINE_X.stageCenter,
    y: PIPELINE_Y.stageTops[0],
    edge: "top",
  },
  {
    key: "stage-01-exit",
    x: PIPELINE_X.stageCenter,
    y: PIPELINE_Y.stageBottoms[0],
    edge: "bottom",
  },
  {
    key: "stage-02-entry",
    x: PIPELINE_X.stageCenter,
    y: PIPELINE_Y.stageTops[1],
    edge: "top",
  },
  {
    key: "stage-02-exit",
    x: PIPELINE_X.stageCenter,
    y: PIPELINE_Y.stageBottoms[1],
    edge: "bottom",
  },
  {
    key: "stage-03-entry",
    x: PIPELINE_X.stageCenter,
    y: PIPELINE_Y.stageTops[2],
    edge: "top",
  },
  {
    key: "stage-03-exit",
    x: PIPELINE_X.stageRight,
    y: PIPELINE_Y.stageCenters[2],
    edge: "right",
  },
  {
    key: "decision-entry",
    x: PIPELINE_X.outcomeCenter,
    y: PIPELINE_Y.decisionBottom,
    edge: "bottom",
  },
] as const satisfies ReadonlyArray<{
  key: string;
  x: number;
  y: number;
  edge: PipelinePortEdge;
}>;

export const PIPELINE_JUNCTIONS = [
  {
    key: "feeder-top",
    x: PIPELINE_X.spine,
    y: PIPELINE_Y.invoicePorts[0],
  },
  {
    key: "feeder-middle",
    x: PIPELINE_X.spine,
    y: PIPELINE_Y.invoicePorts[1],
  },
  {
    key: "feeder-bottom",
    x: PIPELINE_X.spine,
    y: PIPELINE_Y.invoicePorts[2],
  },
] as const;

export const PIPELINE_PORT_RADIUS = 2.5;
export const PIPELINE_JUNCTION_RADIUS = 2;

/**
 * Phase 14f accuracy corrections. Do not replace these with the older
 * OCR / PO Tolerance / Vendor Check wording: there is no separate OCR engine,
 * matching is vendor-first, and the duplicate check runs in the decision stage.
 */
export const PIPELINE_STAGE_LABELS = [
  "PDF & Scan Extract",
  "Vendor & PO Match",
  "Duplicate & Decision",
] as const;
