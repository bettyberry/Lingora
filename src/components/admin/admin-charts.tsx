"use client";

import { useMemo, useState } from "react";
import type {
  AdminGrowthPoint,
  AdminSkillSlice,
} from "@/lib/data/admin-queries";

/* -------------------------------------------------------------------------- */
/* Smooth cubic bezier path helper                                            */
/* -------------------------------------------------------------------------- */

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;

  let d = `M ${points[0]!.x.toFixed(2)} ${points[0]!.y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

/* -------------------------------------------------------------------------- */
/* KPI Sparkline                                                              */
/* -------------------------------------------------------------------------- */

export function KpiSparkline({
  values,
  stroke,
  gradientId,
  fillTop,
}: {
  values: number[];
  stroke: string;
  gradientId: string;
  fillTop: string;
}) {
  const { linePath, areaPath } = useMemo(() => {
    const width = 220;
    const height = 40;
    const safe = values.length > 1 ? values : [1, 2, 1.8, 2.5, 2.3, 3.1];
    const min = Math.min(...safe);
    const max = Math.max(...safe);
    const span = Math.max(1, max - min);

    const pts = safe.map((val, idx) => ({
      x: (idx / (safe.length - 1)) * width,
      y: height - 5 - ((val - min) / span) * (height - 12),
    }));

    const line = buildSmoothPath(pts);
    const area = `${line} L ${width} ${height} L 0 ${height} Z`;
    return { linePath: line, areaPath: area };
  }, [values]);

  return (
    <svg
      viewBox="0 0 220 40"
      preserveAspectRatio="none"
      className="h-9 w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillTop} stopOpacity="0.45" />
          <stop offset="100%" stopColor={fillTop} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Platform Growth Area Chart                                                 */
/* -------------------------------------------------------------------------- */

function formatCompactAxis(value: number): string {
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(Math.round(value));
}

export function PlatformGrowthChart({
  data,
  metricLabel = "users",
}: {
  data: AdminGrowthPoint[];
  metricLabel?: "users" | "sessions" | "messages";
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 240;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const computed = useMemo(() => {
    const safe =
      data.length > 0
        ? data
        : [{ label: "Today", users: 0, sessions: 0, messages: 0 }];
    const rawValues = safe.map((d) =>
      metricLabel === "sessions"
        ? d.sessions
        : metricLabel === "messages"
          ? d.messages
          : d.users
    );
    const maxVal = Math.max(4, ...rawValues);
    const niceMax = Math.ceil(maxVal / 4) * 4;
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));

    const pts = safe.map((item, idx) => {
      const val = rawValues[idx] ?? 0;
      const x =
        safe.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (safe.length - 1)) * plotW;
      const y = padTop + plotH - (val / Math.max(1, niceMax)) * plotH;
      return { x, y, val, label: item.label };
    });

    const line = buildSmoothPath(pts);
    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1]!.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} L ${pts[0]!.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} Z`
        : "";

    // Pick up to 6 evenly spaced X-axis labels
    const labelIndices: number[] = [];
    if (pts.length <= 6) {
      pts.forEach((_, idx) => labelIndices.push(idx));
    } else {
      const step = (pts.length - 1) / 4;
      for (let i = 0; i < 5; i += 1) {
        labelIndices.push(Math.round(i * step));
      }
    }

    return { pts, line, area, yTicks, niceMax, labelIndices };
  }, [data, metricLabel, plotH, plotW]);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx < computed.pts.length
      ? hoveredIdx
      : Math.max(0, computed.pts.length - 1);
  const activePoint = computed.pts[activeIdx];

  const tooltipLeftPct = activePoint
    ? Math.min(82, Math.max(12, (activePoint.x / width) * 100))
    : 82;
  const tooltipTopPct = activePoint
    ? Math.max(4, (activePoint.y / height) * 100 - 18)
    : 10;

  return (
    <div className="relative w-full select-none">
      {activePoint ? (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl border border-[#ECE7FA] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E1740] shadow-[0_8px_24px_rgba(61,33,144,0.12)] transition-all duration-150"
          style={{ left: `${tooltipLeftPct}%`, top: `${tooltipTopPct}%` }}
        >
          {activePoint.val.toLocaleString("en-US")} {metricLabel}
          <span className="ml-1.5 font-medium text-[#7B7496]">
            {activePoint.label}
          </span>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[220px] w-full sm:h-[250px]"
        role="img"
        aria-label={`Platform growth chart showing ${metricLabel}`}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="lingoraGrowthFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6D41E8" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#A285FA" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#A285FA" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines & Y labels */}
        {computed.yTicks.map((tick) => {
          const y =
            padTop + plotH - (tick / Math.max(1, computed.niceMax)) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#EFEBF9"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-[#7A7298] text-[11px] font-medium"
              >
                {formatCompactAxis(tick)}
              </text>
            </g>
          );
        })}

        {/* Vertical guide for active point */}
        {activePoint ? (
          <line
            x1={activePoint.x}
            y1={activePoint.y}
            x2={activePoint.x}
            y2={padTop + plotH}
            stroke="#C9BAF6"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        ) : null}

        {/* Area and Line */}
        <path d={computed.area} fill="url(#lingoraGrowthFill)" />
        <path
          d={computed.line}
          fill="none"
          stroke="#5B32D6"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active highlight marker */}
        {activePoint ? (
          <g>
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="8"
              fill="#653AE4"
              fillOpacity="0.16"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.8"
              fill="#5B32D6"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </g>
        ) : null}

        {/* X-axis labels */}
        {computed.labelIndices.map((idx) => {
          const pt = computed.pts[idx];
          if (!pt) return null;
          return (
            <text
              key={`${pt.label}-${idx}`}
              x={pt.x}
              y={height - 10}
              textAnchor={
                idx === 0
                  ? "start"
                  : idx === computed.pts.length - 1
                    ? "end"
                    : "middle"
              }
              className="fill-[#7A7298] text-[11px] font-medium"
            >
              {pt.label}
            </text>
          );
        })}

        {/* Interactive hit targets */}
        {computed.pts.map((pt, idx) => {
          const prevX = idx > 0 ? computed.pts[idx - 1]!.x : padLeft;
          const nextX =
            idx < computed.pts.length - 1
              ? computed.pts[idx + 1]!.x
              : width - padRight;
          const rectX = idx === 0 ? padLeft : (prevX + pt.x) / 2;
          const rectW =
            idx === computed.pts.length - 1
              ? width - padRight - rectX
              : (pt.x + nextX) / 2 - rectX;
          return (
            <rect
              key={`hit-${idx}`}
              x={rectX}
              y={padTop}
              width={Math.max(8, rectW)}
              height={plotH}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
            />
          );
        })}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Top Skills Practiced Donut Chart                                           */
/* -------------------------------------------------------------------------- */

export function SkillsDonutChart({
  slices,
}: {
  slices: AdminSkillSlice[];
}) {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const safeSlices = useMemo(
    () =>
      slices.length > 0
        ? slices
        : [
            {
              label: "No sessions yet",
              count: 0,
              percent: 100,
              color: "#D6CEF5",
            },
          ],
    [slices]
  );

  const total = safeSlices.reduce((sum, s) => sum + s.percent, 0) || 100;
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let offset = 0;
    return safeSlices.map((slice) => {
      const length = (slice.percent / total) * circumference;
      const seg = {
        ...slice,
        dasharray: `${Math.max(0, length - 1.5)} ${circumference}`,
        dashoffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [circumference, safeSlices, total]);

  const featured = safeSlices[activeIndex] ?? safeSlices[0]!;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative h-[168px] w-[168px] shrink-0">
        <svg
          viewBox="0 0 180 180"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label="Top skills practiced donut chart"
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#F2EEFC"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg, idx) => (
            <circle
              key={seg.label}
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={activeIndex === idx ? strokeWidth + 3 : strokeWidth}
              strokeDasharray={seg.dasharray}
              strokeDashoffset={seg.dashoffset}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setActiveIndex(idx)}
            />
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className="text-[28px] font-extrabold leading-none tracking-tight text-[#1E1740]">
            {featured.percent}%
          </span>
          <span className="mt-1 line-clamp-2 text-[11px] font-semibold leading-tight text-[#5C567A]">
            {featured.label}
          </span>
        </div>
      </div>

      <ul className="w-full flex-1 space-y-3">
        {safeSlices.map((slice, idx) => (
          <li key={slice.label}>
            <button
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                activeIndex === idx ? "bg-[#F6F4FF]" : "hover:bg-[#FAF9FF]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="truncate font-semibold text-[#2E2750]">
                  {slice.label}
                </span>
              </span>
              <span className="shrink-0 font-extrabold text-[#1E1740]">
                {slice.percent}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
