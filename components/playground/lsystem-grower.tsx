"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * L-system plant grower - spec §11.4's anchor toy: "the garden metaphor made
 * literal in code," so this is real recursion (an axiom + rewrite rules,
 * expanded N times, then turtle-drawn), not a hardcoded shape.
 *
 * Classic bracketed-plant production (Prusinkiewicz & Lindenmayer). `X` marks
 * a growth point (rewritten every iteration, so it only survives to the final
 * string at branch tips - that's what makes "draw a bud at every remaining X"
 * correct without tracking depth separately) and `F` a stem segment that
 * itself doubles per iteration, which is what makes the plant denser rather
 * than just longer as iterations increase.
 */
const AXIOM = "X";
const RULES: Record<string, string> = {
  X: "F+[[X]-X]-F[-FX]+X",
  F: "FF",
};

const MIN_ITERATIONS = 1;
const MAX_ITERATIONS = 6;
const DEFAULT_ITERATIONS = 4;

const MIN_ANGLE = 12;
const MAX_ANGLE = 34;
const DEFAULT_ANGLE = 22;

/** String length roughly ×4 per iteration (measured, not assumed - see the
 * node check that picked MAX_ITERATIONS=6 at ~25k chars / ~6k segments,
 * still cheap for a one-shot 2D canvas draw). Step shrinks to match, so the
 * plant fills roughly the same canvas area at any iteration count. */
function stepLengthFor(iterations: number): number {
  return 46 / Math.pow(1.55, iterations - 1);
}

function expandLSystem(axiom: string, iterations: number): string {
  let current = axiom;
  for (let i = 0; i < iterations; i++) {
    current = current
      .split("")
      .map((char) => RULES[char] ?? char)
      .join("");
  }
  return current;
}

type DrawOp =
  | { type: "line"; x1: number; y1: number; x2: number; y2: number }
  | { type: "bud"; x: number; y: number };

type PlantGeometry = {
  ops: DrawOp[];
  segmentCount: number;
  budCount: number;
};

/**
 * Turtle-interprets the expanded string into draw ops in *local* units
 * (origin at the plant's base, +y up). A small random jitter on every turn
 * makes each planting look like an individual specimen rather than a stamp,
 * without touching the recursion itself.
 */
function turtleInterpret(lsystemString: string, angleDeg: number, stepLength: number): PlantGeometry {
  const angleRad = (angleDeg * Math.PI) / 180;
  const jitterRad = (2.5 * Math.PI) / 180;

  let x = 0;
  let y = 0;
  let heading = -Math.PI / 2; // up
  const stack: { x: number; y: number; heading: number }[] = [];
  const ops: DrawOp[] = [];
  let segmentCount = 0;
  let budCount = 0;

  for (const char of lsystemString) {
    switch (char) {
      case "F": {
        const nx = x + Math.cos(heading) * stepLength;
        const ny = y + Math.sin(heading) * stepLength;
        ops.push({ type: "line", x1: x, y1: y, x2: nx, y2: ny });
        x = nx;
        y = ny;
        segmentCount++;
        break;
      }
      case "+":
        heading -= angleRad + (Math.random() - 0.5) * jitterRad;
        break;
      case "-":
        heading += angleRad + (Math.random() - 0.5) * jitterRad;
        break;
      case "[":
        stack.push({ x, y, heading });
        break;
      case "]": {
        const popped = stack.pop();
        if (popped) {
          x = popped.x;
          y = popped.y;
          heading = popped.heading;
        }
        break;
      }
      case "X":
        ops.push({ type: "bud", x, y });
        budCount++;
        break;
      default:
        break;
    }
  }

  return { ops, segmentCount, budCount };
}

