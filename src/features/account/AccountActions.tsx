import React, { useState } from 'react';
import { FileText, Flag, Trash2 } from 'lucide-react';
import { ApiService } from '@core/api/apiService';
import { PRIVACY_URL, TERMS_URL } from '@core/config';
import { useApp } from '@core/store/AppContext';
import { Button } from '@shared/ui';

/** Report a problem, read the terms and delete the account. Both app stores require a way to delete an account in the app. */
export const AccountActions: React.FC = () => {
  const { isRtl, accountKind, deleteAccount, setShowBookingSuccessToast } = useApp();
  const [open, setOpen] = useState<'report' | 'delete' | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = (ar: string, en: string) => (isRtl ? ar : en);
  const show = (next: 'report' | 'delete') => { setError(''); setOpen(open === next ? null : next); };
  const run = async (action: () => Promise<{ success: boolean; error?: string; errorAr?: string }>, done: string) => {
    setBusy(true);
    setError('');
    const r = await action();
    setBusy(false);
    if (!r.success) { setError((isRtl ? r.errorAr : r.error) || t('لم يتم الإرسال. حاول مرة أخرى.', 'Not sent. Try again.')); return; }
    setOpen(null);
    setReason('');
    setShowBookingSuccessToast(done);
  };
  const row = 'w-full min-h-[52px] px-4 py-3 flex items-center gap-3.5 text-[15px] font-bold text-start hover:bg-[#FAFBFD] cursor-pointer';
  const signedIn = accountKind === 'student' || accountKind === 'instructor';
  if (!signedIn && !TERMS_URL && !PRIVACY_URL) return null;
  return (
    <div className="bg-white border border-[#E4E7EF] rounded-[20px] divide-y divide-[#E4E7EF] overflow-hidden text-[#0A1230]">
      {signedIn && <button type="button" className={row} aria-expanded={open === 'report'} onClick={() => show('report')}><Flag className="w-[18px] h-[18px] text-[#0044FC]" />{t('الإبلاغ عن مشكلة', 'Report a problem')}</button>}
      {open === 'report' && (
        <form className="p-4 space-y-3" onSubmit={(e) => { e.preventDefault(); if (reason.trim().length >= 5) void run(() => ApiService.sendReport(reason.trim()), t('وصلنا بلاغك وسنراجعه.', 'We received your report and will review it.')); else setError(t('اكتب ما حدث.', 'Write what happened.')); }}>
          <label className="block text-sm font-bold space-y-2"><span>{t('ماذا حدث؟', 'What happened?')}</span>
            <textarea value={reason} maxLength={1000} rows={4} onChange={(e) => setReason(e.target.value)} className="w-full p-3 rounded-xl border border-[#C9CEDB] text-[16px] font-normal focus:outline-none focus:border-[#0044FC]" /></label>
          {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
          <Button type="submit" variant="primary" fullWidth loading={busy}>{t('إرسال البلاغ', 'Send report')}</Button>
        </form>
      )}
      {TERMS_URL && <a className={row} href={TERMS_URL} target="_blank" rel="noopener noreferrer"><FileText className="w-[18px] h-[18px] text-[#0044FC]" />{t('شروط الاستخدام', 'Terms of use')}</a>}
      {PRIVACY_URL && <a className={row} href={PRIVACY_URL} target="_blank" rel="noopener noreferrer"><FileText className="w-[18px] h-[18px] text-[#0044FC]" />{t('سياسة الخصوصية', 'Privacy policy')}</a>}
      {signedIn && <button type="button" data-testid="delete-account-btn" className={`${row} text-[#B42318]`} aria-expanded={open === 'delete'} onClick={() => show('delete')}><Trash2 className="w-[18px] h-[18px]" />{t('حذف الحساب', 'Delete account')}</button>}
      {open === 'delete' && (
        <div className="p-4 space-y-3 text-sm">
          <p>{t('سنحذف اسمك ورقمك وصورك نهائياً. نحتفظ بسجلات الدفع بدون بياناتك الشخصية. لا يمكن التراجع عن الحذف.', 'We permanently remove your name, number and photos. Payment records stay without your personal details. This cannot be undone.')}</p>
          {error && <p role="alert" className="text-[#B42318] font-semibold">{error}</p>}
          <div className="flex gap-2">
            <Button variant="danger" loading={busy} onClick={() => void run(deleteAccount, t('تم حذف حسابك.', 'Your account was deleted.'))}>{t('حذف حسابي', 'Delete my account')}</Button>
            <Button variant="outline" disabled={busy} onClick={() => setOpen(null)}>{t('الاحتفاظ بالحساب', 'Keep my account')}</Button>
          </div>
        </div>
      )}
    </div>
  );
};
