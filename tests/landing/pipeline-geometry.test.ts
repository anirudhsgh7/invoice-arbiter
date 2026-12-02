import { describe, expect, it } from "vitest";

import {
  PIPELINE_CYCLE_MS,
  PIPELINE_DECISION_CARD,
  PIPELINE_GUTTER_PCT,
  PIPELINE_JUNCTIONS,
  PIPELINE_JUNCTION_RADIUS,
  PIPELINE_PORT_RADIUS,
  PIPELINE_PORTS,
  PIPELINE_PULSES,
  PIPELINE_RIGHT_GUTTER_PCT,
  PIPELINE_STAGE_LABELS,
  PIPELINE_VERTICAL,
  PIPELINE_VIEWBOX,
  PIPELINE_WIRES,
  PIPELINE_X,
  PIPELINE_Y,
  PIPELINE_ZONES,
} from "../../lib/landing/pipeline-geometry";

type Point = { x: number; y: number };

function startPoint(path: string): Point {
  const match = /^M\s+([\d.]+)\s+([\d.]+)/.exec(path);

  if (!match) {
    throw new Error(`Path has no move command: ${path}`);
  }

  return {
    x: Number(match[1]),
    y: Number(match[2]),
  };
}

function endPoint(path: string): Point {
  const horizontal = /H\s+([\d.]+)\s*$/.exec(path);

  if (horizontal) {
    return {
      x: Number(horizontal[1]),
      y: startPoint(path).y,
    };
  }

  const numbers = path.match(/-?\d+(?:\.\d+)?/g);

  if (!numbers || numbers.length < 2) {
    throw new Error(`Path has no endpoint: ${path}`);
  }

  return {
    x: Number(numbers[numbers.length - 2]),
    y: Number(numbers[numbers.length - 1]),
  };
}

function cubic(path: string): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x: number;
  y: number;
} {
  const match =
    /C\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(
      path,
    );

  if (!match) {
    throw new Error(`Path has no cubic segment: ${path}`);
  }

  return {
    x1: Number(match[1]),
    y1: Number(match[2]),
    x2: Number(match[3]),
    y2: Number(match[4]),
    x: Number(match[5]),
    y: Number(match[6]),
  };
}