/** Fits the local-unit geometry into a canvas of the given size, base-anchored bottom-center. */
function projectToCanvas(
  geometry: PlantGeometry,
  width: number,
  height: number,
): DrawOp[] {
  const padding = 16;
  let minX = 0;
  let maxX = 0;
  let minY = 0;

  for (const op of geometry.ops) {
    if (op.type === "line") {
      minX = Math.min(minX, op.x1, op.x2);
      maxX = Math.max(maxX, op.x1, op.x2);
      minY = Math.min(minY, op.y1, op.y2);
    } else {
      minX = Math.min(minX, op.x);
      maxX = Math.max(maxX, op.x);
      minY = Math.min(minY, op.y);
    }
  }

  const halfWidth = Math.max(Math.abs(minX), Math.abs(maxX), 1);
  const totalHeight = Math.max(-minY, 1);

  const scale = Math.min((width - padding * 2) / (halfWidth * 2), (height - padding * 2) / totalHeight);

  const originX = width / 2;
  const originY = height - padding;

  return geometry.ops.map((op) =>
    op.type === "line"
      ? {
          type: "line",
          x1: originX + op.x1 * scale,
          y1: originY + op.y1 * scale,
          x2: originX + op.x2 * scale,
          y2: originY + op.y2 * scale,
        }
      : {
          type: "bud",
          x: originX + op.x * scale,
          y: originY + op.y * scale,
        },
  );
}

function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#3f5137";
}

const GROW_DURATION_MS = 1100;

export function LSystemGrower() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | undefined>(undefined);

  const [iterations, setIterations] = useState(DEFAULT_ITERATIONS);
  const [angle, setAngle] = useState(DEFAULT_ANGLE);
  const [status, setStatus] = useState("");

  const plant = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    if (animationFrameRef.current !== undefined) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = undefined;
    }

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = rect.width;
    const height = rect.height;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const lsystemString = expandLSystem(AXIOM, iterations);
    const geometry = turtleInterpret(lsystemString, angle, stepLengthFor(iterations));
    const ops = projectToCanvas(geometry, width, height);

    const stemColor = readToken("--brand");
    const budColor = readToken("--accent");

    setStatus(
      `Grown: ${geometry.segmentCount} stem segments, ${geometry.budCount} buds, ${iterations} iteration${
        iterations === 1 ? "" : "s"
      } at ${angle}°.`,
    );

    function render(visibleCount: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = stemColor;
      ctx.lineWidth = 1.5;

      for (let i = 0; i < visibleCount; i++) {
        const op = ops[i];
        if (op.type === "line") {
          ctx.beginPath();
          ctx.moveTo(op.x1, op.y1);
          ctx.lineTo(op.x2, op.y2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.fillStyle = budColor;
          ctx.arc(op.x, op.y, 2.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      render(ops.length);
      return;
    }

    const start = performance.now();
    function step(now: number) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / GROW_DURATION_MS);
      const visibleCount = Math.floor(progress * ops.length);
      render(visibleCount);
      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(step);
      } else {
        animationFrameRef.current = undefined;
      }
    }
    animationFrameRef.current = requestAnimationFrame(step);
  }, [angle, iterations]);

  useEffect(() => {
    plant();
    return () => {
      if (animationFrameRef.current !== undefined) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div
        ref={containerRef}
        className="h-64 w-full overflow-hidden rounded-card border border-border bg-inset"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="block" />
      </div>

      {/* text-muted, not text-faint: --text-faint/--bg measures 3.73:1 in
          dark mode, below WCAG AA's 4.5:1 for text (caught live by this
          page's own contrast lab) - same fix site-footer.tsx already made. */}
      <p aria-live="polite" className="mt-3 min-h-4 font-mono text-label text-text-muted">
        {status}
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-label text-text-muted">
          <span className="flex items-center justify-between">
            <span>Iterations</span>
            <span className="font-mono text-text-muted">{iterations}</span>
          </span>
          <input
            type="range"
            min={MIN_ITERATIONS}
            max={MAX_ITERATIONS}
            step={1}
            value={iterations}
            onChange={(event) => setIterations(Number(event.target.value))}
            className="mt-2 w-full accent-brand"
          />
        </label>

        <label className="block text-label text-text-muted">
          <span className="flex items-center justify-between">
            <span>Branch angle</span>
            <span className="font-mono text-text-muted">{angle}°</span>
          </span>
          <input
            type="range"
            min={MIN_ANGLE}
            max={MAX_ANGLE}
            step={1}
            value={angle}
            onChange={(event) => setAngle(Number(event.target.value))}
            className="mt-2 w-full accent-brand"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={plant}
        className="transition-interactive mt-4 inline-flex items-center gap-2 rounded-full border border-brand px-4 py-2 text-body font-medium text-brand hover:bg-brand hover:text-on-brand"
      >
        Plant
      </button>
    </div>
  );
}
