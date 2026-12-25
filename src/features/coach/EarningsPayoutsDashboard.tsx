import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Building2,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Star,
  RefreshCw,
  Wallet,
  Receipt,
  FileText,
  Copy,
  Check,
} from 'lucide-react';
import { ApiService } from '@core/api/apiService';
import {
  toAsciiDigits,
  validateEgyptianBankAccount,
} from '@core/validation/egyptianValidation';
import { Button, Card, EmptyState, ErrorBanner, Modal, SkeletonList } from '@shared/ui';
import { errorText } from '@core/utils/errorText';

interface EarningsPayoutsDashboardProps {
  instructorId: string;
  instructorName?: string;
  isRtl?: boolean;
  onNotification?: (msg: string) => void;
}

export const EarningsPayoutsDashboard: React.FC<EarningsPayoutsDashboardProps> = ({
  instructorId,
  instructorName,
  isRtl = true,
  onNotification,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [earnings, setEarnings] = useState<any | null>(null);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [bankAccount, setBankAccount] = useState<any | null>(null);
  const [ratingsData, setRatingsData] = useState<any | null>(null);

  // Modals & Errors (zero browser alerts)
  const [showPayoutModal, setShowPayoutModal] = useState<boolean>(false);
  const [showEditBankModal, setShowEditBankModal] = useState<boolean>(false);
  const [payoutAmount, setPayoutAmount] = useState<string>('');
  const [isSubmittingPayout, setIsSubmittingPayout] = useState<boolean>(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  // Bank Account Edit Form State
  const [editBankName, setEditBankName] = useState<string>('Commercial International Bank (CIB)');
  const [editHolderName, setEditHolderName] = useState<string>(instructorName || '');
  const [editAccountNumber, setEditAccountNumber] = useState<string>('');
  const [editIban, setEditIban] = useState<string>('');
  const [editInstapayIpa, setEditInstapayIpa] = useState<string>('');
  const [isSavingBank, setIsSavingBank] = useState<boolean>(false);
  const [bankError, setBankError] = useState<string | null>(null);

  // Filter for lessons table
  const [lessonFilter, setLessonFilter] = useState<'all' | 'completed' | 'pending'>('all');
  const [copiedIban, setCopiedIban] = useState<boolean>(false);

  const formatBankLabel = (rawName?: string) => {
    const val = (rawName || '').trim();
    if (!isRtl) return val || '-';
    const map: Record<string, string> = {
      'Commercial International Bank (CIB)': 'البنك التجاري الدولي',
      'National Bank of Egypt (NBE)': 'البنك الأهلي المصري',
      'Banque Misr': 'بنك مصر',
      'QNB AlAhli': 'بنك قطر الوطني الأهلي',
      'AlexBank': 'بنك الإسكندرية',
      'Bank of Alexandria': 'بنك الإسكندرية',
      'HSBC Bank Egypt': 'بنك إتش إس بي سي مصر',
      'InstaPay National Rail': 'شبكة المدفوعات اللحظية إنستاباي',
    };
    return map[val] || val || '-';
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [earningsRes, transfersRes, bankRes, ratingsRes] = await Promise.all([
        ApiService.getInstructorEarnings(instructorId),
        ApiService.getInstructorTransfers(instructorId),
        ApiService.getInstructorBankAccount(instructorId),
        ApiService.getInstructorRatings(instructorId),
      ]);

      if (earningsRes) setEarnings(earningsRes);
      if (transfersRes) setTransfers(transfersRes);
      if (bankRes) {
        setBankAccount(bankRes);
        setEditBankName(bankRes.bankName || 'Commercial International Bank (CIB)');
        setEditHolderName(bankRes.accountHolderName || '');
        setEditAccountNumber(bankRes.accountNumber || '');
        setEditIban(bankRes.iban || '');
        setEditInstapayIpa(bankRes.instapayIpa || '');
      }
      if (ratingsRes) setRatingsData(ratingsRes);
    } catch (err) {
      console.error('Failed to fetch instructor financial data:', errorText(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [instructorId]);

  const handleCopyIban = (ibanText: string) => {
    navigator.clipboard?.writeText(ibanText);
    setCopiedIban(true);
    setTimeout(() => setCopiedIban(false), 2000);
  };

  const handlePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutError(null);
    const amountNum = Number(toAsciiDigits(payoutAmount).trim());
    if (!Number.isFinite(amountNum) || amountNum < 50) {
      setPayoutError(
        isRtl
          ? 'الحد الأدنى لطلب السحب البنكي هو ٥٠ ج.م.'
          : 'Minimum bank payout withdrawal is 50 EGP.'
      );
      return;
    }
    if (amountNum > availableBalance) {
      setPayoutError(
        isRtl
          ? 'المبلغ المطلوب يتجاوز الرصيد المتاح للسحب.'
          : 'Requested amount exceeds available balance.'
      );
      return;
    }

    setIsSubmittingPayout(true);
    try {

      const res = await ApiService.requestInstructorPayout(instructorId, {
        amountEgp: amountNum,
        method: 'bank_ach',
      });

      if (res && res.success) {
        setShowPayoutModal(false);
        setPayoutAmount('');
        if (onNotification) {
          onNotification(
            isRtl
              ? `تم إرسال طلب سحب ${amountNum} ج.م للمراجعة.`
              : `Your request for ${amountNum} EGP was sent for review.`
          );
        }
        await fetchAllData();
      } else {
        setPayoutError(
          isRtl
            ? res?.errorAr || res?.error || 'تعذر تنفيذ طلب التحويل البنكي، حاول مرة أخرى.'
            : res?.error || 'Payout request failed.'
        );
      }
    } catch (err: any) {
      setPayoutError(
        err?.message || (isRtl ? 'خطأ في الاتصال بخدمة التحويل المصرفي.' : 'Payout network error.')
      );
    } finally {
      setIsSubmittingPayout(false);
    }
  };

  const handleSaveBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankError(null);

    const bankValidation = validateEgyptianBankAccount({
      bankName: editBankName,
      accountHolderName: editHolderName,
      accountNumber: editAccountNumber,
      iban: editIban,
      instapayIpa: editInstapayIpa,
    });

    if (!bankValidation.valid) {
      setBankError(
        isRtl
          ? bankValidation.errorAr || 'بيانات الحساب البنكي غير صالحة.'
          : bankValidation.errorEn || 'Invalid Egyptian bank account details.'
      );
      return;
    }

    setIsSavingBank(true);
    try {
      const res = await ApiService.saveInstructorBankAccountWithResult(
        instructorId,
        bankValidation.value
      );

      if (res.success) {
        setShowEditBankModal(false);
        if (onNotification) {
          onNotification(
            isRtl
              ? 'تم تحديث بيانات الحساب البنكي المصري بنجاح!'
              : 'Registered Egyptian bank account updated successfully!'
          );
        }
        await fetchAllData();
      } else {
        setBankError(
          isRtl
            ? res.errorAr || res.error || 'تعذر حفظ بيانات الحساب البنكي.'
            : res.error || 'Failed to save bank account details.'
        );
      }
    } catch (err) {
      console.error('Failed to save bank account:', errorText(err));
      setBankError(isRtl ? 'حدث خطأ أثناء تحديث الحساب البنكي.' : 'Error updating bank account.');
    } finally {
      setIsSavingBank(false);
    }
  };

  if (loading && !earnings) {
    return (
      <div className="space-y-4">
        <SkeletonList rows={3} />
      </div>
    );
  }

  const availableBalance = earnings?.availableBalanceEgp || 0;
  const completedNet = earnings?.completedNetEarnedEgp || 0;
  const platformFeeCollected = earnings?.platformCommissionCollectedEgp || 0;
  const pendingNet = earnings?.pendingNetEgp || 0;

  const filteredLessons = (earnings?.lessonBreakdown || []).filter((l: any) => {
    if (lessonFilter === 'completed') return l.status === 'completed';
    if (lessonFilter === 'pending') return l.status !== 'completed';
    return true;
  });

  return (
    <div className="space-y-4 dm-animate-in">
      {/* Top Banner & Refresh */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-[#0044FC] shrink-0" />
            <span className="break-words">{isRtl ? 'لوحة الأرباح والتحويلات البنكية (مصر)' : 'Earnings & Egyptian Bank Payouts'}</span>
          </h3>
          <p className="text-[11px] text-[#5F6582] mt-0.5 break-words">
            {isRtl
              ? 'نظام المقاصة الإلكترونية المعتمد · عمولة المنصة ١٥٪ وصافي أرباح المدرب ٨٥٪'
              : 'Drevo keeps 15% of each lesson. You receive 85%.'}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchAllData}
          className="min-h-[42px] min-w-[42px] p-2 rounded-[14px] bg-white border border-[#E4E7EF] hover:bg-[#F0F2F7] text-[#3D4466] transition-colors cursor-pointer shrink-0 flex items-center justify-center yd-press"
          title={isRtl ? 'تحديث البيانات' : 'Refresh Data'}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Main Financial KPI Cards (2-col on mobile, 2-col on container max-w-lg for clean non-cramped numbers) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Available Balance (With Instant Payout CTA) */}
        <div className="p-4 rounded-[20px] bg-[#0B8A4E] text-white space-y-1.5 relative overflow-hidden yd-card-shadow">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-white/85 break-words">
              {isRtl ? 'الرصيد المتاح للسحب' : 'Available Balance'}
            </span>
            <DollarSign className="w-4 h-4 text-white/85 shrink-0" />
          </div>
          <div className="text-[22px] leading-tight font-black font-mono tabular-nums tracking-tight break-words">
            {availableBalance.toLocaleString()} <span className="text-xs font-bold font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPayoutError(null);
              setPayoutAmount(String(availableBalance));
              setShowPayoutModal(true);
            }}
            disabled={availableBalance <= 0}
            className="w-full min-h-[42px] mt-2 py-2 px-3 rounded-[12px] bg-white text-[#0B8A4E] hover:bg-[#E6F6EE] text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed yd-press"
          >
            <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100 shrink-0" />
            <span>{isRtl ? 'طلب سحب' : 'Withdraw'}</span>
          </button>
        </div>

        {/* Completed Net Earnings */}
        <Card padding="md" className="space-y-1.5 border-[#E4E7EF] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#5F6582] break-words">
                {isRtl ? 'صافي الحصص المنفذة (٨٥٪)' : 'Completed Net (85%)'}
              </span>
              <CheckCircle2 className="w-4 h-4 text-[#0B8A4E] shrink-0" />
            </div>
            <div className="text-[22px] leading-tight font-black font-mono tabular-nums text-[#0A1230] tracking-tight mt-1 break-words">
              {completedNet.toLocaleString()} <span className="text-xs font-bold text-[#5F6582] font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
            </div>
          </div>
          <p className="text-[11px] text-[#5F6582]">
            <span className="tabular-nums font-bold text-[#0A1230]">{earnings?.completedLessonsCount || 0}</span>{' '}
            {isRtl ? 'حصة مكتملة ومعتمدة' : 'completed lessons'}
          </p>
        </Card>

        {/* Platform Commission (15%) */}
        <Card padding="md" className="space-y-1.5 border-[#E4E7EF] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#5F6582] break-words">
                {isRtl ? 'عمولة دريفو (١٥٪)' : 'Drevo Fee (15%)'}
              </span>
              <Receipt className="w-4 h-4 text-[#0044FC] shrink-0" />
            </div>
            <div className="text-[22px] leading-tight font-black font-mono tabular-nums text-[#0A1230] tracking-tight mt-1 break-words">
              {platformFeeCollected.toLocaleString()} <span className="text-xs font-bold text-[#5F6582] font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
            </div>
          </div>
          <p className="text-[11px] text-[#0044FC] font-semibold">
            {isRtl ? 'رسوم خدمة دريفو' : 'Drevo service fee'}
          </p>
        </Card>

        {/* Pending Lessons in Escrow */}
        <Card padding="md" tone="amber" className="space-y-1.5 border-[#F5DFA8] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#7A4D00] break-words">
                {isRtl ? 'مستحقات حصص قادمة' : 'For upcoming lessons'}
              </span>
              <Clock className="w-4 h-4 text-[#C27803] shrink-0" />
            </div>
            <div className="text-[22px] leading-tight font-black font-mono tabular-nums text-[#7A4D00] tracking-tight mt-1 break-words">
              {pendingNet.toLocaleString()} <span className="text-xs font-bold text-[#7A4D00]/80 font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
            </div>
          </div>
          <p className="text-[11px] text-[#7A4D00]">
            <span className="tabular-nums font-bold">{earnings?.pendingLessonsCount || 0}</span>{' '}
            {isRtl ? 'حصة مجدولة بانتظار الإنهاء' : 'upcoming lessons'}
          </p>
        </Card>
      </div>

      {/* Registered Egyptian Bank Account Card */}
      <Card padding="md" className="space-y-3 border-[#E4E7EF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-center text-[#0044FC] shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-xs text-[#0A1230] truncate">
                {isRtl ? 'الحساب البنكي المصري المسجل للصرف' : 'Registered Egyptian Bank Account'}
              </h4>
              <p className="text-[10px] text-[#5F6582]">
                {isRtl
                  ? 'يرسل فريقنا كل تحويل إلى حسابك البنكي'
                  : 'Our team sends each payout to your bank account'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {bankAccount?.isVerified && (<span className="text-[11px] font-bold text-[#0B8A4E] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isRtl ? 'حساب موثق' : 'Verified'}</span>
            </span>)}
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setBankError(null);
                setShowEditBankModal(true);
              }}
            >
              {bankAccount ? (isRtl ? 'تعديل الحساب' : 'Edit account') : isRtl ? 'إضافة حساب' : 'Add account'}
            </Button>
          </div>
        </div>

        {!bankAccount ? (
          <p className="text-xs text-[#5F6582]">{isRtl ? 'أضف حسابك البنكي لتتمكن من السحب.' : 'Add your bank account to withdraw your earnings.'}</p>
        ) : (
        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-1 min-w-0">
            <span className="text-[10px] text-[#5F6582] block font-semibold">
              {isRtl ? 'اسم البنك والمستفيد:' : 'Bank & Account Holder:'}
            </span>
            <span className="font-bold text-xs text-[#0A1230] block break-words">
              {formatBankLabel(bankAccount?.bankName)}
            </span>
            <span className="text-[11px] text-[#3D4466] block break-words">
              {bankAccount?.accountHolderName || instructorName || (isRtl ? 'المستفيد المسجل' : 'Account Holder')}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-1 min-w-0">
            <span className="text-[10px] text-[#5F6582] block font-semibold">
              {isRtl ? 'رقم الآيبان المصري:' : 'Egyptian IBAN:'}
            </span>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span dir="ltr" className="font-mono font-bold text-xs text-[#0A1230] truncate min-w-0">
                {bankAccount?.iban || ''}
              </span>
              <button
                type="button"
                onClick={() => handleCopyIban(bankAccount?.iban || '')}
                className="p-1.5 rounded text-[#5F6582] hover:text-[#0044FC] transition-colors cursor-pointer shrink-0"
                title={isRtl ? 'نسخ رقم الآيبان' : 'Copy IBAN'}
              >
                {copiedIban ? <Check className="w-3.5 h-3.5 text-[#0B8A4E]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <span dir="ltr" className="text-[10px] text-[#5F6582] font-mono tabular-nums block">
              {isRtl ? 'الحساب:' : 'Acct:'} ****{bankAccount?.accountNumber ? bankAccount.accountNumber.slice(-4) : ''}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-1 min-w-0">
            <span className="text-[10px] text-[#5F6582] block font-semibold">
              {isRtl ? 'عنوان الدفع اللحظي (إنستاباي):' : 'InstaPay IPA Handle:'}
            </span>
            <span dir="ltr" className="font-mono font-bold text-xs text-[#0044FC] block truncate">
              {bankAccount?.instapayIpa || '-'}
            </span>
            <span className="text-[10px] text-[#0B8A4E] block font-medium">
              {bankAccount?.isVerified ? (isRtl ? 'تمت مراجعة الحساب' : 'Account checked') : isRtl ? 'بانتظار مراجعة الحساب' : 'Account waiting for review'}
            </span>
          </div>
        </div>
        )}
      </Card>

      {/* Bank Transfers & Payouts History */}
      <Card padding="md" className="space-y-3 border-[#E4E7EF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Receipt className="w-4 h-4 text-[#0044FC] shrink-0" />
            <h4 className="font-bold text-xs text-[#0A1230] break-words">
              {isRtl ? 'سجل التحويلات البنكية المنفذة' : 'Bank Transfer History'}
            </h4>
          </div>
          <span className="text-[11px] font-bold text-[#5F6582] shrink-0">
            {isRtl ? 'إجمالي المحول:' : 'Total Withdrawn:'}{' '}
            <span className="font-mono tabular-nums text-[#0A1230] inline-block">
              {(earnings?.withdrawnTotalEgp || 0).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </span>
          </span>
        </div>

        {transfers.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-5 h-5" />}
            title={isRtl ? 'لا توجد تحويلات سابقة حتى الآن' : 'No payout transfers recorded yet'}
          />
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[400px] text-xs text-start">
              <thead>
                <tr className="border-b border-[#E4E7EF] text-[10px] text-[#5F6582] font-bold uppercase">
                  <th className="pb-2 pe-3 text-start">{isRtl ? 'المرجع والبنك' : 'Reference & Bank'}</th>
                  <th className="pb-2 pe-3 text-start">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="pb-2 pe-3 text-start">{isRtl ? 'المبلغ' : 'Amount'}</th>
                  <th className="pb-2 text-end">{isRtl ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EF] font-medium">
                {transfers.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F6F7FA] transition-colors">
                    <td className="py-2.5 pe-3">
                      <div dir="ltr" className="font-mono font-bold text-[#0A1230] inline-block">
                        {tx.referenceNumber}
                      </div>
                      <div className="text-[10px] text-[#5F6582]">{formatBankLabel(tx.bankName)}</div>
                    </td>
                    <td dir="ltr" className="py-2.5 pe-3 text-[#3D4466] text-[11px] font-mono tabular-nums whitespace-nowrap">
                      {tx.createdAt ? tx.createdAt.slice(0, 16) : ''}
                    </td>
                    <td className="py-2.5 pe-3 font-mono tabular-nums font-extrabold text-[#0B8A4E] whitespace-nowrap">
                      +{tx.amountEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                    </td>
                    <td className="py-2.5 text-end whitespace-nowrap">
                      <span className="text-[11px] font-bold text-[#0B8A4E]">
                        ✓ {isRtl ? 'تم التحويل' : 'Completed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Lesson Financial Breakdown (Pending vs Completed) */}
      <Card padding="md" className="space-y-3 border-[#E4E7EF]">
        <div className="flex flex-col gap-2.5">
          <div>
            <h4 className="font-bold text-xs text-[#0A1230] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#0044FC] shrink-0" />
              <span className="break-words">{isRtl ? 'تفاصيل الحصص واحتساب العمولة' : 'Lesson Breakdown & Commission'}</span>
            </h4>
            <p className="text-[10px] text-[#5F6582] mt-0.5 break-words">
              {isRtl ? 'لكل حصة: السعر ورسوم دريفو وصافي مستحقاتك.' : 'For each lesson: the price, the Drevo fee and what you receive.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E9ECF3] rounded-[14px] text-[11px] w-full overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setLessonFilter('all')}
              className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-[10px] font-bold text-center leading-snug break-words transition-all cursor-pointer ${
                lessonFilter === 'all' ? 'bg-white text-[#0044FC] shadow-xs' : 'text-[#5F6582]'
              }`}
            >
              <span>{isRtl ? 'الكل' : 'All'}</span>
            </button>
            <button
              type="button"
              onClick={() => setLessonFilter('completed')}
              className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-[10px] font-bold text-center leading-snug break-words transition-all cursor-pointer ${
                lessonFilter === 'completed' ? 'bg-white text-[#0B8A4E] shadow-xs' : 'text-[#5F6582]'
              }`}
            >
              <span>{isRtl ? 'المكتملة' : 'Completed'}</span>
            </button>
            <button
              type="button"
              onClick={() => setLessonFilter('pending')}
              className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-[10px] font-bold text-center leading-snug break-words transition-all cursor-pointer ${
                lessonFilter === 'pending' ? 'bg-white text-[#C27803] shadow-xs' : 'text-[#5F6582]'
              }`}
            >
              <span>{isRtl ? 'قيد التنفيذ' : 'Pending'}</span>
            </button>
          </div>
        </div>

        {filteredLessons.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-5 h-5" />}
            title={isRtl ? 'لا توجد حصص في هذا التصنيف' : 'No lessons found'}
          />
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[440px] text-xs text-start">
              <thead>
                <tr className="border-b border-[#E4E7EF] text-[10px] text-[#5F6582] font-bold uppercase">
                  <th className="pb-2 pe-3 text-start">{isRtl ? 'المتدرب والموعد' : 'Student & Slot'}</th>
                  <th className="pb-2 pe-3 text-start">{isRtl ? 'إجمالي' : 'Gross'}</th>
                  <th className="pb-2 pe-3 text-start">{isRtl ? 'العمولة' : 'Fee'}</th>
                  <th className="pb-2 pe-3 text-start">{isRtl ? 'صافي' : 'Net'}</th>
                  <th className="pb-2 text-end">{isRtl ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EF] font-medium">
                {filteredLessons.map((l: any) => {
                  const isDone = l.status === 'completed';
                  return (
                    <tr key={l.sessionId} className="hover:bg-[#F6F7FA] transition-colors">
                      <td className="py-2.5 pe-3">
                        <div className="font-bold text-[#0A1230]">{l.studentName}</div>
                        <div dir="ltr" className="text-[10px] text-[#5F6582] font-mono inline-block">
                          {l.date} ({l.timeSlot})
                        </div>
                      </td>
                      <td className="py-2.5 pe-3 font-mono tabular-nums text-[#3D4466] whitespace-nowrap">
                        {l.grossLessonPriceEgp} {isRtl ? 'ج.م' : 'EGP'}
                      </td>
                      <td className="py-2.5 pe-3 font-mono tabular-nums text-[#B42318] whitespace-nowrap">
                        -{l.platformCommissionEgp} {isRtl ? 'ج.م' : 'EGP'}
                      </td>
                      <td className="py-2.5 pe-3 font-mono tabular-nums font-bold text-[#0B8A4E] whitespace-nowrap">
                        +{l.instructorNetEgp} {isRtl ? 'ج.م' : 'EGP'}
                      </td>
                      <td className="py-2.5 text-end whitespace-nowrap">
                        <span
                          className={`text-[11px] font-bold ${
                            isDone ? 'text-[#0B8A4E]' : 'text-[#C27803]'
                          }`}
                        >
                          {isDone
                            ? isRtl ? 'مكتملة وصرفت' : 'Settled'
                            : isRtl ? 'لحصص قادمة' : 'Kept for lessons'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Student Reviews & Ratings Section */}
      <Card padding="md" className="space-y-3 border-[#E4E7EF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Star className="w-4 h-4 text-[#FFB547] fill-[#FFB547] shrink-0" />
            <h4 className="font-bold text-xs text-[#0A1230] break-words">
              {isRtl ? 'تقييمات وآراء المتدربين الحقيقية' : 'Student Ratings & Reviews'}
            </h4>
          </div>
          <div className="flex items-center gap-1 text-xs shrink-0">
            <span className="font-extrabold font-mono tabular-nums text-[#0A1230] text-sm">
              {ratingsData?.averageRating || '-'}
            </span>
            <span className="text-[#FFB547]">★</span>
            <span className="text-[#5F6582] text-[10px] tabular-nums">
              ({ratingsData?.reviewsCount || (ratingsData?.reviews?.length ?? 0)}{' '}
              {isRtl ? 'تقييم موثق' : 'reviews'})
            </span>
          </div>
        </div>

        {(!ratingsData || !ratingsData.reviews || ratingsData.reviews.length === 0) ? (
          <EmptyState
            icon={<Star className="w-5 h-5" />}
            title={isRtl ? 'لا توجد تقييمات مسجلة بعد' : 'No student ratings yet'}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ratingsData.reviews.map((rev: any) => (
              <div key={rev.id} className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#0A1230]">{rev.studentName}</span>
                  <div className="flex items-center gap-0.5 text-[#FFB547]">
                    {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-[#FFB547]" />
                    ))}
                  </div>
                </div>

                {rev.tags && rev.tags.length > 0 && (
                  <p className="text-[10px] font-semibold text-[#0044FC]">
                    {rev.tags.join(' · ')}
                  </p>
                )}

                {rev.comment && (
                  <p className="text-[11px] text-[#3D4466] leading-relaxed italic">
                    "{rev.comment}"
                  </p>
                )}

                <div dir="ltr" className="text-[9px] font-mono text-[#5F6582] text-end">
                  {rev.createdAt ? rev.createdAt.slice(0, 10) : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* MODAL: Instant Payout Request */}
      <Modal
        isOpen={showPayoutModal}
        onClose={() => setShowPayoutModal(false)}
        title={isRtl ? 'طلب سحب' : 'Request a payout'}
        icon={<DollarSign className="w-5 h-5" />}
        maxWidth="md"
      >
        <form onSubmit={handlePayoutSubmit} className="space-y-4 text-xs">
          {payoutError && <ErrorBanner message={payoutError} />}

          <div className="p-3 rounded-2xl bg-[#E6F6EE] border border-[#A6E2C4] flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#0B8A4E] block font-bold">
                {isRtl ? 'الرصيد المتاح حالياً للسحب:' : 'Available to withdraw:'}
              </span>
              <span className="text-base font-black font-mono tabular-nums text-[#0A1230]">
                {availableBalance.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPayoutAmount(String(availableBalance))}
              className="px-2.5 py-1 rounded-xl bg-white border border-[#A6E2C4] text-[#0B8A4E] font-bold text-[10px] hover:bg-[#E6F6EE] cursor-pointer"
            >
              {isRtl ? 'سحب كامل المبلغ' : 'Max Amount'}
            </button>
          </div>

          <div>
            <label className="block text-[#0A1230] font-bold mb-1">
              {isRtl ? 'المبلغ المطلوب سحبه (بالجنيه المصري):' : 'Withdrawal Amount (EGP):'}
            </label>
            <div className="relative">
              <input
                type="number"
                dir="ltr"
                min="100"
                max={availableBalance}
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                required
                placeholder={isRtl ? 'مثال: ٥٠٠' : 'e.g. 500'}
                className="w-full min-h-[52px] px-3.5 py-2.5 pe-12 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-sm font-mono tabular-nums font-bold text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
              />
              <span className="absolute end-3.5 top-4 text-xs font-bold text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
            </div>
          </div>


          <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-1 text-[11px]">
            <div className="flex items-center justify-between gap-2 text-[#3D4466]">
              <span>{isRtl ? 'الحساب المستلم:' : 'Destination:'}</span>
              <span className="font-bold font-mono text-[#0A1230] truncate">
                {bankAccount ? `${formatBankLabel(bankAccount.bankName)} ****${bankAccount.iban.slice(-4)}` : '-'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#3D4466]">
              <span>{isRtl ? 'رسوم دريفو على السحب:' : 'Drevo payout fee:'}</span>
              <span className="font-bold text-[#0B8A4E]">{isRtl ? 'مجاناً (٠ ج.م)' : 'Free (0 EGP)'}</span>
            </div>
          </div>

          <Button
            type="submit"
            variant="emerald"
            fullWidth
            loading={isSubmittingPayout}
            disabled={isSubmittingPayout || !payoutAmount || Number(payoutAmount) <= 0 || Number(payoutAmount) > availableBalance}
            leftIcon={<ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />}
          >
            {isSubmittingPayout
              ? isRtl ? 'جارٍ إرسال الطلب...' : 'Sending your request...'
              : isRtl ? `طلب سحب ${payoutAmount || 0} ج.م` : `Request ${payoutAmount || 0} EGP`}
          </Button>
        </form>
      </Modal>

      {/* MODAL: Edit Egyptian Bank Account */}
      <Modal
        isOpen={showEditBankModal}
        onClose={() => setShowEditBankModal(false)}
        title={isRtl ? 'تعديل الحساب البنكي المصري' : 'Register / Edit Egyptian Bank'}
        icon={<Building2 className="w-5 h-5 text-[#0044FC]" />}
        maxWidth="md"
      >
        <form onSubmit={handleSaveBankAccount} className="space-y-3 text-xs">
          {bankError && <ErrorBanner message={bankError} />}

          <div>
            <label className="block text-[#0A1230] font-semibold mb-1">
              {isRtl ? 'اسم البنك المصري:' : 'Bank Name:'}
            </label>
            <select
              value={editBankName}
              onChange={(e) => setEditBankName(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
            >
              <option value="Commercial International Bank (CIB)">{isRtl ? 'البنك التجاري الدولي' : 'Commercial International Bank (CIB)'}</option>
              <option value="National Bank of Egypt (NBE)">{isRtl ? 'البنك الأهلي المصري' : 'National Bank of Egypt (NBE)'}</option>
              <option value="Banque Misr">{isRtl ? 'بنك مصر' : 'Banque Misr'}</option>
              <option value="QNB AlAhli">{isRtl ? 'بنك قطر الوطني الأهلي' : 'QNB AlAhli'}</option>
              <option value="AlexBank">{isRtl ? 'بنك الإسكندرية' : 'Bank of Alexandria'}</option>
              <option value="HSBC Bank Egypt">{isRtl ? 'بنك إتش إس بي سي مصر' : 'HSBC Bank Egypt'}</option>
            </select>
          </div>

          <div>
            <label className="block text-[#0A1230] font-semibold mb-1">
              {isRtl ? 'اسم صاحب الحساب (كما هو مدون بالبنك):' : 'Account Holder Full Name:'}
            </label>
            <input
              type="text"
              required
              value={editHolderName}
              onChange={(e) => setEditHolderName(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
            />
          </div>

          <div>
            <label className="block text-[#0A1230] font-semibold mb-1">
              {isRtl ? 'رقم الحساب البنكي:' : 'Bank Account Number:'}
            </label>
            <input
              type="text"
              dir="ltr"
              required
              value={editAccountNumber}
              onChange={(e) => setEditAccountNumber(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
            />
          </div>

          <div>
            <label className="block text-[#0A1230] font-semibold mb-1">
              {isRtl ? 'رقم الآيبان المصري (٢٩ خانة):' : 'Egyptian IBAN (Starts with EG):'}
            </label>
              <input
                type="text"
                dir="ltr"
                required
                value={editIban}
                onChange={(e) => setEditIban(e.target.value)}
                placeholder="EG380010001800000004912389100"
                className="w-full min-h-[48px] px-3.5 py-2 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
              />
          </div>

          <div>
            <label className="block text-[#0A1230] font-semibold mb-1">
              {isRtl ? 'عنوان الدفع اللحظي (إنستاباي):' : 'InstaPay IPA Address:'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={editInstapayIpa}
              onChange={(e) => setEditInstapayIpa(e.target.value)}
              placeholder={isRtl ? 'معرّف الدفع اللحظي' : 'name@instapay'}
              className="w-full min-h-[48px] px-3.5 py-2 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
            />
          </div>

          <Button type="submit" variant="primary" fullWidth loading={isSavingBank}>
            {isSavingBank
              ? isRtl ? 'جاري الحفظ والتوثيق...' : 'Saving...'
              : isRtl ? 'حفظ وتوثيق الحساب البنكي' : 'Save & Verify Account'}
          </Button>
        </form>
      </Modal>
    </div>
  );
};
