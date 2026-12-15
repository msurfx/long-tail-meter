"use client";

import rough from "roughjs";
import type { Drawable, Options } from "roughjs/bin/core";
import { useMemo } from "react";

const gen = rough.generator();

/** Renders a rough.js drawable as SVG paths that draw themselves in like chalk. */
function Paths({ drawable, delay = 0, animate = true }: { drawable: Drawable; delay?: number; animate?: boolean }) {
  const paths = gen.toPaths(drawable);
  return (
    <>
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          fill={p.fill ?? "none"}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className={animate && p.fill === "none" ? "chalk-draw" : p.fill !== "none" ? "chalk-fade" : undefined}
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </>
  );
}

// Clean strokes: roughness 0 gives smooth lines; the draw-in animation stays.
const chalk = (o: Options = {}): Options => ({ stroke: "currentColor", strokeWidth: 2.2, seed: 7, ...o, roughness: 0, bowing: 0, fillStyle: "solid" });

/** A chalk line chart. series: arrays of y values on a shared x axis. */
export function ChalkLines({
  series,
  width = 520,
  height = 220,
  baseline,
  labels,
}: {
  series: { values: number[]; color: string; label: string }[];
  width?: number;
  height?: number;
  baseline?: number;
  labels?: string[];
}) {
  const pad = { l: 52, r: 12, t: 12, b: 24 };
  const all = series.flatMap((s) => s.values);
  const min = Math.min(...all, baseline ?? Infinity);
  const max = Math.max(...all, baseline ?? -Infinity);
  const span = max - min || 1;
  const x = (i: number, n: number) => pad.l + (i / Math.max(1, n - 1)) * (width - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - min) / span) * (height - pad.t - pad.b);
  const ticks = [min, min + span / 2, max];

  const drawables = useMemo(
    () =>
      series.map((s, si) =>
        gen.linearPath(
          s.values.map((v, i) => [x(i, s.values.length), y(v)] as [number, number]),
          chalk({ stroke: s.color, strokeWidth: 2.6, seed: 11 + si }),
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(series), width, height],
  );

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Narrative trend chart">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={0.08} />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.6}>
            {Math.abs(t) >= 10 ? t.toFixed(0) : Math.abs(t) >= 1 ? t.toFixed(2) : t.toPrecision(2)}
          </text>
        </g>
      ))}
      {baseline != null && (
        <line x1={pad.l} x2={width - pad.r} y1={y(baseline)} y2={y(baseline)} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 5" />
      )}
      {drawables.map((d, i) => (
        <Paths key={i} drawable={d} delay={i * 0.25} />
      ))}
      {labels?.map((l, i) => (
        <text key={l} x={x(i, labels.length)} y={height - 6} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.6}>
          {l}
        </text>
      ))}
    </svg>
  );
}

/** Small chalk sparkline. */
export function ChalkSpark({ values, color, width = 120, height = 36 }: { values: number[]; color?: string; width?: number; height?: number }) {
  const d = useMemo(() => {
    if (values.length < 2) return null;
    const step = Math.max(1, Math.floor(values.length / 40));
    const pts = values.filter((_, i) => i % step === 0);
    const min = Math.min(...pts);
    const span = Math.max(...pts) - min || 1;
    const up = values[values.length - 1] >= values[0];
    return gen.linearPath(
      pts.map((v, i) => [2 + (i / (pts.length - 1)) * (width - 4), 3 + (1 - (v - min) / span) * (height - 6)] as [number, number]),
      chalk({ stroke: color ?? (up ? "#14f195" : "#ff8fab"), strokeWidth: 1.8, roughness: 0.8 }),
    );
  }, [values, color, width, height]);
  if (!d) return null;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden>
      <Paths drawable={d} />
    </svg>
  );
}

