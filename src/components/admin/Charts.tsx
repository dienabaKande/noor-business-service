import { useEffect, useRef, useState } from "react";

// ============================================================
// Graphiques SVG animés — style "Sahel Editorial"
// Aucune dépendance externe. Animations CSS + React state.
// ============================================================

type Point = { label: string; value: number };

/* ---------- Hook : animation d'entrée (0 → 1) ---------- */
function useAnimatedProgress(duration = 900, deps: unknown[] = []) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    setProgress(0);
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // ease-out cubic
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return progress;
}

/* ---------- Area Chart animé + interactif ---------- */
export function AreaChart({
  data,
  height = 260,
  formatValue = (v) => String(v),
  showGrid = true,
}: {
  data: Point[];
  height?: number;
  formatValue?: (v: number) => string;
  showGrid?: boolean;
}) {
  const progress = useAnimatedProgress(1100, [data.map((d) => d.value).join(",")]);
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  if (!data.length) {
    return (
      <div className="grid h-64 place-items-center text-sm text-muted-foreground">
        Aucune donnée à afficher
      </div>
    );
  }

  const width = 900;
  const padX = 50;
  const padTop = 40;
  const padBottom = 40;
  const max = Math.max(1, ...data.map((d) => d.value));
  const stepX = (width - padX * 2) / Math.max(1, data.length - 1);

  const points = data.map((d, i) => ({
    x: padX + i * stepX,
    y: padTop + (1 - d.value / max) * (height - padTop - padBottom),
    ...d,
  }));

  // Courbe lissée (Catmull-Rom → Bézier)
  const path = points
    .map((p, i, arr) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = arr[i - 1];
      const cx = (prev.x + p.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    })
    .join(" ");

  const areaPath = `${path} L ${points[points.length - 1].x} ${height - padBottom} L ${points[0].x} ${height - padBottom} Z`;

  // Pour l'animation de tracé : dasharray
  const pathLen = 3000; // approximatif, suffisant
  const dashOffset = pathLen * (1 - progress);

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * width;
    let closest = 0;
    let minDist = Infinity;
    points.forEach((p, i) => {
      const d = Math.abs(p.x - x);
      if (d < minDist) {
        minDist = d;
        closest = i;
      }
    });
    setHover(closest);
  };

  const hoveredPoint = hover !== null ? points[hover] : null;

  return (
    <div className="relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        preserveAspectRatio="none"
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-ember)" stopOpacity="0.45" />
            <stop offset="60%" stopColor="var(--color-ember)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--color-ember)" stopOpacity="0" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Grille */}
        {showGrid &&
          [0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padTop + t * (height - padTop - padBottom);
            return (
              <g key={t}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeDasharray="2 6"
                  strokeWidth="1"
                  opacity={0.6}
                />
                <text
                  x={padX - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fontFamily="monospace"
                  style={{ fill: "var(--color-muted-foreground)" }}
                >
                  {formatValue(max * (1 - t))}
                </text>
              </g>
            );
          })}

        {/* Aire avec fondu */}
        <path
          d={areaPath}
          fill="url(#areaGrad)"
          style={{
            opacity: progress,
            transition: "opacity 0.4s ease-out",
          }}
        />

        {/* Ligne qui se dessine */}
        <path
          d={path}
          fill="none"
          stroke="var(--color-ember)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#glow)"
          style={{
            strokeDasharray: pathLen,
            strokeDashoffset: dashOffset,
            transition: "stroke-dashoffset 0.05s linear",
          }}
        />

        {/* Ligne verticale au survol */}
        {hoveredPoint && (
          <line
            x1={hoveredPoint.x}
            x2={hoveredPoint.x}
            y1={padTop}
            y2={height - padBottom}
            stroke="var(--color-ember)"
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.5"
          />
        )}

        {/* Points */}
        {points.map((p, i) => {
          const isHover = hover === i;
          const appear = progress > 0.7;
          return (
            <g key={p.label}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isHover ? 8 : 5}
                fill="var(--color-background)"
                stroke="var(--color-ember)"
                strokeWidth={isHover ? 3 : 2}
                style={{
                  opacity: appear ? 1 : 0,
                  transition: "all 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
                  transformOrigin: `${p.x}px ${p.y}px`,
                }}
              />
              {isHover && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="14"
                  fill="var(--color-ember)"
                  opacity="0.15"
                  style={{ pointerEvents: "none" }}
                />
              )}
              <text
                x={p.x}
                y={height - 12}
                textAnchor="middle"
                fontSize="11"
                fontFamily="monospace"
                letterSpacing="0.1em"
                style={{
                  fill: isHover ? "var(--color-ember)" : "var(--color-muted-foreground)",
                  textTransform: "uppercase",
                  transition: "fill 0.2s",
                }}
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Tooltip riche */}
      {hoveredPoint && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-card px-3 py-2 shadow-lg"
          style={{
            left: `${(hoveredPoint.x / width) * 100}%`,
            top: `${(hoveredPoint.y / height) * 100}%`,
            marginTop: "-12px",
          }}
        >
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {hoveredPoint.label}
          </p>
          <p className="display text-lg font-bold text-foreground">
            {formatValue(hoveredPoint.value)}
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------- Donut Chart animé ---------- */
export function DonutChart({
  data,
  size = 220,
  thickness = 30,
}: {
  data: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
}) {
  const progress = useAnimatedProgress(1200, [data.map((d) => d.value).join(",")]);
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return null;

  const r = (size - thickness) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;

  let offset = 0;
  const arcs = data.map((d, i) => {
    const len = (d.value / total) * circumference;
    const arc = {
      ...d,
      i,
      len,
      offset,
      dashArray: `${len * progress} ${circumference - len * progress}`,
    };
    offset += len;
    return arc;
  });

  const hovered = hover !== null ? data[hover] : null;
  const hoveredPct = hovered ? Math.round((hovered.value / total) * 100) : 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90">
          {/* Cercle de fond */}
          <circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={thickness}
            opacity="0.3"
          />
          {arcs.map((d) => {
            const isHover = hover === d.i;
            const isDimmed = hover !== null && !isHover;
            return (
              <circle
                key={d.label}
                cx={c}
                cy={c}
                r={r}
                fill="none"
                stroke={d.color}
                strokeWidth={isHover ? thickness + 4 : thickness}
                strokeDasharray={d.dashArray}
                strokeDashoffset={-d.offset * progress}
                strokeLinecap="butt"
                onMouseEnter={() => setHover(d.i)}
                onMouseLeave={() => setHover(null)}
                style={{
                  opacity: isDimmed ? 0.3 : 1,
                  transition: "all 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
                  cursor: "pointer",
                }}
              />
            );
          })}
        </svg>

        {/* Centre du donut */}
        <div className="absolute inset-0 grid place-items-center">
          {hovered ? (
            <div className="text-center">
              <p className="display text-3xl font-extrabold text-foreground">{hoveredPct}%</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                {hovered.label}
              </p>
            </div>
          ) : (
            <div className="text-center">
              <p className="display text-3xl font-extrabold text-foreground">{total}</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                total
              </p>
            </div>
          )}
        </div>
      </div>

      <ul className="flex-1 space-y-2 text-sm">
        {data.map((d, i) => {
          const pct = Math.round((d.value / total) * 100);
          const isHover = hover === i;
          return (
            <li
              key={d.label}
              className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 transition-all"
              style={{
                background: isHover ? "var(--color-secondary)" : "transparent",
                transform: isHover ? "translateX(4px)" : "translateX(0)",
              }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <span
                className="size-2.5 shrink-0 rounded-sm transition-transform"
                style={{
                  background: d.color,
                  transform: isHover ? "scale(1.5)" : "scale(1)",
                }}
              />
              <span className="flex-1 text-foreground/80">{d.label}</span>
              <span className="font-mono text-xs font-semibold text-foreground">{d.value}</span>
              <span className="w-10 text-right font-mono text-[10px] text-muted-foreground">
                {pct}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- BarList animée ---------- */
export function BarList({
  data,
  formatValue = (v) => String(v),
  barColor = "var(--color-ember)",
}: {
  data: { label: string; value: number; sub?: string; image?: string | null }[];
  formatValue?: (v: number) => string;
  barColor?: string;
}) {
  const progress = useAnimatedProgress(900, [data.map((d) => d.value).join(",")]);
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <ul className="space-y-4">
      {data.map((d, i) => {
        const pct = (d.value / max) * 100;
        return (
          <li
            key={d.label}
            className="group flex items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-secondary/50"
            style={{
              animation: `fadeUp 0.5s ${i * 0.06}s ease-out both`,
            }}
          >
            <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground">
              {String(i + 1).padStart(2, "0")}
            </span>
            {d.image ? (
              <div className="size-10 shrink-0 overflow-hidden rounded-md bg-sand ring-1 ring-border transition-transform group-hover:scale-105">
                <img src={d.image} alt="" className="size-full object-cover" />
              </div>
            ) : (
              <div className="grid size-10 shrink-0 place-items-center rounded-md bg-sand text-xs font-semibold text-muted-foreground ring-1 ring-border transition-transform group-hover:scale-105">
                {d.label.charAt(0)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-medium">{d.label}</p>
                <p className="shrink-0 font-mono text-xs font-semibold">
                  {formatValue(d.value)}
                </p>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{
                    width: `${pct * progress}%`,
                    background: barColor,
                  }}
                />
              </div>
              {d.sub && (
                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{d.sub}</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Sparkline ---------- */
export function Sparkline({
  values,
  width = 180,
  height = 28,
}: {
  values: number[];
  width?: number;
  height?: number;
}) {
  const progress = useAnimatedProgress(900, [values.join(",")]);
  if (!values.length) return null;
  const max = Math.max(1, ...values);
  const step = width / Math.max(1, values.length - 1);
  const d = values
    .map((v, i) => `${i === 0 ? "M" : "L"} ${i * step} ${height - (v / max) * (height - 4) - 2}`)
    .join(" ");
  const pathLen = width * 2;
  return (
    <svg width={width} height={height} className="text-ember">
      <defs>
        <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${d} L ${width} ${height} L 0 ${height} Z`}
        fill="url(#sparkGrad)"
        style={{ opacity: progress }}
      />
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        style={{
          strokeDasharray: pathLen,
          strokeDashoffset: pathLen * (1 - progress),
        }}
      />
    </svg>
  );
}