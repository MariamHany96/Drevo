import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ApiService } from '@core/api/apiService';
import { useApp } from '@core/store/AppContext';
import { toAsciiDigits } from '@core/validation/egyptianValidation';
import { Button, DrevoLogo } from '@shared/ui';

/** Administrators use an email address, a password and a code from their authenticator app. */
export const AdminSignIn: React.FC = () => {
  const { isRtl, setRole, refreshAccount } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || (code !== '' && code.length !== 6)) {
      setError(isRtl ? 'أدخل البريد وكلمة المرور ورمز المصادقة.' : 'Enter your email, password and authenticator code.');
      return;
    }
    setBusy(true);
    setError('');
    const r = await ApiService.adminLogin(email.trim(), password, code);
    if (r.success) await refreshAccount();
    else { setCode(''); setError((isRtl ? r.errorAr : r.error) || (isRtl ? 'تعذر تسجيل الدخول. حاول مرة أخرى.' : 'Could not sign in. Try again.')); }
    setBusy(false);
  };
  const field = 'w-full h-[52px] px-4 rounded-xl bg-white border border-[#C9CEDB] text-[16px] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]';
  return (
    <main dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FA] flex items-center justify-center p-5">
      <form onSubmit={submit} className="w-full max-w-md bg-white rounded-[24px] p-6 yd-card-shadow space-y-4" noValidate>
        <DrevoLogo variant="dark" size="md" />
        <h1 className="text-xl font-extrabold text-[#0A1230] flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-[#0044FC]" />{isRtl ? 'دخول الإدارة' : 'Administrator sign-in'}</h1>
        {error && <p role="alert" className="p-3 rounded-xl bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-sm font-semibold">{error}</p>}
        <label className="block text-sm font-bold text-[#0A1230] space-y-2"><span>{isRtl ? 'البريد الإلكتروني' : 'Email'}</span>
          <input dir="ltr" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
        <label className="block text-sm font-bold text-[#0A1230] space-y-2"><span>{isRtl ? 'كلمة المرور' : 'Password'}</span>
          <input dir="ltr" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} /></label>
        <label className="block text-sm font-bold text-[#0A1230] space-y-2"><span>{isRtl ? 'رمز تطبيق المصادقة' : 'Authenticator code'}</span>
          <input dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(toAsciiDigits(e.target.value).replace(/\D/g, ''))} className={`${field} font-mono tabular-nums tracking-widest`} /></label>
        <Button type="submit" variant="primary" size="lg" fullWidth loading={busy}>{isRtl ? 'تسجيل الدخول' : 'Sign in'}</Button>
        <Button type="button" variant="ghost" fullWidth onClick={() => setRole('student')}>{isRtl ? 'العودة إلى التطبيق' : 'Back to the app'}</Button>
      </form>
    </main>
  );
};
