import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { population, villages } from '../api/endpoints';
import type { PopulationRecord, Village } from '../api/types';
import { ErrorBox, Loading, StatusBadge } from '../components/ui';
import VillageMap, { type MapPoint } from '../components/VillageMap';
import Sparkline from '../components/Sparkline';
import { usePrefs } from '../prefs';
import { atlasCache } from '../atlasCache';
import {
  countVillages,
  fmtNumber,
  govName,
  villageAltName,
  villageName,
} from '../labels';

interface Atlas {
  villages: Village[];
  /** One figure per year for each village, oldest first. */
  series: Map<number, { year: number; population: number; sources: number }[]>;
}

async function loadAll(): Promise<Village[]> {
  const all: Village[] = [];
  for (let page = 1; ; page++) {
    const res = await villages.list({
      page,
      limit: 100,
      sortBy: 'arabicName',
      order: 'asc',
    });
    all.push(...res.data);
    if (page >= res.meta.totalPages) return all;
  }
}

/** Collapses several sources for one year into one figure (the median) and counts them. */
function toSeries(records: PopulationRecord[]) {
  const byYear = new Map<number, number[]>();
  for (const r of records)
    byYear.set(r.year, [...(byYear.get(r.year) ?? []), r.population]);
  return [...byYear.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([year, values]) => {
      const sorted = [...values].sort((a, b) => a - b);
      return {
        year,
        population: sorted[Math.floor(sorted.length / 2)],
        sources: values.length,
      };
    });
}

/** Retries a request that hit the API's per-minute rate limit. */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 429 || i >= attempts)
        throw e;
      await new Promise((r) =>
        setTimeout(r, Math.min(e.retryAfter ?? 5, 15) * 1000),
      );
    }
  }
}

async function loadAtlas(): Promise<Atlas> {
  const cached = atlasCache.get<Atlas>();
  if (cached) return cached;
  const list = await loadAll();
  const series: Atlas['series'] = new Map();
  const queue = [...list];
  let complete = true;
  // A few requests at a time keeps the free API instance responsive.
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let v = queue.shift(); v; v = queue.shift()) {
        const page = await withRetry(() => population.list(v.id)).catch(
          () => null,
        );
        if (!page) complete = false;
        series.set(v.id, toSeries(page?.data ?? []));
      }
    }),
  );
  const atlas = { villages: list, series };
  if (complete) atlasCache.set(atlas);
  return atlas;
}

const valueAt = (
  s: { year: number; population: number }[] | undefined,
  year: number,
) => {
  if (!s) return null;
  let found: { year: number; population: number } | null = null;
  for (const r of s) if (r.year <= year) found = r;
  return found;
};

