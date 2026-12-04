import { useEffect, useState } from 'react';
import { auth } from '../api/endpoints';
import type { Role } from '../api/types';
import { useAuth } from '../auth';
import { ErrorBox, Field, useAction } from '../components/ui';
import { L, ROLE_LABEL, countVillages, fmtNumber } from '../labels';
import { usePrefs } from '../prefs';
import {
  importSeed,
  loadSeed,
  type ImportProgress,
  type SeedItem,
} from '../importSeed';
import { clearAtlasCache } from '../atlasCache';

export default function AdminPage() {
  const { can } = useAuth();
  const { t } = usePrefs();
  if (!can('ADMIN'))
    return (
      <p className="empty">
        {t('هذه الصفحة للمسؤول فقط.', 'This page is for admins only.')}
      </p>
    );
  return (
    <div className="admin-grid">
      <RoleCard />
      <ImportCard />
    </div>
  );
}

function RoleCard() {
  const { t } = usePrefs();
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<Role>('EDITOR');
  const [done, setDone] = useState('');
  const { busy, error, run } = useAction();
  return (
    <section className="card">
      <h2>{t('تغيير صلاحية مستخدم', 'Change a user’s role')}</h2>
      <p className="muted">
        {t(
          'تغيير الصلاحية يُسجَّل في سجل التدقيق، ويُنهي جلسات المستخدم الحالية حتى تُطبَّق الصلاحية الجديدة فوراً.',
          'Role changes are written to the audit log and end the user’s current sessions so the new role applies immediately.',
        )}
      </p>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          setDone('');
          const u = await run(() => auth.setRole(Number(userId), role));
          if (u)
            setDone(
              t(
                `أصبح ${u.email} ${L(ROLE_LABEL[u.role])}.`,
                `${u.email} is now ${L(ROLE_LABEL[u.role])}.`,
              ),
            );
        }}
      >
        <Field
          label={t('رقم المستخدم (id)', 'User id')}
          hint={t(
            'يظهر للمستخدم بعد التسجيل في /auth/me',
            'Shown to the user at /auth/me after signing up',
          )}
        >
          <input
            type="number"
            min={1}
            required
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
        </Field>
        <Field label={t('الصلاحية', 'Role')}>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {L(ROLE_LABEL[r])}
              </option>
            ))}
          </select>
        </Field>
        <ErrorBox error={error} />
        {done && <div className="notice">{done}</div>}
        <button className="primary" disabled={busy}>
          {t('حفظ', 'Save')}
        </button>
      </form>
    </section>
  );
}

function ImportCard() {
  const { t } = usePrefs();
  const [items, setItems] = useState<SeedItem[] | null>(null);
  const [seedError, setSeedError] = useState<unknown>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [finished, setFinished] = useState(false);
  const { busy, error, run } = useAction();
  useEffect(() => {
    loadSeed().then(setItems).catch(setSeedError);
  }, []);
  const count = items?.length ?? 0;
  const pct = progress ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <section className="card">
      <h2>{t('استيراد القرى الحقيقية', 'Import the real villages')}</h2>
      <p className="muted">
        {t(
          `يضيف ${count ? `${countVillages(count)} من ` : ''}القرى الفلسطينية الحقيقية مع أرقام السكان والمعالم، وكل رقم بمصدره (ويكيبيديا، الجهاز المركزي للإحصاء، PalQuest). القرى الموجودة مسبقاً تُتخطّى، فالضغط مرتين آمن. كل شيء يدخل كـ"مسودة" حتى يوثّقه مدقق.`,
          `Adds ${count ? countVillages(count) : 'the'} real Palestinian villages with population figures and landmarks, each with its source (Wikipedia, PCBS, PalQuest). Villages that already exist are skipped, so running it twice is safe. Everything arrives as "Draft" until a verifier reviews it.`,
        )}
      </p>
      {progress && (
        <div className="progress" aria-live="polite">
          <div className="progress-track">
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="small">
            {progress.waitingSeconds
              ? t(
                  `وصلنا حد الطلبات بالدقيقة، نكمل بعد ${progress.waitingSeconds} ث…`,
                  `Rate limit reached, continuing in ${progress.waitingSeconds}s…`,
                )
              : finished
                ? t(
                    `تم: أُضيفت ${countVillages(progress.created)}، و${countVillages(progress.skipped)} كانت موجودة، مع ${fmtNumber(progress.records)} سجل سكان ومعلم.`,
                    `Done: ${countVillages(progress.created)} added, ${countVillages(progress.skipped)} already there, ${fmtNumber(progress.records)} population and entry records.`,
                  )
                : `${progress.done}/${progress.total} · ${progress.current}`}
          </p>
        </div>
      )}
      <ErrorBox error={seedError} />
      <ErrorBox error={error} />
      <button
        className="primary"
        disabled={busy || !items}
        onClick={() =>
          run(async () => {
            setFinished(false);
            await importSeed(items!, setProgress);
            clearAtlasCache();
            setFinished(true);
          })
        }
      >
        {busy
          ? t('جارٍ الاستيراد…', 'Importing…')
          : t('استيراد الآن', 'Import now')}
      </button>
    </section>
  );
}
