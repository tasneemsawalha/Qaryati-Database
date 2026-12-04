import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { villages } from '../api/endpoints';
import type { EntryKind, Village } from '../api/types';
import { useAuth } from '../auth';
import {
  ErrorBox,
  Loading,
  Source,
  SourceText,
  StatusBadge,
  useAction,
} from '../components/ui';
import {
  KIND_LABEL,
  L,
  NAME_TYPE_LABEL,
  RELATION_LABEL,
  fmtDate,
  fmtNumber,
  govName,
  villageAltName,
  villageName,
} from '../labels';
import { usePrefs } from '../prefs';
import PopulationSection from '../components/PopulationSection';
import EntriesSection from '../components/EntriesSection';
import AuditSection from '../components/AuditSection';
import VillageMap from '../components/VillageMap';

type Tab = 'overview' | 'population' | EntryKind | 'audit';
const KINDS: EntryKind[] = [
  'EVENT',
  'LANDMARK',
  'HERITAGE',
  'ECONOMY',
  'FACILITY',
];

export default function VillagePage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { can } = useAuth();
  const { t } = usePrefs();
  const [village, setVillage] = useState<Village | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const action = useAction();

  const load = useCallback(() => {
    villages.get(id).then(setVillage).catch(setLoadError);
  }, [id]);
  useEffect(load, [load]);

  if (loadError) return <ErrorBox error={loadError} />;
  if (!village) return <Loading />;
  const v = village;

  const tabs: [Tab, string][] = [
    ['overview', t('نظرة عامة', 'Overview')],
    ['population', t('السكان', 'Population')],
    ...KINDS.map((k) => [k, L(KIND_LABEL[k])] as [Tab, string]),
    ...(can('VERIFIER', 'ADMIN')
      ? ([['audit', t('سجل التغييرات', 'Change log')]] as [Tab, string][])
      : []),
  ];

  return (
    <article>
      <header className="village-head">
        <div>
          <p className="crumbs">
            <Link to="/">{t('القرى', 'Villages')}</Link> /{' '}
            {t('محافظة', 'Governorate:')} {govName(v.governorate)}
          </p>
          <h1>
            {villageName(v)}{' '}
            {villageAltName(v) && (
              <span
                className={
                  villageAltName(v) === v.englishName ? 'latin' : 'alt-name'
                }
              >
                {villageAltName(v)}
              </span>
            )}
          </h1>
          <p className="muted">
            <StatusBadge status={v.status} />{' '}
            {v.verifiedAt &&
              `${t('وُثّقت', 'Verified')} ${fmtDate(v.verifiedAt)} · `}
            {t('آخر تحديث', 'Updated')} {fmtDate(v.updatedAt)} ·{' '}
            {t('النسخة', 'version')} {v.version}
          </p>
        </div>
        <div className="actions">
          {can('EDITOR', 'ADMIN') && (
            <Link className="button" to={`/villages/${v.id}/edit`}>
              {t('تعديل', 'Edit')}
            </Link>
          )}
          {can('VERIFIER', 'ADMIN') && v.status === 'DRAFT' && (
            <button
              disabled={action.busy}
              onClick={() =>
                action.run(async () => {
                  // The verify response omits relations (aliases), so reload the full record.
                  await villages.verify(v.id, v.version);
                  setVillage(await villages.get(v.id));
                })
              }
            >
              {t('توثيق', 'Verify')}
            </button>
          )}
          {can('ADMIN') && (
            <button
              className="danger"
              disabled={action.busy}
              onClick={() => {
                if (
                  !confirm(
                    t(
                      `حذف قرية ${v.arabicName} مع كل سجلاتها؟ لا يمكن التراجع.`,
                      `Delete ${villageName(v)} with all its records? This cannot be undone.`,
                    ),
                  )
                )
                  return;
                void action.run(async () => {
                  await villages.remove(v.id, v.version);
                  navigate('/');
                });
              }}
            >
              {t('حذف', 'Delete')}
            </button>
          )}
        </div>
      </header>
      <ErrorBox error={action.error} />

      <div className="tabs scroll">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            className={tab === key ? 'active' : ''}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <Overview v={v} />}
      {tab === 'population' && <PopulationSection villageId={v.id} />}
      {KINDS.includes(tab as EntryKind) && (
        <EntriesSection key={tab} villageId={v.id} kind={tab as EntryKind} />
      )}
      {tab === 'audit' && <AuditSection villageId={v.id} />}
    </article>
  );
}

