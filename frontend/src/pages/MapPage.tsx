import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { villages } from '../api/endpoints';
import type { Village } from '../api/types';
import { ErrorBox, Loading, StatusBadge } from '../components/ui';
import VillageMap, { type MapPoint } from '../components/VillageMap';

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

export default function MapPage() {
  const navigate = useNavigate();
  const [list, setList] = useState<Village[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [fly, setFly] = useState<{ id: number; nonce: number } | null>(null);

  useEffect(() => {
    loadAll().then(setList).catch(setError);
  }, []);

  const points: MapPoint[] = useMemo(
    () =>
      (list ?? [])
        .filter((v) => v.latitude != null && v.longitude != null)
        .map((v) => ({
          id: v.id,
          name: v.arabicName,
          governorate: v.governorate,
          latitude: v.latitude!,
          longitude: v.longitude!,
          verified: v.status === 'VERIFIED',
        })),
    [list],
  );
  const withoutCoords = (list ?? []).filter(
    (v) => v.latitude == null || v.longitude == null,
  );

  if (error) return <ErrorBox error={error} />;
  if (!list) return <Loading />;

  return (
    <section>
      <h1>خريطة القرى</h1>
      <p className="muted">
        {points.length} من {list.length} قرية عندها إحداثيات موثّقة بمصدر. اكبسي
        على نقطة لفتح صفحة القرية.
      </p>
      <div className="map-layout">
        <div className="card map-card">
          <VillageMap
            points={points}
            onSelect={(id) => navigate(`/villages/${id}`)}
            flyTo={fly}
          />
          <div className="map-legend">
            <span>
              <i className="dot dot-verified" /> موثّقة
            </span>
            <span>
              <i className="dot dot-draft" /> مسودة
            </span>
          </div>
        </div>
        <aside className="card map-list">
          <h2>القرى</h2>
          <ul className="plain">
            {points.map((p) => (
              <li key={p.id}>
                <button
                  className="link"
                  onClick={() => setFly({ id: p.id, nonce: Date.now() })}
                >
                  {p.name}
                </button>
                <span className="muted"> · {p.governorate}</span>
              </li>
            ))}
          </ul>
          {withoutCoords.length > 0 && (
            <>
              <h4>بدون إحداثيات</h4>
              <ul className="plain">
                {withoutCoords.map((v) => (
                  <li key={v.id}>
                    <Link to={`/villages/${v.id}`}>{v.arabicName}</Link>{' '}
                    <StatusBadge status={v.status} />
                  </li>
                ))}
              </ul>
              <p className="muted small">
                ما بنحط نقطة على الخريطة إلا إذا الإحداثيات إلها مصدر.
              </p>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
