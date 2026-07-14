import type { ChartPoint, SeriesLine } from "../core/types";

interface BurndownChartProps {
  ideal: ChartPoint[];
  actual: ChartPoint[];
  reference?: ChartPoint[];
  series?: SeriesLine[];
  sprintDays: number;
  totalPoints: number;
}

const MARGIN = { top: 30, right: 30, bottom: 50, left: 60 };
const WIDTH = 700;
const HEIGHT = 400;

function scaleX(day: number, maxDays: number): number {
  if (maxDays <= 0) return MARGIN.left;
  return MARGIN.left + (day / maxDays) * (WIDTH - MARGIN.left - MARGIN.right);
}

function scaleY(value: number, maxPoints: number): number {
  const range = maxPoints > 0 ? maxPoints : 1;
  return MARGIN.top + (1 - value / range) * (HEIGHT - MARGIN.top - MARGIN.bottom);
}

function buildPath(points: ChartPoint[], maxDays: number, maxPoints: number): string {
  return points
    .map((p, i) => {
      const x = scaleX(p.day, maxDays);
      const y = scaleY(p.value, maxPoints);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function yTicks(maxPoints: number): number[] {
  if (maxPoints <= 0) return [0];
  const step = Math.max(1, Math.ceil(maxPoints / 5 / 10) * 10);
  const ticks: number[] = [];
  for (let v = 0; v <= maxPoints; v += step) {
    ticks.push(v);
  }
  if (ticks[ticks.length - 1] !== maxPoints) {
    ticks.push(maxPoints);
  }
  return ticks;
}

export function BurndownChart({
  ideal,
  actual,
  reference,
  series,
  sprintDays,
  totalPoints,
}: BurndownChartProps) {
  const yTicksValues = yTicks(totalPoints);
  const xTicksValues = Array.from({ length: sprintDays + 1 }, (_, i) => i);
  const idealPath = buildPath(ideal, sprintDays, totalPoints);
  const actualPath = buildPath(actual, sprintDays, totalPoints);
  const referencePath = reference ? buildPath(reference, sprintDays, totalPoints) : null;

  const legendItems: { label: string; color: string; dashed?: boolean; dot?: boolean }[] = [
    { label: "Ideal", color: "#9ca3af", dashed: true },
  ];

  if (reference) {
    legendItems.push({ label: "Reference", color: "#4988C4", dot: true });
  }

  if (series && series.length > 0) {
    for (const s of series) {
      legendItems.push({ label: s.label, color: s.color, dot: true });
    }
  } else {
    legendItems.push({
      label: reference ? "Your estimate" : "Actual",
      color: "#0F2854",
      dot: true,
    });
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full max-w-[700px] h-auto"
        role="img"
        aria-label="Burndown chart"
      >
        <line
          x1={MARGIN.left}
          y1={MARGIN.top}
          x2={MARGIN.left}
          y2={HEIGHT - MARGIN.bottom}
          stroke="#BDE8F5"
          strokeWidth={1}
        />
        <line
          x1={MARGIN.left}
          y1={HEIGHT - MARGIN.bottom}
          x2={WIDTH - MARGIN.right}
          y2={HEIGHT - MARGIN.bottom}
          stroke="#BDE8F5"
          strokeWidth={1}
        />

        {yTicksValues.map((v) => (
          <g key={`y-${v}`}>
            <line
              x1={MARGIN.left}
              y1={scaleY(v, totalPoints)}
              x2={WIDTH - MARGIN.right}
              y2={scaleY(v, totalPoints)}
              stroke="#BDE8F5"
              strokeWidth={1}
            />
            <text
              x={MARGIN.left - 8}
              y={scaleY(v, totalPoints) + 4}
              textAnchor="end"
              className="fill-navy-500 font-mono text-[10px]"
            >
              {v}
            </text>
          </g>
        ))}

        {xTicksValues.map((d) => (
          <g key={`x-${d}`}>
            <text
              x={scaleX(d, sprintDays)}
              y={HEIGHT - MARGIN.bottom + 18}
              textAnchor="middle"
              className="fill-navy-500 font-mono text-[10px]"
            >
              {d}
            </text>
          </g>
        ))}

        <text
          x={WIDTH / 2}
          y={HEIGHT - 6}
          textAnchor="middle"
          className="fill-navy-400 font-mono text-[10px]"
        >
          Day
        </text>

        <text
          x={12}
          y={HEIGHT / 2}
          textAnchor="middle"
          transform={`rotate(-90, 12, ${HEIGHT / 2})`}
          className="fill-navy-400 font-mono text-[10px]"
        >
          Remaining points
        </text>

        {ideal.length > 0 && (
          <path d={idealPath} fill="none" stroke="#9ca3af" strokeWidth={2} strokeDasharray="6 4" />
        )}

        {reference && reference.length > 0 && (
          <>
            <path d={referencePath!} fill="none" stroke="#4988C4" strokeWidth={2} />
            {reference.map((p) => (
              <circle
                key={`ref-${p.day}`}
                cx={scaleX(p.day, sprintDays)}
                cy={scaleY(p.value, totalPoints)}
                r={3.5}
                fill="#4988C4"
              />
            ))}
          </>
        )}

        {series && series.length > 0
          ? series.map((s) => {
              const path = buildPath(s.points, sprintDays, totalPoints);
              return (
                <g key={s.label}>
                  <path d={path} fill="none" stroke={s.color} strokeWidth={2} />
                  {s.points.map((p) => (
                    <circle
                      key={`${s.label}-${p.day}`}
                      cx={scaleX(p.day, sprintDays)}
                      cy={scaleY(p.value, totalPoints)}
                      r={3.5}
                      fill={s.color}
                    />
                  ))}
                </g>
              );
            })
          : actual.length > 0 && (
              <>
                <path d={actualPath} fill="none" stroke="#0F2854" strokeWidth={2} />
                {actual.map((p) => (
                  <circle
                    key={`dot-${p.day}`}
                    cx={scaleX(p.day, sprintDays)}
                    cy={scaleY(p.value, totalPoints)}
                    r={3.5}
                    fill="#0F2854"
                  />
                ))}
              </>
            )}

        <g transform={`translate(${WIDTH - MARGIN.right - 160}, ${MARGIN.top + 8})`}>
          {legendItems.map((item, i) => (
            <g key={item.label} transform={`translate(0, ${i * 16})`}>
              {item.dashed ? (
                <line
                  x1={0}
                  y1={0}
                  x2={20}
                  y2={0}
                  stroke={item.color}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
              ) : item.dot ? (
                <>
                  <line x1={0} y1={0} x2={20} y2={0} stroke={item.color} strokeWidth={2} />
                  <circle cx={10} cy={0} r={3.5} fill={item.color} />
                </>
              ) : (
                <line x1={0} y1={0} x2={20} y2={0} stroke={item.color} strokeWidth={2} />
              )}
              <text x={26} y={4} className="fill-navy-500 font-mono text-[10px]">
                {item.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
