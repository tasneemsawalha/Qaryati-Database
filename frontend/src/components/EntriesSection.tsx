import { useCallback, useEffect, useState } from 'react';
import { entries } from '../api/endpoints';
import type { EntryKind, KnowledgeEntry, Page } from '../api/types';
import { useAuth } from '../auth';
import { KIND_LABEL, KIND_SINGULAR, L, type Bi } from '../labels';
import { usePrefs } from '../prefs';
import {
  Empty,
  ErrorBox,
  Field,
  Loading,
  Source,
  StatusBadge,
  useAction,
} from './ui';

const CATEGORY_HINT: Record<EntryKind, Bi> = {
  EVENT: { ar: 'مثلاً: سياسي، اجتماعي', en: 'e.g. political, social' },
  LANDMARK: {
    ar: 'مثلاً: عين ماء، مقام، موقع أثري، مطل',
    en: 'e.g. spring, shrine, archaeological site, viewpoint',
  },
  HERITAGE: {
    ar: 'مثلاً: حرفة، طعام، ممارسة زراعية',
    en: 'e.g. craft, food, farming practice',
  },
  ECONOMY: {
    ar: 'مثلاً: زيتون، حبوب، صناعة',
    en: 'e.g. olives, grain, industry',
  },
  FACILITY: {
    ar: 'مثلاً: مدرسة، عيادة، مكتبة، ملعب',
    en: 'e.g. school, clinic, library, pitch',
  },
};

export default function EntriesSection({
  villageId,
  kind,
}: {
  villageId: number;
  kind: EntryKind;
}) {
  const { can } = useAuth();
  const { t } = usePrefs();
  const [page, setPage] = useState<Page<KnowledgeEntry> | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [editing, setEditing] = useState<KnowledgeEntry | 'new' | null>(null);
  const action = useAction();

  const load = useCallback(() => {
    entries.list(villageId, kind).then(setPage).catch(setLoadError);
  }, [villageId, kind]);
  useEffect(load, [load]);

  if (loadError) return <ErrorBox error={loadError} />;
  if (!page) return <Loading />;

  return (
    <section>
      <div className="section-head">
        <h2>{L(KIND_LABEL[kind])}</h2>
        {can('EDITOR', 'ADMIN') && editing === null && (
          <button onClick={() => setEditing('new')}>
            + {t('إضافة', 'Add')} {L(KIND_SINGULAR[kind])}
          </button>
        )}
      </div>
      {kind === 'FACILITY' && (
        <p className="muted">
          {t(
            'معلومات المرافق للتعريف فقط — المشروع ليس نظاماً لتقديم الشكاوى أو إدارة الخدمات.',
            'Facility information is descriptive only — this is not a complaints or service-management system.',
          )}
        </p>
      )}
      {editing && (
        <EntryForm
          kind={kind}
          initial={editing === 'new' ? undefined : editing}
          busy={action.busy}
          onCancel={() => setEditing(null)}
          onSave={(body) =>
            action.run(async () => {
              if (editing === 'new')
                await entries.create(villageId, { ...body, kind });
              else
                await entries.update(villageId, editing.id, {
                  ...body,
                  version: editing.version,
                });
              setEditing(null);
              load();
            })
          }
        />
      )}
      <ErrorBox error={action.error} />
      {page.data.length === 0 && (
        <Empty>{t('لا توجد مدخلات بعد.', 'No entries yet.')}</Empty>
      )}
      <div className={kind === 'EVENT' ? 'timeline' : 'grid'}>
        {page.data.map((e) => (
          <div key={e.id} className="card entry">
            <div className="card-head">
              <h3 dir="auto">
                {kind === 'EVENT' && e.year != null && (
                  <span className="year">{e.year}</span>
                )}
                {e.title}
              </h3>
              <StatusBadge status={e.status} />
            </div>
            {e.category && (
              <span className="chip" dir="auto">
                {e.category}
              </span>
            )}
            <p className="prose" dir="auto">
              {e.description}
            </p>
            {kind !== 'EVENT' && e.year != null && (
              <p className="muted">
                {t('السنة', 'Year')}: {e.year}
              </p>
            )}
            <Source>{e.source}</Source>
            <div className="row-actions">
              {can('EDITOR', 'ADMIN') && (
                <button className="link" onClick={() => setEditing(e)}>
                  {t('تعديل', 'Edit')}
                </button>
              )}
              {can('VERIFIER', 'ADMIN') && e.status === 'DRAFT' && (
                <button
                  className="link"
                  onClick={() =>
                    action.run(async () => {
                      await entries.verify(villageId, e.id, e.version);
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
                    confirm(t(`حذف "${e.title}"؟`, `Delete "${e.title}"?`)) &&
                    action.run(async () => {
                      await entries.remove(villageId, e.id, e.version);
                      load();
                    })
                  }
                >
                  {t('حذف', 'Delete')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function EntryForm({
  kind,
  initial,
  busy,
  onSave,
  onCancel,
}: {
  kind: EntryKind;
  initial?: KnowledgeEntry;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const { t } = usePrefs();
  const [d, setD] = useState({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    source: initial?.source ?? '',
    category: initial?.category ?? '',
    year: initial?.year?.toString() ?? '',
    latitude: initial?.latitude?.toString() ?? '',
    longitude: initial?.longitude?.toString() ?? '',
  });
  const set =
    (k: keyof typeof d) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setD({ ...d, [k]: e.target.value });
  const empty = initial ? null : undefined;
  const num = (s: string) => (s.trim() === '' ? empty : Number(s));

  return (
    <form
      className="form card inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          title: d.title.trim(),
          description: d.description.trim(),
          source: d.source.trim(),
          category: d.category.trim() || empty,
          year: num(d.year),
          latitude: num(d.latitude),
          longitude: num(d.longitude),
        });
      }}
    >
      <Field label={t('العنوان', 'Title')}>
        <input required value={d.title} onChange={set('title')} />
      </Field>
      <Field label={t('الوصف', 'Description')}>
        <textarea
          required
          rows={4}
          value={d.description}
          onChange={set('description')}
        />
      </Field>
      <div className="row">
        <Field label={t('التصنيف', 'Category')} hint={L(CATEGORY_HINT[kind])}>
          <input value={d.category} onChange={set('category')} />
        </Field>
        <Field
          label={
            kind === 'EVENT'
              ? t('السنة (إلزامية)', 'Year (required)')
              : t('السنة', 'Year')
          }
        >
          <input
            type="number"
            required={kind === 'EVENT'}
            max={new Date().getFullYear()}
            value={d.year}
            onChange={set('year')}
          />
        </Field>
      </div>
      {kind !== 'EVENT' && kind !== 'ECONOMY' && (
        <div className="row">
          <Field label={t('خط العرض', 'Latitude')}>
            <input
              type="number"
              step="any"
              min={-90}
              max={90}
              value={d.latitude}
              onChange={set('latitude')}
            />
          </Field>
          <Field label={t('خط الطول', 'Longitude')}>
            <input
              type="number"
              step="any"
              min={-180}
              max={180}
              value={d.longitude}
              onChange={set('longitude')}
            />
          </Field>
        </div>
      )}
      <Field
        label={t('المصدر', 'Source')}
        hint={t(
          'إلزامي — كتاب، أرشيف، مقابلة موثقة، موقع رسمي…',
          'Required — a book, archive, recorded interview, official website…',
        )}
      >
        <input required value={d.source} onChange={set('source')} />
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
