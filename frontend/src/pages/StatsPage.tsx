import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { villages } from '../api/endpoints';
import { Empty, ErrorBox, Loading } from '../components/ui';
import { fmtNumber, govName, unitLabel } from '../labels';
import { usePrefs } from '../prefs';
import { useCountUp } from './VillagesPage';

export default function StatsPage() {
  const { t } = usePrefs();
  const [rows, setRows] = useState<
    { governorate: string; count: number }[] | null
  >(null);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    villages.stats().then(setRows).catch(setError);
  }, []);
  const sorted = [...(rows ?? [])].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...sorted.map((r) => r.count));
  const total = sorted.reduce((s, r) => s + r.count, 0);
  const shown = useCountUp(total);
  return (
    <section>
      <div className="stats-head">
        <div>
          <h1>{t('القرى حسب المحافظة', 'Villages by governorate')}</h1>
          <p className="muted">
            {t(
              'الأرقام محسوبة مباشرة في قاعدة البيانات باستعلام SQL (GROUP BY).',
              'Counted directly in the database with a SQL query (GROUP BY).',
            )}
          </p>
        </div>
        <div className="stat-tile">
          <b>{fmtNumber(shown)}</b>
          <span>{unitLabel(total, 'قرى', 'قرية', 'village', 'villages')}</span>
        </div>
        <div className="stat-tile">
          <b>{fmtNumber(sorted.length)}</b>
          <span>
            {unitLabel(
              sorted.length,
              'محافظات',
              'محافظة',
              'governorate',
              'governorates',
            )}
          </span>
        </div>
      </div>
      <ErrorBox error={error} />
      {!rows && !error && <Loading />}
      {rows?.length === 0 && (
        <Empty>{t('لا توجد بيانات بعد.', 'No data yet.')}</Empty>
      )}
      <div className="bars card">
        {sorted.map((r, i) => (
          <Link
            key={r.governorate}
            to={`/?governorate=${encodeURIComponent(r.governorate)}`}
            className="bar-row"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="bar-label">{govName(r.governorate)}</span>
            <span className="bar-track">
              <span
                className="bar"
                style={{ width: `${(r.count / max) * 100}%` }}
              />
            </span>
            <span className="bar-value">{fmtNumber(r.count)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
