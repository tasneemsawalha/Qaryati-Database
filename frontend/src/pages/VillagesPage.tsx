import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { villages, type VillageQuery } from '../api/endpoints';
import type { Page, Village } from '../api/types';
import { Empty, ErrorBox, Pagination, StatusBadge } from '../components/ui';
import {
  GOVERNORATES,
  countVillages,
  fmtNumber,
  unitLabel,
  govName,
  villageAltName,
  villageName,
} from '../labels';
import { usePrefs } from '../prefs';
import heroImage from '../assets/hero.jpg';

export default function VillagesPage() {
  const { t } = usePrefs();
  const [params, setParams] = useSearchParams();
  const query: VillageQuery = {
    page: Number(params.get('page') ?? 1),
    limit: 12,
    search: params.get('search') ?? undefined,
    governorate: params.get('governorate') ?? undefined,
    sortBy: (params.get('sortBy') as VillageQuery['sortBy']) ?? 'arabicName',
    order: (params.get('order') as VillageQuery['order']) ?? 'asc',
  };
  const [result, setResult] = useState<Page<Village> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [search, setSearch] = useState(query.search ?? '');
  const [counts, setCounts] = useState<
    { governorate: string; count: number }[] | null
  >(null);
  const key = params.toString();

  useEffect(() => {
    let alive = true;
    setError(null);
    villages
      .list(query)
      .then((r) => alive && setResult(r))
      .catch((e) => alive && setError(e));
    return () => {
      alive = false;
    };
  }, [key]);

  useEffect(() => {
    villages
      .stats()
      .then(setCounts)
      .catch(() => setCounts([]));
  }, []);

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  }

  const total = (counts ?? []).reduce((s, r) => s + r.count, 0);
  const presentGovs = new Set((counts ?? []).map((c) => c.governorate));
  const chipGovs = GOVERNORATES.filter((g) => presentGovs.has(g));

  return (
    <>
      <section
        className="hero"
        style={{ ['--hero-image' as string]: `url(${heroImage})` }}
      >
        <p className="eyebrow">
          {t(
            'أرشيف مفتوح · كل معلومة بمصدرها',
            'Open archive · every fact sourced',
          )}
        </p>
        <h1>
          {t(
            'قرى فلسطين، كما يرويها أهلها والمصادر',
            'Palestine’s villages, as told by their people and the sources',
          )}
        </h1>
        <p>
          {t(
            'ابحث عن قرية بالاسم العربي أو الإنجليزي أو بأي اسم قديم أو بديل، وتصفّح تاريخها وسكانها ومعالمها.',
            'Search a village by its Arabic or English name, or any old or alternative name, and explore its history, population and landmarks.',
          )}
        </p>
        <form
          className="searchbar"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ search: search.trim() || undefined });
          }}
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(
              'مثلاً: بتير، Sebastia، عين…',
              'e.g. Battir, سبسطية, Ein…',
            )}
            aria-label={t('بحث', 'Search')}
            type="search"
          />
          <button type="submit">{t('بحث', 'Search')}</button>
        </form>
        <div className="hero-stats">
          <Stat
            value={total}
            label={unitLabel(
              total,
              'قرى موثّقة المصادر',
              'قرية موثّقة المصادر',
              'sourced village',
              'sourced villages',
            )}
          />
          <Stat
            value={presentGovs.size}
            label={unitLabel(
              presentGovs.size,
              'محافظات',
              'محافظة',
              'governorate',
              'governorates',
            )}
          />
          <Link to="/map" className="hero-cta">
            <span aria-hidden>◉</span>{' '}
            {t('استكشف الخريطة الحيّة ←', 'Explore the living map →')}
          </Link>
        </div>
      </section>

      {chipGovs.length > 1 && (
        <div
          className="chips"
          role="group"
          aria-label={t('المحافظة', 'Governorate')}
        >
          <button
            className={`chip-btn ${!query.governorate ? 'on' : ''}`}
            onClick={() => update({ governorate: undefined })}
          >
            {t('الكل', 'All')}
          </button>
          {chipGovs.map((g) => (
            <button
              key={g}
              className={`chip-btn ${query.governorate === g ? 'on' : ''}`}
              onClick={() =>
                update({ governorate: query.governorate === g ? undefined : g })
              }
            >
              {govName(g)}
            </button>
          ))}
        </div>
      )}

      <div className="filters">
        <select
          value={`${query.sortBy}:${query.order}`}
          onChange={(e) => {
            const [sortBy, order] = e.target.value.split(':');
            update({ sortBy, order });
          }}
          aria-label={t('الترتيب', 'Sort')}
        >
          <option value="arabicName:asc">
            {t('الاسم العربي (أ ← ي)', 'Arabic name (أ → ي)')}
          </option>
          <option value="arabicName:desc">
            {t('الاسم العربي (ي ← أ)', 'Arabic name (ي → أ)')}
          </option>
          <option value="englishName:asc">
            {t('الاسم الإنجليزي (A → Z)', 'English name (A → Z)')}
          </option>
          <option value="createdAt:desc">
            {t('الأحدث إضافة', 'Newest first')}
          </option>
        </select>
        {result && (
          <span className="muted">
            {countVillages(result.meta.total)}
            {query.search && (
              <>
                {' '}
                · {t('نتائج', 'results for')} “{query.search}”{' '}
                <button
                  className="link"
                  onClick={() => {
                    setSearch('');
                    update({ search: undefined });
                  }}
                >
                  {t('مسح', 'clear')}
                </button>
              </>
            )}
          </span>
        )}
      </div>

      <ErrorBox error={error} />
      {result && result.data.length === 0 && (
        <Empty>{t('لا توجد قرى مطابقة.', 'No matching villages.')}</Empty>
      )}
      <div className="grid">
        {!result &&
          !error &&
          Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card skeleton" />
          ))}
        {result?.data.map((v, i) => {
          const alt = villageAltName(v);
          return (
            <Link
              key={v.id}
              to={`/villages/${v.id}`}
              className="card village-card"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className="card-head">
                <div>
                  <h3>{villageName(v)}</h3>
                  {alt && (
                    <p className={alt === v.englishName ? 'latin' : 'alt-name'}>
                      {alt}
                    </p>
                  )}
                </div>
                <StatusBadge status={v.status} />
              </div>
              <p className="muted gov-line">
                <span className="pin" aria-hidden>
                  ⌖
                </span>{' '}
                {govName(v.governorate)}
              </p>
              {v.aliases?.length > 0 && (
                <p className="aliases">
                  {t('يُعرف أيضاً', 'Also known as')}:{' '}
                  {v.aliases.map((a) => a.value).join(t('، ', ', '))}
                </p>
              )}
              <span className="card-arrow" aria-hidden>
                ←
              </span>
            </Link>
          );
        })}
      </div>
      {result && (
        <Pagination
          page={result.meta.page}
          totalPages={result.meta.totalPages}
          onChange={(p) => update({ page: String(p) })}
        />
      )}
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const shown = useCountUp(value);
  return (
    <div className="hero-stat">
      <b>{fmtNumber(shown)}</b>
      <span>{label}</span>
    </div>
  );
}

/** Animates a number from 0 to its value once it is known. */
export function useCountUp(value: number, ms = 900) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!value) {
      setShown(0);
      return;
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return shown;
}
