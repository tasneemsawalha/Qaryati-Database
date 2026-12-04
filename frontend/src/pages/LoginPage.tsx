import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { auth } from '../api/endpoints';
import { ErrorBox, Field, useAction } from '../components/ui';
import { usePrefs } from '../prefs';

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = usePrefs();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [note, setNote] = useState('');
  const { busy, error, run } = useAction();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setNote('');
    await run(async () => {
      if (mode === 'register') {
        await auth.register(email, password);
        setNote(
          t(
            'تم إنشاء الحساب بصلاحية "قارئ". يمنحك المسؤول صلاحية التحرير أو التدقيق.',
            'Account created with the "Reader" role. An admin can grant editor or verifier rights.',
          ),
        );
      }
      await login(email, password);
      navigate('/');
    });
  }

  return (
    <section className="narrow card auth-card">
      <h1>{t('أهلاً فيك في قريتي', 'Welcome to Qaryati')}</h1>
      <p className="muted">
        {t(
          'التصفح مفتوح للجميع. الدخول للمحررين والمدققين والمسؤولين.',
          'Browsing is open to everyone. Sign in to edit, verify or administer.',
        )}
      </p>
      <div className="tabs">
        <button
          className={mode === 'login' ? 'active' : ''}
          onClick={() => setMode('login')}
        >
          {t('تسجيل الدخول', 'Sign in')}
        </button>
        <button
          className={mode === 'register' ? 'active' : ''}
          onClick={() => setMode('register')}
        >
          {t('حساب جديد', 'Create account')}
        </button>
      </div>
      <form onSubmit={submit} className="form">
        <Field label={t('البريد الإلكتروني', 'Email')}>
          <input
            type="email"
            dir="ltr"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field
          label={t('كلمة المرور', 'Password')}
          hint={
            mode === 'register'
              ? t('12 حرفاً على الأقل', 'At least 12 characters')
              : undefined
          }
        >
          <input
            type="password"
            dir="ltr"
            required
            minLength={mode === 'register' ? 12 : 1}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <ErrorBox error={error} />
        {note && <div className="notice">{note}</div>}
        <button type="submit" className="primary" disabled={busy}>
          {busy
            ? '…'
            : mode === 'login'
              ? t('دخول', 'Sign in')
              : t('إنشاء حساب', 'Create account')}
        </button>
      </form>
    </section>
  );
}
