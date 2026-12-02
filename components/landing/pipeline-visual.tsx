"use client";

import { useEffect, useState } from "react";

import {
  landingPipelineCases,
  type LandingPipelineCase,
} from "@/lib/landing/demo-cases";
import {
  PIPELINE_CYCLE_MS,
  PIPELINE_DECISION_CARD,
  PIPELINE_JUNCTIONS,
  PIPELINE_JUNCTION_RADIUS,
  PIPELINE_PORT_RADIUS,
  PIPELINE_PORTS,
  PIPELINE_PULSES,
  PIPELINE_STAGE_LABELS,
  PIPELINE_VERTICAL,
  PIPELINE_VIEWBOX,
  PIPELINE_WIRES,
  PIPELINE_ZONES,
} from "@/lib/landing/pipeline-geometry";
import {
  decisionLabel,
  formatCompactCents,
} from "@/lib/run/format";

const PULSE_CLASSES: Record<(typeof PIPELINE_PULSES)[number], string> = {
  inputTop: "ia-wire-pulse--cobalt",
  inputMiddle: "ia-wire-pulse--one",
  inputBottom: "ia-wire-pulse--two",
  spine: "ia-wire-pulse--bus",
  intakeToStage1: "ia-wire-pulse--arch",
  stage1To2: "ia-wire-pulse--stage-one",
  stage2To3: "ia-wire-pulse--stage-two",
  output: "ia-wire-pulse--output",
};

function toneFor(decision: LandingPipelineCase["decision"]) {
  if (decision === "auto_approved") {
    return "approved";
  }

  if (decision === "needs_review") {
    return "review";
  }

  return "rejected";
}

function OutcomeCard({
  item,
  active,
  card = false,
}: {
  item: LandingPipelineCase;
  active: boolean;
  card?: boolean;
}) {
  const tone = toneFor(item.decision);

  return (
    <article
      className={card ? "ia-outcome ia-outcome-card" : "ia-outcome"}
      data-tone={tone}
      data-active={active ? "true" : "false"}
      style={
        card
          ? { height: `${PIPELINE_DECISION_CARD.heightPct}%` }
          : undefined
      }
    >
      <span className={`ia-status ia-status--${tone}`}>
        <span className="ia-status__dot" aria-hidden="true" />
        {decisionLabel(item.decision)}
      </span>
      <div className="ia-outcome__row">
        <span>{item.invoiceNumber}</span>
        <span>{formatCompactCents(item.amountCents)}</span>
      </div>
      <p className="ia-outcome__reason">{item.reasonLabel}</p>
    </article>
  );
}

function InvoiceCard({
  item,
  index,
  active,
}: {
  item: LandingPipelineCase;
  index: number;
  active: boolean;
}) {
  return (
    <div
      className="ia-invoice"
      data-index={index}
      data-active={active ? "true" : "false"}
      style={{
        top: `${PIPELINE_VERTICAL.invoice.topsPct[index]}%`,
        height: `${PIPELINE_VERTICAL.invoice.heightPct}%`,
        width: `${PIPELINE_ZONES.invoices.widthPct}%`,
      }}
    >
      <div className="ia-invoice__row">
        <span className="ia-invoice__id">{item.invoiceNumber}</span>
        <span className="ia-invoice__amount">
          {formatCompactCents(item.amountCents)}
        </span>
      </div>
      <span className="ia-invoice__label">Incoming PDF</span>
    </div>
  );
}

