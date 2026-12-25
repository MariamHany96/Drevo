import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  FileText,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react-native';
import { ApiService } from '../../core/api/apiService';
import {
  toAsciiDigits,
  validateEgyptianBankAccount,
} from '../../core/validation/egyptianValidation';
import { DrevoButton, DrevoModal, TextInputField } from '../../components';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { errorText } from '../../core/utils/errorText';

interface EarningsPayoutsDashboardProps {
  instructorId: string;
  instructorName?: string;
  isRtl?: boolean;
  onNotification?: (msg: string) => void;
}

const BANK_OPTIONS = [
  { value: 'Commercial International Bank (CIB)', ar: 'البنك التجاري الدولي' },
  { value: 'National Bank of Egypt (NBE)', ar: 'البنك الأهلي المصري' },
  { value: 'Banque Misr', ar: 'بنك مصر' },
  { value: 'QNB AlAhli', ar: 'بنك قطر الوطني الأهلي' },
  { value: 'AlexBank', ar: 'بنك الإسكندرية' },
  { value: 'HSBC Bank Egypt', ar: 'بنك إتش إس بي سي مصر' },
];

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

  const [showPayoutModal, setShowPayoutModal] = useState<boolean>(false);
  const [showEditBankModal, setShowEditBankModal] = useState<boolean>(false);
  const [payoutAmount, setPayoutAmount] = useState<string>('');
  const [isSubmittingPayout, setIsSubmittingPayout] = useState<boolean>(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const [editBankName, setEditBankName] = useState<string>('Commercial International Bank (CIB)');
  const [editHolderName, setEditHolderName] = useState<string>(instructorName || '');
  const [editAccountNumber, setEditAccountNumber] = useState<string>('');
  const [editIban, setEditIban] = useState<string>('');
  const [editInstapayIpa, setEditInstapayIpa] = useState<string>('');
  const [isSavingBank, setIsSavingBank] = useState<boolean>(false);
  const [bankError, setBankError] = useState<string | null>(null);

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
      AlexBank: 'بنك الإسكندرية',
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
    void fetchAllData();
  }, [instructorId]);

  const handleShareIban = async (ibanText: string) => {
    setCopiedIban(true);
    try {
      await Share.share({ message: ibanText });
    } catch {
      // User dismissed share sheet
    }
    setTimeout(() => setCopiedIban(false), 2000);
  };

  const availableBalance: number = earnings?.availableBalanceEgp || 0;
  const completedNet: number = earnings?.completedNetEarnedEgp || 0;
  const platformFeeCollected: number = earnings?.platformCommissionCollectedEgp || 0;
  const pendingNet: number = earnings?.pendingNetEgp || 0;

  const filteredLessons = (earnings?.lessonBreakdown || []).filter((l: any) => {
    if (lessonFilter === 'completed') return l.status === 'completed';
    if (lessonFilter === 'pending') return l.status !== 'completed';
    return true;
  });

  const handlePayoutSubmit = async () => {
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
        onNotification?.(
          isRtl
            ? `تم إرسال طلب سحب ${amountNum} ج.م للمراجعة.`
            : `Your request for ${amountNum} EGP was sent for review.`
        );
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

  const handleSaveBankAccount = async () => {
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
        onNotification?.(
          isRtl
            ? 'تم تحديث بيانات الحساب البنكي المصري بنجاح!'
            : 'Registered Egyptian bank account updated successfully!'
        );
        await fetchAllData();
      } else {
        setBankError(
          isRtl
            ? res.errorAr || res.error || 'تعذر حفظ بيانات الحساب البنكي.'
            : res.error || 'Failed to save bank account details.'
        );
      }
    } catch {
      setBankError(isRtl ? 'حدث خطأ أثناء تحديث الحساب البنكي.' : 'Error updating bank account.');
    } finally {
      setIsSavingBank(false);
    }
  };

  if (loading && !earnings) {
    return (
      <View style={styles.loadingCard}>
        <ActivityIndicator color={DREVO_COLORS.cobalt} />
        <Text style={styles.loadingText}>
          {isRtl ? 'جاري تحميل كشف الأرباح والحساب البنكي...' : 'Loading earnings & bank ledger...'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Header Row */}
      <View style={[styles.topBanner, rtlRow(isRtl)]}>
        <View style={styles.topTextWrap}>
          <View style={[styles.topTitleRow, rtlRow(isRtl)]}>
            <Wallet size={16} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.topTitle, rtlText(isRtl)]}>
              {isRtl ? 'لوحة الأرباح والتحويلات البنكية (مصر)' : 'Earnings & Egyptian Bank Payouts'}
            </Text>
          </View>
          <Text style={[styles.topSub, rtlText(isRtl)]}>
            {isRtl
              ? 'نظام المقاصة الإلكترونية المعتمد · عمولة المنصة ١٥٪ وصافي أرباح المدرب ٨٥٪'
              : 'Drevo keeps 15% of each lesson. You receive 85%.'}
          </Text>
        </View>
        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.8}
          onPress={() => void fetchAllData()}
          style={styles.refreshBtn}
        >
          <RefreshCw size={16} color={DREVO_COLORS.inkSecondary} />
        </TouchableOpacity>
      </View>

      {/* 4 Financial KPI Cards */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, styles.kpiEmerald]}>
            <View style={[styles.kpiHeader, rtlRow(isRtl)]}>
              <Text style={[styles.kpiLabelLight, rtlText(isRtl)]}>
                {isRtl ? 'الرصيد المتاح للسحب' : 'Available Balance'}
              </Text>
              <DollarSign size={15} color="rgba(255,255,255,0.85)" />
            </View>
            <Text style={[styles.kpiValLight, rtlText(isRtl)]}>
              {availableBalance.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </Text>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              disabled={availableBalance <= 0}
              onPress={() => {
                setPayoutError(null);
                setPayoutAmount(String(availableBalance));
                setShowPayoutModal(true);
              }}
              style={[
                styles.withdrawCta,
                rtlRow(isRtl),
                availableBalance <= 0 && { opacity: 0.5 },
              ]}
            >
              <View style={rtlFlip(isRtl)}>
                <ArrowUpRight size={14} color={DREVO_COLORS.emeraldBright} />
              </View>
              <Text style={styles.withdrawCtaText}>
                {isRtl ? 'طلب سحب' : 'Withdraw'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.kpiCard, styles.kpiWhite]}>
            <View style={[styles.kpiHeader, rtlRow(isRtl)]}>
              <Text style={[styles.kpiLabelDark, rtlText(isRtl)]}>
                {isRtl ? 'صافي الحصص المنفذة (٨٥٪)' : 'Completed Net (85%)'}
              </Text>
              <CheckCircle2 size={15} color={DREVO_COLORS.emeraldBright} />
            </View>
            <Text style={[styles.kpiValDark, rtlText(isRtl)]}>
              {completedNet.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </Text>
            <Text style={[styles.kpiFoot, rtlText(isRtl)]}>
              {earnings?.completedLessonsCount || 0} {isRtl ? 'حصة مكتملة ومعتمدة' : 'completed lessons'}
            </Text>
          </View>
        </View>

        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, styles.kpiWhite]}>
            <View style={[styles.kpiHeader, rtlRow(isRtl)]}>
              <Text style={[styles.kpiLabelDark, rtlText(isRtl)]}>
                {isRtl ? 'عمولة دريفو (١٥٪)' : 'Drevo Fee (15%)'}
              </Text>
              <Receipt size={15} color={DREVO_COLORS.cobalt} />
            </View>
            <Text style={[styles.kpiValDark, rtlText(isRtl)]}>
              {platformFeeCollected.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </Text>
            <Text style={[styles.kpiFootCobalt, rtlText(isRtl)]}>
              {isRtl ? 'رسوم خدمة دريفو' : 'Drevo service fee'}
            </Text>
          </View>

          <View style={[styles.kpiCard, styles.kpiAmber]}>
            <View style={[styles.kpiHeader, rtlRow(isRtl)]}>
              <Text style={[styles.kpiLabelAmber, rtlText(isRtl)]}>
                {isRtl ? 'مستحقات حصص قادمة' : 'For upcoming lessons'}
              </Text>
              <Clock size={15} color={DREVO_COLORS.amberIcon} />
            </View>
            <Text style={[styles.kpiValAmber, rtlText(isRtl)]}>
              {pendingNet.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </Text>
            <Text style={[styles.kpiFootAmber, rtlText(isRtl)]}>
              {earnings?.pendingLessonsCount || 0} {isRtl ? 'حصة مجدولة بانتظار الإنهاء' : 'upcoming lessons'}
            </Text>
          </View>
        </View>
      </View>

      {/* Registered Egyptian Bank Account Card */}
      <View style={styles.sectionCard}>
        <View style={[styles.bankHeader, rtlRow(isRtl)]}>
          <View style={[styles.bankHeaderLeft, rtlRow(isRtl)]}>
            <View style={styles.bankIconBox}>
              <Building2 size={16} color={DREVO_COLORS.cobalt} />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                {isRtl ? 'الحساب البنكي المصري المسجل للصرف' : 'Registered Egyptian Bank Account'}
              </Text>
              <Text style={[styles.cardSub, rtlText(isRtl)]}>
                {isRtl
                  ? 'يرسل فريقنا كل تحويل إلى حسابك البنكي'
                  : 'Our team sends each payout to your bank account'}
              </Text>
            </View>
          </View>

          <View style={[styles.bankActions, rtlRow(isRtl)]}>
            {bankAccount?.isVerified ? (<View style={[styles.verifiedChip, rtlRow(isRtl)]}>
              <ShieldCheck size={13} color={DREVO_COLORS.emeraldBright} />
              <Text style={styles.verifiedText}>{isRtl ? 'حساب موثق' : 'Verified'}</Text>
            </View>) : null}
            <DrevoButton
              size="xs"
              variant="outline"
              onPress={() => {
                setBankError(null);
                setShowEditBankModal(true);
              }}
            >
              {bankAccount ? (isRtl ? 'تعديل الحساب' : 'Edit account') : isRtl ? 'إضافة حساب' : 'Add account'}
            </DrevoButton>
          </View>
        </View>

        {!bankAccount ? (
          <Text style={[styles.cardSub, rtlText(isRtl)]}>{isRtl ? 'أضف حسابك البنكي لتتمكن من السحب.' : 'Add your bank account to withdraw your earnings.'}</Text>
        ) : (
        <>
        <View style={styles.bankFieldBox}>
          <Text style={[styles.bankFieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'اسم البنك والمستفيد:' : 'Bank & Account Holder:'}
          </Text>
          <Text style={[styles.bankFieldVal, rtlText(isRtl)]}>
            {formatBankLabel(bankAccount?.bankName)}
          </Text>
          <Text style={[styles.bankFieldSub, rtlText(isRtl)]}>
            {bankAccount?.accountHolderName || instructorName || (isRtl ? 'المستفيد المسجل' : 'Account Holder')}
          </Text>
        </View>

        <View style={styles.bankFieldBox}>
          <Text style={[styles.bankFieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'رقم الآيبان المصري:' : 'Egyptian IBAN:'}
          </Text>
          <View style={[styles.ibanRow, rtlRow(isRtl)]}>
            <Text style={styles.ibanText} numberOfLines={1}>
              {bankAccount?.iban || ''}
            </Text>
            <TouchableOpacity accessibilityRole="button"
              onPress={() =>
                void handleShareIban(bankAccount?.iban || '')
              }
              style={styles.copyBtn}
            >
              {copiedIban ? (
                <Check size={14} color={DREVO_COLORS.emeraldBright} />
              ) : (
                <Copy size={14} color={DREVO_COLORS.inkMuted} />
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.acctSub}>
            {isRtl ? 'الحساب:' : 'Acct:'} ****
            {bankAccount?.accountNumber ? bankAccount.accountNumber.slice(-4) : ''}
          </Text>
        </View>

        <View style={styles.bankFieldBox}>
          <Text style={[styles.bankFieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'عنوان الدفع اللحظي (إنستاباي):' : 'InstaPay IPA Handle:'}
          </Text>
          <Text style={styles.ipaText}>
            {bankAccount?.instapayIpa || '-'}
          </Text>
          <Text style={[styles.ipaReady, rtlText(isRtl)]}>
            {bankAccount?.isVerified ? (isRtl ? 'تمت مراجعة الحساب' : 'Account checked') : isRtl ? 'بانتظار مراجعة الحساب' : 'Account waiting for review'}
          </Text>
        </View>
        </>
        )}
      </View>

      {/* Bank Transfers & Payouts History */}
      <View style={styles.sectionCard}>
        <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
          <View style={[styles.sectionHeaderLeft, rtlRow(isRtl)]}>
            <Receipt size={15} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.cardTitle, rtlText(isRtl)]}>
              {isRtl ? 'سجل التحويلات البنكية المنفذة' : 'Bank Transfer History'}
            </Text>
          </View>
          <Text style={styles.withdrawnTotal}>
            {(earnings?.withdrawnTotalEgp || 0).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
          </Text>
        </View>

        {transfers.length === 0 ? (
          <View style={styles.emptyBox}>
            <Receipt size={22} color={DREVO_COLORS.inkMuted} />
            <Text style={styles.emptyText}>
              {isRtl ? 'لا توجد تحويلات سابقة حتى الآن' : 'No payout transfers recorded yet'}
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {transfers.map((tx) => (
              <View key={tx.id} style={[styles.rowCard, rtlRow(isRtl)]}>
                <View style={styles.flex1}>
                  <Text style={styles.rowMonoTitle}>{tx.referenceNumber}</Text>
                  <Text style={[styles.rowSub, rtlText(isRtl)]}>{formatBankLabel(tx.bankName)}</Text>
                  <Text style={styles.rowDate}>
                    {tx.createdAt ? tx.createdAt.slice(0, 16) : ''}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.rowAmountPlus}>
                    +{Number(tx.amountEgp || 0).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </Text>
                  <Text style={styles.rowStatusOk}>✓ {isRtl ? 'تم التحويل' : 'Completed'}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Lesson Financial Breakdown */}
      <View style={styles.sectionCard}>
        <View style={[styles.sectionHeaderLeft, rtlRow(isRtl)]}>
          <FileText size={15} color={DREVO_COLORS.cobalt} />
          <Text style={[styles.cardTitle, rtlText(isRtl)]}>
            {isRtl ? 'تفاصيل الحصص واحتساب العمولة' : 'Lesson Breakdown & Commission'}
          </Text>
        </View>
        <Text style={[styles.cardSub, rtlText(isRtl)]}>
          {isRtl ? 'لكل حصة: السعر ورسوم دريفو وصافي مستحقاتك.' : 'For each lesson: the price, the Drevo fee and what you receive.'}
        </Text>

        <View style={[styles.segWrap, rtlRow(isRtl)]}>
          {(
            [
              { id: 'all', en: 'All', ar: 'الكل' },
              { id: 'completed', en: 'Completed', ar: 'المكتملة' },
              { id: 'pending', en: 'Pending', ar: 'قيد التنفيذ' },
            ] as const
          ).map((tab) => {
            const active = lessonFilter === tab.id;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={tab.id}
                onPress={() => setLessonFilter(tab.id)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {isRtl ? tab.ar : tab.en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {filteredLessons.length === 0 ? (
          <View style={styles.emptyBox}>
            <FileText size={22} color={DREVO_COLORS.inkMuted} />
            <Text style={styles.emptyText}>
              {isRtl ? 'لا توجد حصص في هذا التصنيف' : 'No lessons found'}
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {filteredLessons.map((l: any) => {
              const isDone = l.status === 'completed';
              return (
                <View key={l.sessionId} style={[styles.rowCard, rtlRow(isRtl)]}>
                  <View style={styles.flex1}>
                    <Text style={[styles.rowTitle, rtlText(isRtl)]}>{l.studentName}</Text>
                    <Text style={styles.rowDate}>
                      {l.date} ({l.timeSlot})
                    </Text>
                    <Text style={[styles.rowFeeLine, rtlText(isRtl)]}>
                      {isRtl ? 'إجمالي:' : 'Gross:'} {l.grossLessonPriceEgp} · {isRtl ? 'عمولة:' : 'Fee:'} -
                      {l.platformCommissionEgp}
                    </Text>
                  </View>
                  <View style={styles.rowRight}>
                    <Text style={styles.rowAmountPlus}>
                      +{l.instructorNetEgp} {isRtl ? 'ج.م' : 'EGP'}
                    </Text>
                    <Text
                      style={[
                        styles.rowStatusOk,
                        !isDone && { color: DREVO_COLORS.amberIcon },
                      ]}
                    >
                      {isDone
                        ? isRtl
                          ? 'مكتملة وصرفت'
                          : 'Settled'
                        : isRtl
                        ? 'لحصص قادمة'
                        : 'Kept for lessons'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Student Ratings Section */}
      <View style={styles.sectionCard}>
        <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
          <View style={[styles.sectionHeaderLeft, rtlRow(isRtl)]}>
            <Star size={15} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
            <Text style={[styles.cardTitle, rtlText(isRtl)]}>
              {isRtl ? 'تقييمات وآراء المتدربين الحقيقية' : 'Student Ratings & Reviews'}
            </Text>
          </View>
          <Text style={styles.ratingScore}>
            ★ {ratingsData?.averageRating || '-'} ({ratingsData?.reviewsCount || ratingsData?.reviews?.length || 0})
          </Text>
        </View>

        {!ratingsData || !ratingsData.reviews || ratingsData.reviews.length === 0 ? (
          <View style={styles.emptyBox}>
            <Star size={22} color={DREVO_COLORS.inkMuted} />
            <Text style={styles.emptyText}>
              {isRtl ? 'لا توجد تقييمات مسجلة بعد' : 'No student ratings yet'}
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {ratingsData.reviews.map((rev: any) => (
              <View key={rev.id} style={styles.reviewBox}>
                <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
                  <Text style={styles.rowTitle}>{rev.studentName}</Text>
                  <Text style={styles.ratingStars}>
                    {'★'.repeat(Math.max(1, Math.min(5, rev.rating || 5)))}
                  </Text>
                </View>
                {rev.tags && rev.tags.length > 0 ? (
                  <Text style={[styles.reviewTags, rtlText(isRtl)]}>{rev.tags.join(' · ')}</Text>
                ) : null}
                {rev.comment ? (
                  <Text style={[styles.reviewComment, rtlText(isRtl)]}>"{rev.comment}"</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </View>

      {/* MODAL: Instant Payout */}
      <DrevoModal
        visible={showPayoutModal}
        onClose={() => setShowPayoutModal(false)}
        isRtl={isRtl}
        title={isRtl ? 'طلب سحب' : 'Request a payout'}
        subtitle={isRtl ? 'يراجعه فريقنا قبل التحويل' : 'Our team checks it before sending'}
      >
        {payoutError ? (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, rtlText(isRtl)]}>{payoutError}</Text>
          </View>
        ) : null}

        <View style={[styles.availBanner, rtlRow(isRtl)]}>
          <View>
            <Text style={[styles.availLabel, rtlText(isRtl)]}>
              {isRtl ? 'الرصيد المتاح حالياً للسحب:' : 'Available to withdraw:'}
            </Text>
            <Text style={styles.availVal}>
              {availableBalance.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </Text>
          </View>
          <DrevoButton
            size="xs"
            variant="outline"
            onPress={() => setPayoutAmount(String(availableBalance))}
          >
            {isRtl ? 'سحب كامل المبلغ' : 'Max Amount'}
          </DrevoButton>
        </View>

        <TextInputField
          label={isRtl ? 'المبلغ المطلوب سحبه (بالجنيه المصري):' : 'Withdrawal Amount (EGP):'}
          value={payoutAmount}
          onChangeText={setPayoutAmount}
          keyboardType="numeric"
          ltrValue
          isRtl={isRtl}
          placeholder="500"
        />

        <View style={styles.summaryBox}>
          <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
            <Text style={styles.cardSub}>{isRtl ? 'الحساب المستلم:' : 'Destination:'}</Text>
            <Text style={styles.summaryVal} numberOfLines={1}>
              {bankAccount ? `${formatBankLabel(bankAccount.bankName)} ****${bankAccount.iban.slice(-4)}` : '-'}
            </Text>
          </View>
          <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
            <Text style={styles.cardSub}>{isRtl ? 'رسوم دريفو على السحب:' : 'Drevo payout fee:'}</Text>
            <Text style={styles.rowStatusOk}>{isRtl ? 'مجاناً (٠ ج.م)' : 'Free (0 EGP)'}</Text>
          </View>
        </View>

        <DrevoButton
          variant="emerald"
          fullWidth
          loading={isSubmittingPayout}
          disabled={
            isSubmittingPayout ||
            !payoutAmount ||
            Number(payoutAmount) <= 0 ||
            Number(payoutAmount) > availableBalance
          }
          onPress={() => void handlePayoutSubmit()}
          isRtl={isRtl}
          leftIcon={<ArrowUpRight size={16} color="#FFFFFF" />}
        >
          {isSubmittingPayout
            ? isRtl
              ? 'جاري تنفيذ التحويل المصرفي...'
              : 'Processing transfer...'
            : isRtl
            ? `طلب سحب ${payoutAmount || 0} ج.م`
            : `Request ${payoutAmount || 0} EGP`}
        </DrevoButton>
      </DrevoModal>

      {/* MODAL: Edit Egyptian Bank Account */}
      <DrevoModal
        visible={showEditBankModal}
        onClose={() => setShowEditBankModal(false)}
        isRtl={isRtl}
        title={isRtl ? 'تعديل الحساب البنكي المصري' : 'Register / Edit Egyptian Bank'}
      >
        {bankError ? (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, rtlText(isRtl)]}>{bankError}</Text>
          </View>
        ) : null}

        <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
          {isRtl ? 'اسم البنك المصري:' : 'Bank Name:'}
        </Text>
        <View style={styles.bankChipWrap}>
          {BANK_OPTIONS.map((b) => {
            const active = editBankName === b.value;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={b.value}
                onPress={() => setEditBankName(b.value)}
                style={[styles.bankChip, active && styles.bankChipActive]}
              >
                <Text style={[styles.bankChipText, active && styles.bankChipTextActive]}>
                  {isRtl ? b.ar : b.value}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInputField
          label={isRtl ? 'اسم صاحب الحساب (كما هو مدون بالبنك):' : 'Account Holder Full Name:'}
          value={editHolderName}
          onChangeText={setEditHolderName}
          isRtl={isRtl}
        />
        <TextInputField
          label={isRtl ? 'رقم الحساب البنكي:' : 'Bank Account Number:'}
          value={editAccountNumber}
          onChangeText={setEditAccountNumber}
          ltrValue
          keyboardType="numeric"
          isRtl={isRtl}
        />
        <TextInputField
          label={isRtl ? 'رقم الآيبان المصري (٢٩ خانة):' : 'Egyptian IBAN (Starts with EG):'}
          value={editIban}
          onChangeText={setEditIban}
          ltrValue
          isRtl={isRtl}
          placeholder="EG380010001800000004912389100"
        />
        <TextInputField
          label={isRtl ? 'عنوان الدفع اللحظي (إنستاباي):' : 'InstaPay IPA Address:'}
          value={editInstapayIpa}
          onChangeText={setEditInstapayIpa}
          ltrValue
          isRtl={isRtl}
          placeholder="name@instapay"
        />

        <DrevoButton
          variant="primary"
          fullWidth
          loading={isSavingBank}
          onPress={() => void handleSaveBankAccount()}
          isRtl={isRtl}
        >
          {isSavingBank
            ? isRtl
              ? 'جاري الحفظ والتوثيق...'
              : 'Saving...'
            : isRtl
            ? 'حفظ وتوثيق الحساب البنكي'
            : 'Save & Verify Account'}
        </DrevoButton>
      </DrevoModal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { gap: 14 },
  flex1: { flex: 1, minWidth: 0 },
  loadingCard: {
    padding: 24,
    borderRadius: DREVO_RADII.card,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: { fontSize: 12, fontWeight: '600', color: DREVO_COLORS.inkMuted },
  topBanner: { alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  topTextWrap: { flex: 1, minWidth: 0 },
  topTitleRow: { alignItems: 'center', gap: 6 },
  topTitle: { fontSize: 14, fontWeight: '800', color: DREVO_COLORS.ink },
  topSub: { fontSize: 11, color: DREVO_COLORS.inkMuted, marginTop: 2 },
  refreshBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: { gap: 10 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1,
    borderRadius: DREVO_RADII.card,
    padding: 14,
    gap: 6,
    ...DREVO_SHADOWS.cardSubtle,
  },
  kpiEmerald: { backgroundColor: DREVO_COLORS.emeraldBright },
  kpiWhite: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  kpiAmber: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
  },
  kpiHeader: { alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  kpiLabelLight: { flex: 1, fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.88)' },
  kpiLabelDark: { flex: 1, fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  kpiLabelAmber: { flex: 1, fontSize: 11, fontWeight: '700', color: DREVO_COLORS.amberTextDeep },
  kpiValLight: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  kpiValDark: {
    fontSize: 20,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  kpiValAmber: {
    fontSize: 20,
    fontWeight: '900',
    color: DREVO_COLORS.amberTextDeep,
    fontVariant: ['tabular-nums'],
  },
  kpiFoot: { fontSize: 11, color: DREVO_COLORS.inkMuted, fontWeight: '600' },
  kpiFootCobalt: { fontSize: 11, color: DREVO_COLORS.cobalt, fontWeight: '600' },
  kpiFootAmber: { fontSize: 11, color: DREVO_COLORS.amberTextDeep, fontWeight: '600' },
  withdrawCta: {
    marginTop: 6,
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  withdrawCtaText: { fontSize: 11, fontWeight: '900', color: DREVO_COLORS.emeraldBright },
  sectionCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
    ...DREVO_SHADOWS.cardSubtle,
  },
  bankHeader: { alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  bankHeaderLeft: { flex: 1, minWidth: 180, alignItems: 'center', gap: 10 },
  bankIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  cardSub: { fontSize: 11, color: DREVO_COLORS.inkMuted, marginTop: 2 },
  bankActions: { alignItems: 'center', gap: 8 },
  verifiedChip: { alignItems: 'center', gap: 4 },
  verifiedText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.emeraldBright },
  bankFieldBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 3,
  },
  bankFieldLabel: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  bankFieldVal: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink },
  bankFieldSub: { fontSize: 11, color: DREVO_COLORS.inkSecondary },
  ibanRow: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  ibanText: { flex: 1, fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink, ...DREVO_TYPE.mono },
  copyBtn: { padding: 6 },
  acctSub: { fontSize: 10, color: DREVO_COLORS.inkMuted, ...DREVO_TYPE.mono },
  ipaText: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.cobalt, ...DREVO_TYPE.mono },
  ipaReady: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.emeraldBright },
  sectionHeaderRow: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionHeaderLeft: { alignItems: 'center', gap: 6, flex: 1, minWidth: 0 },
  withdrawnTotal: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink, fontVariant: ['tabular-nums'] },
  emptyBox: { padding: 20, alignItems: 'center', gap: 6 },
  emptyText: { fontSize: 12, color: DREVO_COLORS.inkMuted, fontWeight: '600' },
  listGap: { gap: 8 },
  rowCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowMonoTitle: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink, ...DREVO_TYPE.mono },
  rowTitle: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink },
  rowSub: { fontSize: 11, color: DREVO_COLORS.inkMuted },
  rowDate: { fontSize: 10, color: DREVO_COLORS.inkMuted, ...DREVO_TYPE.mono, marginTop: 2 },
  rowFeeLine: { fontSize: 10, color: DREVO_COLORS.inkSecondary, marginTop: 2, fontVariant: ['tabular-nums'] },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  rowAmountPlus: {
    fontSize: 13,
    fontWeight: '900',
    color: DREVO_COLORS.emeraldBright,
    fontVariant: ['tabular-nums'],
  },
  rowStatusOk: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.emeraldBright },
  segWrap: {
    padding: 4,
    borderRadius: DREVO_RADII.button,
    backgroundColor: DREVO_COLORS.well,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: { backgroundColor: '#FFFFFF', ...DREVO_SHADOWS.soft },
  segText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  segTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
  ratingScore: { fontSize: 12, fontWeight: '900', color: DREVO_COLORS.ink },
  reviewBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 4,
  },
  ratingStars: { fontSize: 12, color: DREVO_COLORS.amber },
  reviewTags: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.cobalt },
  reviewComment: { fontSize: 11, color: DREVO_COLORS.inkSecondary, fontStyle: 'italic' },
  errorBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  errorText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.crimson },
  availBanner: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availLabel: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.emeraldBright },
  availVal: { fontSize: 16, fontWeight: '900', color: DREVO_COLORS.ink, fontVariant: ['tabular-nums'] },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.ink },
  railRow: { gap: 8 },
  railBtn: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  railText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkSecondary, textAlign: 'center' },
  railTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
  summaryBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 6,
  },
  summaryVal: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.ink, maxWidth: '60%' },
  bankChipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bankChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  bankChipActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  bankChipText: { fontSize: 11, fontWeight: '600', color: DREVO_COLORS.inkSecondary },
  bankChipTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
});
