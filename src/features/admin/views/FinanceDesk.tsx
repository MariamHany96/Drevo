import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { ApiService } from '@core/api/apiService';
import { useApp } from '@core/store/AppContext';
import { Button, SkeletonList } from '@shared/ui';

type Desk = { paymentsToReview: any[]; payouts: any[]; refunds: any[]; bankAccounts: any[]; centerEarnings: any[] };

/** Money that waits for a person: transfers to confirm, payouts, refunds and new bank accounts. */
export const FinanceDesk: React.FC = () => {
  const { isRtl, setShowBookingSuccessToast, refreshAccount } = useApp();
  const [desk, setDesk] = useState<Desk | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  /** The step that waits for a typed transfer reference. */
  const [asking, setAsking] = useState<{ id: string; run: (reference: string) => Promise<any> } | null>(null);
  const [reference, setReference] = useState('');
  const t = (ar: string, en: string) => (isRtl ? ar : en);
  const egp = (n: number) => `${Number(n || 0).toLocaleString()} ${t('ج.م', 'EGP')}`;

  const load = useCallback(async () => {
    const r = await ApiService.getFinanceDesk();
    setFailed(!r.success);
    if (r.success) setDesk(r as unknown as Desk);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const act = async (id: string, run: () => Promise<any>) => {
    setBusy(id);
    const r = await run();
    setShowBookingSuccessToast(r.success ? t('تم الحفظ.', 'Saved.') : (isRtl ? r.errorAr : r.error) || t('لم يتم الحفظ. حدّث الصفحة وحاول مرة أخرى.', 'Not saved. Refresh and try again.'));
    setAsking(null); setReference('');
    await Promise.all([load(), refreshAccount()]);
    setBusy('');
  };

  if (failed && !desk) return (
    <div className="p-5 rounded-[20px] bg-white border border-[#E4E7EF] text-sm flex items-center justify-between gap-3">
      <span>{t('تعذر تحميل الطلبات المالية.', 'Could not load the finance requests.')}</span>
      <Button size="sm" variant="outline" onClick={() => void load()}>{t('إعادة المحاولة', 'Try again')}</Button>
    </div>
  );
  if (!desk) return <SkeletonList rows={2} />;

  const row = (id: string, title: string, detail: string, amount: string | null, actions: React.ReactNode) => (
    <li key={id} className="p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><span className="font-bold text-[#0A1230] block">{title}</span><span className="text-[#3D4466] break-words">{detail}</span></div>
        <div className="flex flex-wrap items-center gap-2">{amount && <strong className="font-mono tabular-nums text-[#0A1230]">{amount}</strong>}{actions}</div>
      </div>
      {asking?.id === id && (
        <form className="flex flex-wrap items-end gap-2 pt-2 border-t border-[#E4E7EF]" onSubmit={(e) => { e.preventDefault(); if (reference.trim().length >= 4) void act(id, () => asking.run(reference.trim())); }}>
          <label className="flex-1 min-w-[200px] font-bold space-y-1"><span>{t('الرقم المرجعي للتحويل', 'Transfer reference')}</span>
            <input dir="ltr" autoFocus value={reference} onChange={(e) => setReference(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-white border border-[#C9CEDB] text-sm font-mono" /></label>
          <Button type="submit" size="sm" variant="primary" loading={busy === id}>{t('تأكيد إرسال المبلغ', 'Confirm money sent')}</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setAsking(null)}>{t('إلغاء', 'Cancel')}</Button>
        </form>
      )}
    </li>
  );
  const button = (id: string, label: string, run: () => void, primary = false) => <Button size="sm" variant={primary ? 'primary' : 'outline'} loading={primary && busy === id} disabled={Boolean(busy)} onClick={run}>{label}</Button>;
  const ask = (id: string, run: (reference: string) => Promise<any>) => { setReference(''); setAsking({ id, run }); };
  const section = (title: string, items: React.ReactNode[]) => (
    <div className="bg-white rounded-[20px] border border-[#E4E7EF] yd-card-subtle p-5 space-y-3">
      <h3 className="text-sm font-bold text-[#0A1230] flex items-center justify-between"><span>{title}</span><span className="font-mono tabular-nums text-[#5F6582]">{items.length}</span></h3>
      {items.length ? <ul className="space-y-2.5">{items}</ul> : <p className="text-xs text-[#5F6582] flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0B8A4E]" />{t('لا يوجد شيء بانتظارك.', 'Nothing is waiting.')}</p>}
    </div>
  );

  return (
    <section data-testid="finance-desk" className="space-y-4" aria-label={t('طلبات مالية', 'Finance requests')}>
      <div className="flex justify-end"><Button size="sm" variant="secondary" onClick={() => void load()} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>{t('تحديث', 'Refresh')}</Button></div>
      {section(t('تحويلات إنستاباي للمراجعة', 'InstaPay transfers to check'), desk.paymentsToReview.map((p) => row(p.id, p.studentName || p.id, `${t('المرجع', 'Reference')}: ${p.instapayReference || '-'}`, egp(p.amountEgp), <>
        {button(p.id, t('وصل المبلغ', 'Money received'), () => void act(p.id, () => ApiService.reviewPayment(p.id, 'confirm')), true)}
        {button(p.id, t('لم يصل', 'Not received'), () => void act(p.id, () => ApiService.reviewPayment(p.id, 'reject')))}
      </>)))}
      {section(t('طلبات سحب المدربين', 'Coach payouts'), desk.payouts.map((p) => row(p.id, p.instructorName, p.status === 'approved' ? t('تمت الموافقة. أرسل المبلغ ثم أدخل المرجع.', 'Approved. Send the money, then enter the reference.') : t('بانتظار الموافقة', 'Waiting for approval'), egp(p.amountEgp), p.status === 'approved'
        ? button(p.id, t('تم إرسال المبلغ', 'Money sent'), () => ask(p.id, (ref) => ApiService.handlePayout(p.id, 'complete', ref)), true)
        : <>{button(p.id, t('موافقة', 'Approve'), () => void act(p.id, () => ApiService.handlePayout(p.id, 'approve')), true)}{button(p.id, t('رفض', 'Reject'), () => void act(p.id, () => ApiService.handlePayout(p.id, 'reject')))}</>)))}
      {section(t('مبالغ مستردة للمتدربين', 'Student refunds'), desk.refunds.map((r) => row(r.id, r.studentName, `${r.studentPhone || ''} · ${r.reason || ''}`, egp(r.amountEgp), <>
        {button(r.id, t('تم إرسال المبلغ', 'Money sent'), () => ask(r.id, (ref) => ApiService.handleRefund(r.id, 'paid', ref)), true)}
        {button(r.id, t('رفض', 'Reject'), () => void act(r.id, () => ApiService.handleRefund(r.id, 'reject')))}
      </>)))}
      {section(t('حسابات بنكية للمراجعة', 'Bank accounts to check'), desk.bankAccounts.map((b) => row(b.instructorId, b.instructorName, `${b.accountHolderName} · ${b.bankName} · ${b.iban}`, null, button(b.instructorId, t('البيانات صحيحة', 'Details are correct'), () => void act(b.instructorId, () => ApiService.verifyBankAccount(b.instructorId, b.iban)), true))))}
      {desk.centerEarnings.length > 0 && section(t('مستحقات المراكز عن الحصص المكتملة', 'Centre earnings from completed lessons'), desk.centerEarnings.map((c) => row(c.centerId, c.name, t('يُسدد خارج التطبيق', 'Settled outside the app'), egp(c.settledEgp), null)))}
    </section>
  );
};