function Overview({ v }: { v: Village }) {
  const { t, lang } = usePrefs();
  const hasCoords = v.latitude != null && v.longitude != null;
  return (
    <div className="two-col">
      {lang === 'en' && (
        <p className="notice wide">
          Village content is kept in Arabic, as written by contributors and the
          cited sources. Names, labels and figures are shown in English.
        </p>
      )}
      <section className="card">
        <h2>{t('الهوية والأسماء', 'Identity & names')}</h2>
        <dl className="facts">
          <dt>{t('الاسم', 'Arabic name')}</dt>
          <dd lang="ar">{v.arabicName}</dd>
          {v.englishName && (
            <>
              <dt>{t('بالإنجليزية', 'English name')}</dt>
              <dd className="latin">{v.englishName}</dd>
            </>
          )}
          <dt>{t('المحافظة', 'Governorate')}</dt>
          <dd>{govName(v.governorate)}</dd>
          {v.localCouncil && (
            <>
              <dt>{t('الهيئة المحلية', 'Local council')}</dt>
              <dd dir="auto">{v.localCouncil}</dd>
            </>
          )}
          {v.municipalityRelationship && (
            <>
              <dt>{t('العلاقة البلدية', 'Municipal status')}</dt>
              <dd dir="auto">{v.municipalityRelationship}</dd>
            </>
          )}
        </dl>
        {v.nameOrigin && (
          <>
            <h3>{t('أصل التسمية', 'Name origin')}</h3>
            <p dir="auto">{v.nameOrigin}</p>
            <Source>{v.nameOriginSource}</Source>
          </>
        )}
        {(v.aliases ?? []).length > 0 && (
          <>
            <h3>{t('أسماء أخرى', 'Other names')}</h3>
            <ul className="plain">
              {(v.aliases ?? []).map((a) => (
                <li key={`${a.type}-${a.value}`}>
                  <b>{a.value}</b>{' '}
                  <span className="muted">— {L(NAME_TYPE_LABEL[a.type])}</span>
                  {a.source && (
                    <span className="muted">
                      {' '}
                      · {t('المصدر', 'Source')}: <SourceText text={a.source} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="card">
        <h2>{t('الجغرافيا والموقع', 'Geography & location')}</h2>
        {v.locationDescription && <p dir="auto">{v.locationDescription}</p>}
        <dl className="facts">
          {hasCoords && (
            <>
              <dt>{t('الإحداثيات', 'Coordinates')}</dt>
              <dd dir="ltr" className="latin">
                {v.latitude!.toFixed(4)}, {v.longitude!.toFixed(4)}{' '}
                <a
                  href={`https://www.openstreetmap.org/?mlat=${v.latitude}&mlon=${v.longitude}#map=14/${v.latitude}/${v.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  OpenStreetMap ↗
                </a>
              </dd>
            </>
          )}
          {v.elevationMeters != null && (
            <>
              <dt>{t('الارتفاع', 'Elevation')}</dt>
              <dd>
                {fmtNumber(v.elevationMeters)} {t('م', 'm')}
              </dd>
            </>
          )}
          {v.landAreaKm2 != null && (
            <>
              <dt>{t('المساحة', 'Land area')}</dt>
              <dd>
                {fmtNumber(v.landAreaKm2)} {t('كم²', 'km²')}
              </dd>
            </>
          )}
        </dl>
        {v.nearbyPlaces && v.nearbyPlaces.length > 0 && (
          <>
            <h3>{t('أماكن قريبة', 'Nearby places')}</h3>
            <ul className="plain">
              {v.nearbyPlaces.map((p, i) => (
                <li key={i}>
                  <span dir="auto">{p.name}</span>{' '}
                  <span className="muted">
                    — {L(RELATION_LABEL[p.relationship])}
                  </span>
                  {p.distanceKm != null && (
                    <span className="muted">
                      {' '}
                      · {fmtNumber(p.distanceKm)} {t('كم', 'km')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        {hasCoords && (
          <VillageMap
            height={280}
            focusId={v.id}
            selectedId={v.id}
            points={[
              {
                id: v.id,
                name: villageName(v),
                subtitle: govName(v.governorate),
                latitude: v.latitude!,
                longitude: v.longitude!,
                verified: v.status === 'VERIFIED',
              },
            ]}
          />
        )}
        {!hasCoords && !v.locationDescription && (
          <p className="muted">
            {t('لا توجد بيانات جغرافية بعد.', 'No geographic data yet.')}
          </p>
        )}
      </section>

      {v.historicalOverview && (
        <section className="card wide">
          <h2>{t('لمحة تاريخية', 'Historical overview')}</h2>
          <p className="prose" dir="auto">
            {v.historicalOverview}
          </p>
          <Source>{v.historySource}</Source>
        </section>
      )}
    </div>
  );
}
