import { fmtCompact, fmtNumber } from '../labels';
import { usePrefs } from '../prefs';

/**
 * Small population-over-time chart. Years are placed on a true time scale, so
 * long gaps between censuses look like gaps.
 */
export default function Sparkline({
  series,
  highlightYear,
  height = 120,
  width = 320,
}: {
  series: { year: number; population: number }[];
  highlightYear?: number;
  height?: number;
  /** viewBox width: wider charts keep their labels small. */
  width?: number;
}) {
  const { t } = usePrefs();
  if (series.length < 2) return null;
  const W = width;
  const H = height;
  const pad = { l: 8, r: 8, t: 18, b: 22 };
  const y0 = series[0].year;
  const y1 = series[series.length - 1].year;
  const max = Math.max(...series.map((s) => s.population));
  const x = (year: number) =>
    pad.l + ((year - y0) / Math.max(1, y1 - y0)) * (W - pad.l - pad.r);
  const y = (v: number) =>
    H - pad.b - (v / Math.max(1, max)) * (H - pad.t - pad.b);
  const line = series
    .map((s) => `${x(s.year).toFixed(1)},${y(s.population).toFixed(1)}`)
    .join(' ');
  const area = `${x(y0)},${H - pad.b} ${line} ${x(y1)},${H - pad.b}`;
  const label = t(
    `عدد السكان من ${y0} إلى ${y1}`,
    `Population from ${y0} to ${y1}`,
  );
  return (
    <figure className="sparkline" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <title>
          {label}:{' '}
          {series
            .map((s) => `${s.year}: ${fmtNumber(s.population)}`)
            .join(', ')}
        </title>
        <polygon points={area} className="spark-area" />
        <polyline points={line} className="spark-line" />
        {series.map((s) => (
          <g key={s.year}>
            <circle
              cx={x(s.year)}
              cy={y(s.population)}
              r={s.year === highlightYear ? 5 : 3}
              className={
                s.year === highlightYear ? 'spark-dot on' : 'spark-dot'
              }
            />
            {s.year === highlightYear && (
              <text
                x={x(s.year)}
                y={y(s.population) - 9}
                textAnchor="middle"
                className="spark-label"
              >
                {fmtCompact(s.population)}
              </text>
            )}
          </g>
        ))}
        <text x={pad.l} y={H - 5} className="spark-axis">
          {y0}
        </text>
        <text x={W - pad.r} y={H - 5} textAnchor="end" className="spark-axis">
          {y1}
        </text>
      </svg>
    </figure>
  );
}
