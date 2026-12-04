import { useState } from 'react';
import type { ReactNode } from 'react';
import type { ReviewStatus } from '../api/types';
import { ApiError } from '../api/client';
import { usePrefs } from '../prefs';

export function StatusBadge({ status }: { status: ReviewStatus }) {
  const { t } = usePrefs();
  return status === 'VERIFIED' ? (
    <span
      className="badge badge-verified"
      title={t('تمت مراجعته من مدقق', 'Reviewed by a verifier')}
    >
      ✓ {t('موثّق', 'Verified')}
    </span>
  ) : (
    <span
      className="badge badge-draft"
      title={t('لم تتم مراجعته بعد', 'Not reviewed yet')}
    >
      {t('مسودة', 'Draft')}
    </span>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  const { t } = usePrefs();
  if (!error) return null;
  const message =
    error instanceof ApiError || error instanceof Error
      ? error.message
      : String(error);
  const requestId = error instanceof ApiError ? error.requestId : undefined;
  return (
    <div className="alert" role="alert">
      {message}
      {requestId && (
        <small className="muted">
          {' '}
          ({t('رقم الطلب', 'request')}: {requestId})
        </small>
      )}
    </div>
  );
}

export function Loading() {
  const { t } = usePrefs();
  return (
    <div className="loading">
      <span className="spinner" aria-hidden /> {t('جارٍ التحميل…', 'Loading…')}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const { t } = usePrefs();
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label={t('الصفحات', 'Pages')}>
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {t('السابق', 'Previous')}
      </button>
      <span>
        {t(`صفحة ${page} من ${totalPages}`, `Page ${page} of ${totalPages}`)}
      </span>
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        {t('التالي', 'Next')}
      </button>
    </nav>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}

/** Runs an async action, tracking busy state and errors for a button. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function run<T>(fn: () => Promise<T>): Promise<T | undefined> {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

/** Renders a source string; a trailing URL becomes a short link to the reference. */
export function SourceText({ text }: { text: string }) {
  const match = /^(.*?)\s*(?:—|-)?\s*(https?:\/\/\S+)(.*)$/s.exec(text);
  if (!match) return <>{text}</>;
  const [, label, url, rest] = match;
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    /* keep raw url */
  }
  return (
    <>
      {label || host}{' '}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="source-link"
        title={url}
      >
        {host} ↗
      </a>
      {rest}
    </>
  );
}

export function Source({ children }: { children: ReactNode }) {
  const { t } = usePrefs();
  if (!children) return null;
  return (
    <p className="source">
      {t('المصدر', 'Source')}:{' '}
      {typeof children === 'string' ? <SourceText text={children} /> : children}
    </p>
  );
}
