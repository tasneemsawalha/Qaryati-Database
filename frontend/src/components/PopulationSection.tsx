import { useCallback, useEffect, useState } from 'react';
import { population } from '../api/endpoints';
import type { Page, PopulationRecord } from '../api/types';
import { useAuth } from '../auth';
import { fmtNumber } from '../labels';
import { usePrefs } from '../prefs';
import Sparkline from './Sparkline';
import {
  Empty,
  ErrorBox,
  Field,
  Loading,
  SourceText,
  StatusBadge,
  useAction,
} from './ui';

interface Draft {
  year: string;
  population: string;
  source: string;
  notes: string;
}
const blank: Draft = { year: '', population: '', source: '', notes: '' };

export default function PopulationSection({
  villageId,
}: {
  villageId: number;
}) {
  const { can } = useAuth();
  const { t } = usePrefs();
  const [page, setPage] = useState<Page<PopulationRecord> | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [editing, setEditing] = useState<PopulationRecord | 'new' | null>(null);
  const action = useAction();

  const load = useCallback(() => {
    population.list(villageId).then(setPage).catch(setLoadError);
  }, [villageId]);
  useEffect(load, [load]);

  if (loadError) return <ErrorBox error={loadError} />;
  if (!page) return <Loading />;

  // Several sources may report different figures for the same year; show them side by side.
  const years = new Map<number, number>();
  for (const r of page.data) years.set(r.year, (years.get(r.year) ?? 0) + 1);
  const max = Math.max(1, ...page.data.map((r) => r.population));
  // Chart: one point per year (the median when sources disagree).
  const series = [...years.keys()]
    .sort((a, b) => a - b)
    .map((year) => {
      const values = page.data
        .filter((r) => r.year === year)
        .map((r) => r.population)
        .sort((a, b) => a - b);
      return { year, population: values[Math.floor(values.length / 2)] };
    });

  return (
    <section className="card">
      <div className="section-head">
        <h2>{t('السجل السكاني', 'Population records')}</h2>
        {can('EDITOR', 'ADMIN') && editing === null && (
          <button onClick={() => setEditing('new')}>
            + {t('إضافة سجل', 'Add record')}
          </button>
        )}
      </div>
      <p className="muted">
        {t(
          'كل رقم مرتبط بسنة ومصدر. إذا اختلفت المصادر لنفس السنة تُحفظ كل الأرقام ولا يُستبدل أحدها بالآخر.',
          'Every figure has a year and a source. When sources disagree for the same year, all figures are kept side by side.',
        )}
      </p>
      {series.length > 1 && (
        <div className="chart-box">
          <Sparkline
            series={series}
            highlightYear={series[series.length - 1].year}
            width={560}
            height={160}
          />
        </div>
      )}
      {editing && (
        <PopulationForm
          initial={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSave={(body) =>
            action.run(async () => {
              if (editing === 'new') await population.create(villageId, body);
              else
                await population.update(villageId, editing.id, {
                  ...body,
                  version: editing.version,
                });
              setEditing(null);
              load();
            })
          }
          busy={action.busy}
        />
      )}
      <ErrorBox error={action.error} />
      {page.data.length === 0 ? (
        <Empty>
          {t('لا توجد سجلات سكانية بعد.', 'No population records yet.')}
        </Empty>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>{t('السنة', 'Year')}</th>
              <th>{t('عدد السكان', 'Population')}</th>
              <th>{t('المصدر', 'Source')}</th>
              <th>{t('الحالة', 'Status')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {page.data.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.year}
                  {(years.get(r.year) ?? 0) > 1 && (
                    <span
                      className="badge badge-warn"
                      title={t(
                        'أكثر من مصدر لنفس السنة',
                        'More than one source for this year',
                      )}
                    >
                      {t('مصادر متعددة', 'Multiple sources')}
                    </span>
                  )}
                </td>
                <td>
                  <div className="mini-bar">
                    <span style={{ width: `${(r.population / max) * 100}%` }} />
                  </div>
                  {fmtNumber(r.population)}
                </td>
                <td className="source-cell">
                  <SourceText text={r.source} />
                  {r.notes && (
                    <small className="muted d-block" dir="auto">
                      {r.notes}
                    </small>
                  )}
                </td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td>
                  <div className="row-actions">
                    {can('EDITOR', 'ADMIN') && (
                      <button className="link" onClick={() => setEditing(r)}>
                        {t('تعديل', 'Edit')}
                      </button>
                    )}
                    {can('VERIFIER', 'ADMIN') && r.status === 'DRAFT' && (
                      <button
                        className="link"
                        onClick={() =>
                          action.run(async () => {
                            await population.verify(villageId, r.id, r.version);
                            load();
                          })
                        }
                      >
                        {t('توثيق', 'Verify')}
                      </button>
                    )}
                    {can('ADMIN') && (
                      <button
                        className="link danger"
                        onClick={() =>
                          confirm(t('حذف هذا السجل؟', 'Delete this record?')) &&
                          action.run(async () => {
                            await population.remove(villageId, r.id, r.version);
                            load();
                          })
                        }
                      >
                        {t('حذف', 'Delete')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function PopulationForm({
  initial,
  onSave,
  onCancel,
  busy,
}: {
  initial?: PopulationRecord;
  onSave: (body: Record<string, unknown>) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const { t } = usePrefs();
  const [d, setD] = useState<Draft>(
    initial
      ? {
          year: String(initial.year),
          population: String(initial.population),
          source: initial.source,
          notes: initial.notes ?? '',
        }
      : blank,
  );
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setD({ ...d, [k]: e.target.value });
  return (
    <form
      className="form inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          year: Number(d.year),
          population: Number(d.population),
          source: d.source.trim(),
          notes: d.notes.trim() || (initial ? null : undefined),
        });
      }}
    >
      <div className="row">
        <Field label={t('السنة', 'Year')}>
          <input
            type="number"
            required
            min={1}
            max={new Date().getFullYear()}
            value={d.year}
            onChange={set('year')}
          />
        </Field>
        <Field label={t('عدد السكان', 'Population')}>
          <input
            type="number"
            required
            min={0}
            value={d.population}
            onChange={set('population')}
          />
        </Field>
      </div>
      <Field
        label={t('المصدر', 'Source')}
        hint={t(
          'إلزامي: مثلاً الجهاز المركزي للإحصاء الفلسطيني، تعداد 2017',
          'Required — e.g. Palestinian Central Bureau of Statistics, Census 2017',
        )}
      >
        <input required value={d.source} onChange={set('source')} />
      </Field>
      <Field label={t('ملاحظات', 'Notes')}>
        <input value={d.notes} onChange={set('notes')} />
      </Field>
      <div className="form-actions">
        <button className="primary" disabled={busy}>
          {t('حفظ', 'Save')}
        </button>
        <button type="button" onClick={onCancel}>
          {t('إلغاء', 'Cancel')}
        </button>
      </div>
    </form>
  );
}