export function PipelineVisual() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let timer: number | null = null;

    function stop() {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function sync() {
      stop();

      if (motionQuery.matches || document.visibilityState === "hidden") {
        return;
      }

      timer = window.setInterval(() => {
        setActive(
          (current) => (current + 1) % landingPipelineCases.length,
        );
      }, PIPELINE_CYCLE_MS);
    }

    sync();
    motionQuery.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);

    return () => {
      stop();
      motionQuery.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const screenReaderSummary = landingPipelineCases
    .map(
      (item) =>
        `${item.invoiceNumber} for ${formatCompactCents(item.amountCents)}: ${decisionLabel(item.decision)}, ${item.reasonLabel}.`,
    )
    .join(" ");

  return (
    <figure className="ia-pipeline">
      <div className="ia-pipeline__grid" aria-hidden="true" />

      <div className="ia-pipeline__desktop" aria-hidden="true">
        <svg
          className="ia-pipeline__wires"
          viewBox={`0 0 ${PIPELINE_VIEWBOX.width} ${PIPELINE_VIEWBOX.height}`}
          fill="none"
          focusable="false"
        >
          <path
            className="ia-wire"
            data-wire="inputTop"
            d={PIPELINE_WIRES.inputTop}
          />
          <path
            className="ia-wire"
            data-wire="inputMiddle"
            d={PIPELINE_WIRES.inputMiddle}
          />
          <path
            className="ia-wire"
            data-wire="inputBottom"
            d={PIPELINE_WIRES.inputBottom}
          />
          <path
            className="ia-wire"
            data-wire="spine"
            d={PIPELINE_WIRES.spine}
          />
          <path
            className="ia-wire"
            data-wire="intakeToStage1"
            d={PIPELINE_WIRES.intakeToStage1}
          />
          <path
            className="ia-wire"
            data-wire="stage1To2"
            d={PIPELINE_WIRES.stage1To2}
          />
          <path
            className="ia-wire"
            data-wire="stage2To3"
            d={PIPELINE_WIRES.stage2To3}
          />
          <path
            className="ia-wire"
            data-wire="output"
            d={PIPELINE_WIRES.output}
          />

          {PIPELINE_PULSES.map((key) => (
            <path
              key={key}
              className={`ia-wire-pulse ${PULSE_CLASSES[key]}`}
              data-pulse={key}
              d={PIPELINE_WIRES[key]}
              pathLength="100"
            />
          ))}
        </svg>

        {landingPipelineCases.map((item, index) => (
          <InvoiceCard
            key={item.invoiceNumber}
            item={item}
            index={index}
            active={index === active}
          />
        ))}

        {PIPELINE_STAGE_LABELS.map((label, index) => (
          <div
            key={label}
            className="ia-node"
            data-index={index}
            style={{
              top: `${PIPELINE_VERTICAL.stage.topsPct[index]}%`,
              height: `${PIPELINE_VERTICAL.stage.heightPct}%`,
              left: `${PIPELINE_ZONES.stages.leftPct}%`,
              width: `${PIPELINE_ZONES.stages.widthPct}%`,
            }}
          >
            <span className="ia-node__number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span>{label}</span>
          </div>
        ))}

        <div
          className="ia-outcomes"
          style={{
            top: `${PIPELINE_VERTICAL.outcome.topPct}%`,
            height: `${PIPELINE_VERTICAL.outcome.heightPct}%`,
            left: `${PIPELINE_ZONES.outcomes.leftPct}%`,
            width: `${PIPELINE_ZONES.outcomes.widthPct}%`,
          }}
        >
          {landingPipelineCases.map((item, index) => (
            <OutcomeCard
              key={item.invoiceNumber}
              item={item}
              active={index === active}
              card
            />
          ))}
        </div>

        <svg
          className="ia-pipeline__ports"
          viewBox={`0 0 ${PIPELINE_VIEWBOX.width} ${PIPELINE_VIEWBOX.height}`}
          focusable="false"
        >
          {PIPELINE_PORTS.map((port) => (
            <circle
              key={port.key}
              className="ia-port-dot"
              data-port={port.key}
              cx={port.x}
              cy={port.y}
              r={PIPELINE_PORT_RADIUS}
            />
          ))}
          {PIPELINE_JUNCTIONS.map((junction) => (
            <circle
              key={junction.key}
              className="ia-junction-dot"
              data-junction={junction.key}
              cx={junction.x}
              cy={junction.y}
              r={PIPELINE_JUNCTION_RADIUS}
            />
          ))}
        </svg>
      </div>

      <div className="ia-pipeline__mobile" aria-hidden="true">
        <div className="ia-mobile-group">
          <span className="ia-mobile-label">Incoming invoices</span>
          <div className="ia-mobile-invoices">
            {landingPipelineCases.map((item, index) => (
              <div
                className="ia-mobile-invoice"
                data-active={index === active ? "true" : "false"}
                key={item.invoiceNumber}
              >
                <span className="ia-mobile-invoice__id">
                  {item.invoiceNumber}
                </span>
                <span className="ia-mobile-invoice__amount">
                  {formatCompactCents(item.amountCents)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="ia-mobile-flow" aria-hidden="true">
          <span className="ia-mobile-flow__line" />
          <span className="ia-mobile-flow__pulse" />
        </div>

        <ol className="ia-mobile-nodes">
          {PIPELINE_STAGE_LABELS.map((label, index) => (
            <li key={label}>
              <span className="ia-node__number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ol>

        <div className="ia-mobile-flow" aria-hidden="true">
          <span className="ia-mobile-flow__line" />
          <span className="ia-mobile-flow__pulse" />
        </div>

        <div className="ia-mobile-group">
          <span className="ia-mobile-label">Decision</span>
          <div className="ia-outcomes ia-outcomes--mobile">
            {landingPipelineCases.map((item, index) => (
              <OutcomeCard
                key={item.invoiceNumber}
                item={item}
                active={index === active}
              />
            ))}
          </div>
        </div>
      </div>

      <figcaption id="ia-pipeline-caption" className="ia-pipeline__caption">
        Seeded examples · representative checks, not an execution trace.
        <span className="sr-only">{screenReaderSummary}</span>
      </figcaption>
    </figure>
  );
}