describe("hero pipeline geometry", () => {
  it("keeps the 600 x 460 viewBox", () => {
    expect(PIPELINE_VIEWBOX).toEqual({ width: 600, height: 460 });
  });

  it("uses 13% left and 12.333% right gutters and zones that total 100%", () => {
    const { invoices, stages, outcomes } = PIPELINE_ZONES;

    expect(PIPELINE_GUTTER_PCT).toBe(13);
    expect(PIPELINE_RIGHT_GUTTER_PCT).toBeCloseTo(12.333, 3);
    expect(
      invoices.widthPct +
        stages.widthPct +
        outcomes.widthPct +
        PIPELINE_GUTTER_PCT +
        PIPELINE_RIGHT_GUTTER_PCT,
    ).toBeCloseTo(100, 5);
  });

  it("renders 56-72px gutters at 1440 and 1024", () => {
    const left1440 = (PIPELINE_GUTTER_PCT / 100) * 516;
    const left1024 = (PIPELINE_GUTTER_PCT / 100) * 459.52;
    const right1440 = (PIPELINE_RIGHT_GUTTER_PCT / 100) * 516;
    const right1024 = (PIPELINE_RIGHT_GUTTER_PCT / 100) * 459.52;

    for (const gutter of [left1440, left1024, right1440, right1024]) {
      expect(gutter).toBeGreaterThanOrEqual(56);
      expect(gutter).toBeLessThanOrEqual(72);
    }

    expect(left1440).toBeCloseTo(67.08, 2);
    expect(left1024).toBeCloseTo(59.74, 2);
    expect(right1440).toBeCloseTo(63.64, 2);
    expect(right1024).toBeCloseTo(56.67, 2);
  });

  it("aligns the SVG anchors with the zone percentages", () => {
    const { invoices, stages, outcomes } = PIPELINE_ZONES;

    expect(
      ((invoices.leftPct + invoices.widthPct) / 100) *
        PIPELINE_VIEWBOX.width,
    ).toBe(PIPELINE_X.invoiceRight);
    expect(
      (stages.leftPct / 100) * PIPELINE_VIEWBOX.width,
    ).toBe(PIPELINE_X.stageLeft);
    expect(
      ((stages.leftPct + stages.widthPct / 2) / 100) *
        PIPELINE_VIEWBOX.width,
    ).toBe(PIPELINE_X.stageCenter);
    expect(
      ((stages.leftPct + stages.widthPct) / 100) *
        PIPELINE_VIEWBOX.width,
    ).toBe(PIPELINE_X.stageRight);
    expect(
      (outcomes.leftPct / 100) * PIPELINE_VIEWBOX.width,
    ).toBeCloseTo(PIPELINE_X.outcomeLeft, 1);
    expect(
      ((outcomes.leftPct + outcomes.widthPct / 2) / 100) *
        PIPELINE_VIEWBOX.width,
    ).toBeCloseTo(PIPELINE_X.outcomeCenter, 1);
  });

  it("keeps the 3.0s seeded-state cadence inside 2.8-3.2s", () => {
    expect(PIPELINE_CYCLE_MS).toBe(3000);
    expect(PIPELINE_CYCLE_MS).toBeGreaterThanOrEqual(2800);
    expect(PIPELINE_CYCLE_MS).toBeLessThanOrEqual(3200);
  });

  it("keeps the Phase 14f stage labels", () => {
    expect(PIPELINE_STAGE_LABELS).toEqual([
      "PDF & Scan Extract",
      "Vendor & PO Match",
      "Duplicate & Decision",
    ]);
  });

  it("places the fixed decision card at y=177.1 to y=282.9", () => {
    const height =
      (PIPELINE_DECISION_CARD.heightPct / 100) *
      PIPELINE_VIEWBOX.height;
    const width =
      (PIPELINE_DECISION_CARD.widthPct / 100) *
      PIPELINE_VIEWBOX.width;

    expect(PIPELINE_VERTICAL.outcome).toEqual({
      topPct: 0,
      heightPct: 100,
    });
    expect(height).toBeCloseTo(105.8, 5);
    expect(width).toBeCloseTo(136, 1);
    expect(width / height).toBeGreaterThan(1.2);
    expect(
      PIPELINE_DECISION_CARD.centerY - height / 2,
    ).toBeCloseTo(PIPELINE_DECISION_CARD.top, 5);
    expect(
      PIPELINE_DECISION_CARD.centerY + height / 2,
    ).toBeCloseTo(PIPELINE_DECISION_CARD.bottom, 5);
    expect(PIPELINE_Y.decisionTop).toBeCloseTo(177.1, 5);
    expect(PIPELINE_Y.decisionBottom).toBeCloseTo(282.9, 5);
    expect(PIPELINE_X.outcomeCenter).toBe(532);
  });

  it("aligns the invoice and stage ports with card edges", () => {
    const invoiceCenters = PIPELINE_VERTICAL.invoice.topsPct.map(
      (top) =>
        ((top + PIPELINE_VERTICAL.invoice.heightPct / 2) / 100) *
        PIPELINE_VIEWBOX.height,
    );
    const stageTops = PIPELINE_VERTICAL.stage.topsPct.map(
      (top) => (top / 100) * PIPELINE_VIEWBOX.height,
    );
    const stageBottoms = stageTops.map(
      (top) =>
        top +
        (PIPELINE_VERTICAL.stage.heightPct / 100) *
          PIPELINE_VIEWBOX.height,
    );

    expect(invoiceCenters.map((value) => Math.round(value * 10) / 10)).toEqual(
      [127.7, 230, 332.4],
    );
    expect(stageTops.map((value) => Math.round(value * 10) / 10)).toEqual(
      PIPELINE_Y.stageTops,
    );
    expect(
      stageBottoms.map((value) => Math.round(value * 10) / 10),
    ).toEqual(PIPELINE_Y.stageBottoms);

    for (const port of PIPELINE_PORTS) {
      if (port.key.startsWith("invoice-")) {
        expect(port.x).toBe(PIPELINE_X.invoiceRight);
        expect(PIPELINE_Y.invoicePorts).toContain(port.y);
      }

      if (port.key.startsWith("stage-") && port.x === PIPELINE_X.stageCenter) {
        expect(port.x).toBe(PIPELINE_X.stageCenter);
        expect(
          [...PIPELINE_Y.stageTops, ...PIPELINE_Y.stageBottoms].includes(
            port.y,
          ),
        ).toBe(true);
      }
    }
  });

  it("renders ten unique border ports and three spine junctions", () => {
    const borderXs = [
      PIPELINE_X.invoiceRight,
      PIPELINE_X.stageCenter,
      PIPELINE_X.stageRight,
      PIPELINE_X.outcomeCenter,
    ];

    expect(PIPELINE_PORTS).toHaveLength(10);
    expect(
      new Set(PIPELINE_PORTS.map((port) => port.key)).size,
    ).toBe(10);

    for (const port of PIPELINE_PORTS) {
      expect(borderXs).toContain(port.x);
    }

    const portXs: number[] = PIPELINE_PORTS.map((port) => port.x);

    expect(portXs).not.toContain(198);
    expect(portXs).not.toContain(174);
    expect(
      PIPELINE_PORTS.some(
        (port) =>
          port.key === "stage-02-exit" &&
          port.x === PIPELINE_X.stageCenter &&
          port.y === 259.9 &&
          port.edge === "bottom",
      ),
    ).toBe(true);

    expect(PIPELINE_JUNCTIONS).toHaveLength(3);
    expect(
      new Set(PIPELINE_JUNCTIONS.map((junction) => junction.key)).size,
    ).toBe(3);

    for (const junction of PIPELINE_JUNCTIONS) {
      expect(junction.x).toBe(PIPELINE_X.spine);
      expect(PIPELINE_Y.invoicePorts).toContain(junction.y);
    }

    expect(PIPELINE_PORT_RADIUS).toBe(2.5);
    expect(PIPELINE_JUNCTION_RADIUS).toBe(2);
  });

  it("wires the horizontal feeders, spine, arch, chain, and output", () => {
    expect(startPoint(PIPELINE_WIRES.inputTop)).toEqual({
      x: PIPELINE_X.invoiceRight,
      y: PIPELINE_Y.invoicePorts[0],
    });
    expect(endPoint(PIPELINE_WIRES.inputTop)).toEqual({
      x: PIPELINE_X.spine,
      y: PIPELINE_Y.invoicePorts[0],
    });
    expect(startPoint(PIPELINE_WIRES.inputMiddle)).toEqual({
      x: PIPELINE_X.invoiceRight,
      y: PIPELINE_Y.invoicePorts[1],
    });
    expect(endPoint(PIPELINE_WIRES.inputMiddle)).toEqual({
      x: PIPELINE_X.spine,
      y: PIPELINE_Y.invoicePorts[1],
    });
    expect(startPoint(PIPELINE_WIRES.inputBottom)).toEqual({
      x: PIPELINE_X.invoiceRight,
      y: PIPELINE_Y.invoicePorts[2],
    });
    expect(endPoint(PIPELINE_WIRES.inputBottom)).toEqual({
      x: PIPELINE_X.spine,
      y: PIPELINE_Y.invoicePorts[2],
    });

    const spineStart = startPoint(PIPELINE_WIRES.spine);
    const spineEnd = endPoint(PIPELINE_WIRES.spine);

    expect(spineStart).toEqual({
      x: PIPELINE_X.spine,
      y: PIPELINE_Y.spineBottom,
    });
    expect(spineEnd).toEqual({
      x: PIPELINE_X.spine,
      y: PIPELINE_Y.spineTop,
    });
    expect(spineStart.y).toBeGreaterThan(spineEnd.y);

    const arch = cubic(PIPELINE_WIRES.intakeToStage1);
    const archStart = startPoint(PIPELINE_WIRES.intakeToStage1);
    const archEnd = endPoint(PIPELINE_WIRES.intakeToStage1);

    expect(archStart).toEqual({
      x: PIPELINE_X.spine,
      y: PIPELINE_Y.spineTop,
    });
    expect(archEnd).toEqual({
      x: PIPELINE_X.stageCenter,
      y: PIPELINE_Y.stageTops[0],
    });
    expect(arch.x1).toBe(archStart.x);
    expect(arch.x2).toBe(archEnd.x);
    expect(arch.y1).toBe(34);
    expect(arch.y2).toBe(34);

    for (const [index, path] of [
      PIPELINE_WIRES.stage1To2,
      PIPELINE_WIRES.stage2To3,
    ].entries()) {
      const start = startPoint(path);
      const end = endPoint(path);

      expect(start).toEqual({
        x: PIPELINE_X.stageCenter,
        y: PIPELINE_Y.stageBottoms[index],
      });
      expect(end).toEqual({
        x: PIPELINE_X.stageCenter,
        y: PIPELINE_Y.stageTops[index + 1],
      });
    }

    const output = cubic(PIPELINE_WIRES.output);
    const outputStart = startPoint(PIPELINE_WIRES.output);
    const outputEnd = endPoint(PIPELINE_WIRES.output);

    expect(outputStart).toEqual({
      x: PIPELINE_X.stageRight,
      y: PIPELINE_Y.stageCenters[2],
    });
    expect(outputEnd).toEqual({
      x: PIPELINE_X.outcomeCenter,
      y: PIPELINE_Y.decisionBottom,
    });
    expect(output.y1).toBe(outputStart.y);
    expect(output.x2).toBe(outputEnd.x);
    expect(output.x1).toBe(474);
    expect(output.y2).toBe(327);
  });

  it("defines the eight pulse paths in drawing order", () => {
    expect(PIPELINE_PULSES).toHaveLength(8);
    expect(new Set(PIPELINE_PULSES).size).toBe(8);
    expect([...PIPELINE_PULSES]).toEqual([
      "inputTop",
      "inputMiddle",
      "inputBottom",
      "spine",
      "intakeToStage1",
      "stage1To2",
      "stage2To3",
      "output",
    ]);

    for (const key of PIPELINE_PULSES) {
      expect(typeof PIPELINE_WIRES[key]).toBe("string");
    }
  });
});