export default function MapPage() {
  const { t } = usePrefs();
  const [atlas, setAtlas] = useState<Atlas | null>(() =>
    atlasCache.get<Atlas>(),
  );
  const [error, setError] = useState<unknown>(null);
  const [gov, setGov] = useState<string | null>(null);
  const [yearIndex, setYearIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [fly, setFly] = useState<{ id: number; nonce: number } | null>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    loadAtlas().then(setAtlas).catch(setError);
  }, []);

  const located = useMemo(
    () =>
      (atlas?.villages ?? []).filter(
        (v) => v.latitude != null && v.longitude != null,
      ),
    [atlas],
  );
  const years = useMemo(() => {
    const set = new Set<number>();
    for (const v of located)
      for (const r of atlas?.series.get(v.id) ?? []) set.add(r.year);
    return [...set].sort((a, b) => a - b);
  }, [located, atlas]);
  const idx = yearIndex ?? years.length - 1;
  const year = years[idx];
  const maxValue = useMemo(
    () =>
      Math.max(
        1,
        ...located.flatMap((v) =>
          (atlas?.series.get(v.id) ?? []).map((r) => r.population),
        ),
      ),
    [located, atlas],
  );
  const governorates = useMemo(
    () =>
      [...new Set(located.map((v) => v.governorate))].sort((a, b) =>
        a.localeCompare(b, 'ar'),
      ),
    [located],
  );

  // Play: step through the census years, then stop on the latest.
  useEffect(() => {
    if (!playing) return;
    if (idx >= years.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setYearIndex(idx + 1), 1100);
    return () => clearTimeout(timer);
  }, [playing, idx, years.length]);

  const visible = located.filter((v) => !gov || v.governorate === gov);
  const points: MapPoint[] = visible.map((v) => ({
    id: v.id,
    name: villageName(v),
    subtitle: govName(v.governorate),
    latitude: v.latitude!,
    longitude: v.longitude!,
    verified: v.status === 'VERIFIED',
    value:
      year == null
        ? undefined
        : (valueAt(atlas?.series.get(v.id), year)?.population ?? null),
  }));
  const ranked = points
    .filter((p) => p.value != null)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const totalShown = ranked.reduce((s, p) => s + (p.value ?? 0), 0);
  const withoutCoords = (atlas?.villages ?? []).filter(
    (v) => v.latitude == null || v.longitude == null,
  );
  const sel = atlas?.villages.find((v) => v.id === selected) ?? null;

  function pick(id: number, flyThere = false) {
    setSelected(id);
    if (flyThere) setFly({ id, nonce: Date.now() });
    if (matchMedia('(max-width: 860px)').matches)
      panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (error) return <ErrorBox error={error} />;
  if (!atlas) return <Loading />;

  return (
    <section className="atlas">
      <div className="atlas-stage">
        <header className="atlas-title">
          <h1>{t('الخريطة الحيّة', 'The living map')}</h1>
          <p>
            {t(
              'حجم كل دائرة = عدد سكان القرية في السنة المختارة. شغّل الزمن وشوف القرى تكبر.',
              'Each circle is sized by the village’s population in the chosen year. Press play and watch them grow.',
            )}
          </p>
        </header>
        <div className="atlas-map card">
          <VillageMap
            points={points}
            maxValue={maxValue}
            selectedId={selected}
            onSelect={(id) => pick(id)}
            flyTo={fly}
            className="atlas-canvas"
          />
          <div className="map-legend" aria-hidden>
            <span>
              <i className="dot dot-verified" /> {t('موثّقة', 'Verified')}
            </span>
            <span>
              <i className="dot dot-draft" /> {t('مسودة', 'Draft')}
            </span>
            <span>
              <i className="dot dot-empty" /> {t('لا سجل بعد', 'No record yet')}
            </span>
          </div>
        </div>

        {years.length > 0 && (
          <div className="timeline-bar card">
            <button
              className="play"
              onClick={() => {
                if (!playing && idx >= years.length - 1) setYearIndex(0);
                setPlaying((p) => !p);
              }}
              aria-label={
                playing
                  ? t('إيقاف', 'Pause')
                  : t('تشغيل الزمن', 'Play through time')
              }
            >
              {playing ? '❚❚' : '▶'}
            </button>
            <div className="year-readout" aria-live="polite">
              <b>{year}</b>
              <span>
                {t(
                  `${fmtNumber(totalShown)} نسمة في ${countVillages(ranked.length)}`,
                  `${fmtNumber(totalShown)} people in ${countVillages(ranked.length)}`,
                )}
              </span>
            </div>
            <div className="year-track">
              <input
                type="range"
                min={0}
                max={years.length - 1}
                step={1}
                value={idx}
                onChange={(e) => {
                  setPlaying(false);
                  setYearIndex(Number(e.target.value));
                }}
                aria-label={t('السنة', 'Year')}
                aria-valuetext={String(year)}
                dir="ltr"
              />
              <div className="year-ticks" dir="ltr">
                {years.map((y, i) => (
                  <button
                    key={y}
                    className={i === idx ? 'on' : ''}
                    style={{
                      left: `${(i / Math.max(1, years.length - 1)) * 100}%`,
                    }}
                    onClick={() => {
                      setPlaying(false);
                      setYearIndex(i);
                    }}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <aside className="atlas-panel card" ref={panel}>
        <div
          className="chips compact"
          role="group"
          aria-label={t('المحافظة', 'Governorate')}
        >
          <button
            className={`chip-btn ${!gov ? 'on' : ''}`}
            onClick={() => setGov(null)}
          >
            {t('الكل', 'All')}
          </button>
          {governorates.map((g) => (
            <button
              key={g}
              className={`chip-btn ${gov === g ? 'on' : ''}`}
              onClick={() => setGov(gov === g ? null : g)}
            >
              {govName(g)}
            </button>
          ))}
        </div>

        {sel ? (
          <VillageCard
            v={sel}
            series={atlas.series.get(sel.id) ?? []}
            year={year}
            onClose={() => setSelected(null)}
          />
        ) : (
          <>
            <h2>
              {year != null
                ? t(`الأكبر سكاناً في ${year}`, `Largest in ${year}`)
                : t('القرى', 'Villages')}
            </h2>
            {ranked.length === 0 && (
              <p className="muted">
                {t('لا توجد سجلات سكان بعد.', 'No population records yet.')}
              </p>
            )}
            <ol className="rank">
              {ranked.map((p) => (
                <li key={p.id}>
                  <button onClick={() => pick(p.id, true)}>
                    <span className="rank-name">{p.name}</span>
                    <span className="rank-bar">
                      <span
                        style={{
                          width: `${((p.value ?? 0) / (ranked[0].value || 1)) * 100}%`,
                        }}
                      />
                    </span>
                    <span className="rank-value">
                      {fmtNumber(p.value ?? 0)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            {points.length > ranked.length && (
              <p className="muted small">
                {t(
                  `${countVillages(points.length - ranked.length)} بلا سجل سكان حتى ${year}.`,
                  `${countVillages(points.length - ranked.length)} with no record up to ${year}.`,
                )}
              </p>
            )}
          </>
        )}

        {withoutCoords.length > 0 && (
          <details className="no-coords">
            <summary>
              {t(
                `${countVillages(withoutCoords.length)} بدون إحداثيات موثّقة`,
                `${countVillages(withoutCoords.length)} without sourced coordinates`,
              )}
            </summary>
            <ul className="plain">
              {withoutCoords.map((v) => (
                <li key={v.id}>
                  <Link to={`/villages/${v.id}`}>{villageName(v)}</Link>{' '}
                  <StatusBadge status={v.status} />
                </li>
              ))}
            </ul>
            <p className="muted small">
              {t(
                'ما بنحط نقطة على الخريطة إلا إذا الإحداثيات إلها مصدر.',
                'A village is only placed on the map when its coordinates have a source.',
              )}
            </p>
          </details>
        )}
      </aside>
    </section>
  );
}

function VillageCard({
  v,
  series,
  year,
  onClose,
}: {
  v: Village;
  series: { year: number; population: number; sources: number }[];
  year: number | undefined;
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const now = year != null ? valueAt(series, year) : null;
  const prevIndex = now ? series.findIndex((r) => r.year === now.year) - 1 : -1;
  const prev = prevIndex >= 0 ? series[prevIndex] : null;
  const growth =
    now && prev && prev.population
      ? (now.population / prev.population - 1) * 100
      : null;
  const alt = villageAltName(v);
  return (
    <div className="village-preview" key={v.id}>
      <div className="preview-head">
        <div>
          <h2>{villageName(v)}</h2>
          {alt && (
            <p className={alt === v.englishName ? 'latin' : 'alt-name'}>
              {alt}
            </p>
          )}
          <p className="muted">
            {govName(v.governorate)} · <StatusBadge status={v.status} />
          </p>
        </div>
        <button
          className="icon-btn"
          onClick={onClose}
          aria-label={t('إغلاق', 'Close')}
        >
          ✕
        </button>
      </div>
      {now ? (
        <div className="big-number">
          <b>{fmtNumber(now.population)}</b>
          <span>
            {t('نسمة', 'people')} ·{' '}
            {now.year === year
              ? t(`سنة ${now.year}`, `in ${now.year}`)
              : t(`آخر سجل: ${now.year}`, `latest record: ${now.year}`)}
          </span>
          {growth != null && (
            <span className={`growth ${growth >= 0 ? 'up' : 'down'}`}>
              {growth >= 0 ? '▲' : '▼'} {Math.abs(growth).toFixed(0)}%{' '}
              {t(`منذ ${prev!.year}`, `since ${prev!.year}`)}
            </span>
          )}
        </div>
      ) : (
        <p className="muted">
          {series.length
            ? t(
                `لا يوجد سجل قبل ${series[0].year}.`,
                `No record before ${series[0].year}.`,
              )
            : t('لا توجد سجلات سكان بعد.', 'No population records yet.')}
        </p>
      )}
      {series.length > 1 && (
        <Sparkline series={series} highlightYear={now?.year} />
      )}
      {series.some((s) => s.sources > 1) && (
        <p className="muted small">
          {t(
            'في سنوات فيها أكثر من مصدر بأرقام مختلفة — الرسم يعرض الوسيط، والتفاصيل كلها بصفحة القرية.',
            'Some years have several sources with different figures; the chart shows the median, and every figure is on the village page.',
          )}
        </p>
      )}
      <Link to={`/villages/${v.id}`} className="button primary block">
        {t('افتح صفحة القرية ←', 'Open village page →')}
      </Link>
    </div>
  );
}