/** Ring gauge (0..100) drawn in chalk, with a dust puff when it lands. */
export function ChalkRing({ value, size = 76, color = "#14f195", label }: { value: number; size?: number; color?: string; label?: string }) {
  const r = size / 2 - 8;
  const c = size / 2;
  const v = Math.max(0, Math.min(100, value));
  const drawables = useMemo(() => {
    const track = gen.circle(c, c, r * 2, chalk({ stroke: "currentColor", strokeWidth: 1.2, roughness: 0.6 }));
    const end = -Math.PI / 2 + (v / 100) * Math.PI * 2;
    const arc = gen.arc(c, c, r * 2, r * 2, -Math.PI / 2, Math.max(-Math.PI / 2 + 0.05, end), false, chalk({ stroke: color, strokeWidth: 6, roughness: 0.9 }));
    return [track, arc];
  }, [c, r, v, color]);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-label={`${Math.round(v)} out of 100`}>
        <g opacity={0.35}>
          <Paths drawable={drawables[0]} animate={false} />
        </g>
        <Paths drawable={drawables[1]} />
        <circle cx={c} cy={c} r={r} fill="currentColor" opacity={0} className="dust" style={{ animationDelay: "1.2s" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-none">
        <span className="font-bold" style={{ fontSize: size * 0.26 }}>
          {Math.round(v)}
        </span>
        {label && <span className="sr-only">{label}</span>}
      </div>
    </div>
  );
}

/** Horizontal chalk bar (0..100). */
export function ChalkBar({ value, color = "#9945ff", width = 160, height = 14 }: { value: number | null; color?: string; width?: number; height?: number }) {
  const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  const d = useMemo(
    () => gen.rectangle(1, 2, Math.max(2, (v / 100) * (width - 2)), height - 4, chalk({ stroke: color, fill: color, strokeWidth: 1.4, roughness: 0.8 })),
    [v, color, width, height],
  );
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" aria-label={value == null ? "no data" : `${Math.round(v)} of 100`}>
      <rect x={1} y={2} width={width - 2} height={height - 4} rx={3} fill="currentColor" opacity={0.06} />
      {value != null && <Paths drawable={d} />}
    </svg>
  );
}

/** Vertical chalk columns with a dashed target line (from the "reach vs target" panel). */
export function ChalkColumns({
  items,
  target = 70,
  width = 520,
  height = 230,
}: {
  items: { id?: string; label: string; value: number; color: string; image?: string | null }[];
  target?: number;
  width?: number;
  height?: number;
}) {
  const pad = { l: 28, r: 8, t: 18, b: 44 };
  const bw = (width - pad.l - pad.r) / Math.max(1, items.length);
  const y = (v: number) => pad.t + (1 - v / 100) * (height - pad.t - pad.b);
  const drawables = useMemo(
    () =>
      items.map((it, i) =>
        gen.rectangle(pad.l + i * bw + bw * 0.18, y(it.value), bw * 0.64, y(0) - y(it.value), chalk({ stroke: "#0b0b0b", fill: it.color, fillStyle: "solid", strokeWidth: 2, roughness: 1, seed: 3 + i })),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(items), width, height],
  );
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Meter score by coin">
      {[0, 50, 100].map((t) => (
        <text key={t} x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.6}>
          {t}
        </text>
      ))}
      <line x1={pad.l} x2={width - pad.r} y1={y(target)} y2={y(target)} stroke="#14f195" strokeWidth={1.5} strokeDasharray="6 5" />
      <text x={width - pad.r} y={y(target) - 5} textAnchor="end" fontSize={11} fill="#14f195">
        hot zone {target}+
      </text>
      {drawables.map((d, i) => (
        <a key={i} href={items[i].id ? `/coin/${items[i].id}` : undefined} aria-label={`Open ${items[i].label}`}>
        <g className="chalk-fade cursor-pointer" style={{ animationDelay: `${i * 0.06}s` }}>
          <Paths drawable={d} animate={false} />
          <text x={pad.l + i * bw + bw / 2} y={y(items[i].value) - 5} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">
            {items[i].value}
          </text>
          {items[i].image && (
            <image href={items[i].image!} x={pad.l + i * bw + bw / 2 - 9} y={height - pad.b + 6} width={18} height={18} clipPath="circle(9px at 9px 9px)" />
          )}
          <text x={pad.l + i * bw + bw / 2} y={height - 6} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.8}>
            {items[i].label}
          </text>
        </g>
        </a>
      ))}
    </svg>
  );
}
