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
import { translate } from '../../helpers/translate';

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
        translate('common.ui_minimum_bank_payout_withdrawal_is_50_egp')
      );
      return;
    }
    if (amountNum > availableBalance) {
      setPayoutError(
        translate('common.ui_requested_amount_exceeds_available_balance')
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
          translate('common.ui_your_request_for_value0_egp_was_sent_for_review', { value0: String(amountNum) })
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
        err?.message || (translate('common.ui_payout_network_error'))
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
        (isRtl ? bankValidation.errorAr : bankValidation.errorEn) ||
          translate('common.ui_invalid_egyptian_bank_account_details')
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
          translate('common.ui_registered_egyptian_bank_account_updated_success')
        );
        await fetchAllData();
      } else {
        setBankError(
          (isRtl ? res.errorAr || res.error : res.error) ||
            translate('common.ui_failed_to_save_bank_account_details')
        );
      }
    } catch {
      setBankError(translate('common.ui_error_updating_bank_account'));
    } finally {
      setIsSavingBank(false);
    }
  };

  if (loading && !earnings) {
    return (
      <View style={styles.loadingCard}>
        <ActivityIndicator color={DREVO_COLORS.cobalt} />
        <Text style={styles.loadingText}>
          {translate('common.ui_loading_earnings_bank_ledger')}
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
              {translate('common.ui_earnings_egyptian_bank_payouts')}
            </Text>
          </View>
          <Text style={[styles.topSub, rtlText(isRtl)]}>
            {translate('common.ui_drevo_keeps_15_of_each_lesson_you_receive_85')}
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
                {translate('common.ui_available_balance')}
              </Text>
              <DollarSign size={15} color="rgba(255,255,255,0.85)" />
            </View>
            <Text style={[styles.kpiValLight, rtlText(isRtl)]}>
              {availableBalance.toLocaleString()} {translate('common.ui_egp')}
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
                {translate('common.ui_withdraw')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.kpiCard, styles.kpiWhite]}>
            <View style={[styles.kpiHeader, rtlRow(isRtl)]}>
              <Text style={[styles.kpiLabelDark, rtlText(isRtl)]}>
                {translate('common.ui_completed_net_85')}
              </Text>
              <CheckCircle2 size={15} color={DREVO_COLORS.emeraldBright} />
            </View>
            <Text style={[styles.kpiValDark, rtlText(isRtl)]}>
              {completedNet.toLocaleString()} {translate('common.ui_egp')}
            </Text>
            <Text style={[styles.kpiFoot, rtlText(isRtl)]}>
              {earnings?.completedLessonsCount || 0} {translate('common.ui_completed_lessons')}
            </Text>
          </View>
        </View>

        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, styles.kpiWhite]}>
            <View style={[styles.kpiHeader, rtlRow(isRtl)]}>
              <Text style={[styles.kpiLabelDark, rtlText(isRtl)]}>
                {translate('common.ui_drevo_fee_15')}
              </Text>
              <Receipt size={15} color={DREVO_COLORS.cobalt} />
            </View>
            <Text style={[styles.kpiValDark, rtlText(isRtl)]}>
              {platformFeeCollected.toLocaleString()} {translate('common.ui_egp')}
            </Text>
            <Text style={[styles.kpiFootCobalt, rtlText(isRtl)]}>
              {translate('common.ui_drevo_service_fee')}
            </Text>
          </View>

          <View style={[styles.kpiCard, styles.kpiAmber]}>
            <View style={[styles.kpiHeader, rtlRow(isRtl)]}>
              <Text style={[styles.kpiLabelAmber, rtlText(isRtl)]}>
                {translate('common.ui_for_upcoming_lessons')}
              </Text>
              <Clock size={15} color={DREVO_COLORS.amberIcon} />
            </View>
            <Text style={[styles.kpiValAmber, rtlText(isRtl)]}>
              {pendingNet.toLocaleString()} {translate('common.ui_egp')}
            </Text>
            <Text style={[styles.kpiFootAmber, rtlText(isRtl)]}>
              {earnings?.pendingLessonsCount || 0} {translate('common.ui_upcoming_lessons')}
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
                {translate('common.ui_registered_egyptian_bank_account')}
              </Text>
              <Text style={[styles.cardSub, rtlText(isRtl)]}>
                {translate('common.ui_our_team_sends_each_payout_to_your_bank_account')}
              </Text>
            </View>
          </View>

          <View style={[styles.bankActions, rtlRow(isRtl)]}>
            {bankAccount?.isVerified ? (<View style={[styles.verifiedChip, rtlRow(isRtl)]}>
              <ShieldCheck size={13} color={DREVO_COLORS.emeraldBright} />
              <Text style={styles.verifiedText}>{translate('common.ui_verified')}</Text>
            </View>) : null}
            <DrevoButton
              size="xs"
              variant="outline"
              onPress={() => {
                setBankError(null);
                setShowEditBankModal(true);
              }}
            >
              {bankAccount ? (translate('common.ui_edit_account')) : translate('common.ui_add_account')}
            </DrevoButton>
          </View>
        </View>

        {!bankAccount ? (
          <Text style={[styles.cardSub, rtlText(isRtl)]}>{translate('common.ui_add_your_bank_account_to_withdraw_your_earnings')}</Text>
        ) : (
        <>
        <View style={styles.bankFieldBox}>
          <Text style={[styles.bankFieldLabel, rtlText(isRtl)]}>
            {translate('common.ui_bank_account_holder')}
          </Text>
          <Text style={[styles.bankFieldVal, rtlText(isRtl)]}>
            {formatBankLabel(bankAccount?.bankName)}
          </Text>
          <Text style={[styles.bankFieldSub, rtlText(isRtl)]}>
            {bankAccount?.accountHolderName || instructorName || (translate('common.ui_account_holder'))}
          </Text>
        </View>

        <View style={styles.bankFieldBox}>
          <Text style={[styles.bankFieldLabel, rtlText(isRtl)]}>
            {translate('common.ui_egyptian_iban')}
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
            {translate('common.ui_acct')} ****
            {bankAccount?.accountNumber ? bankAccount.accountNumber.slice(-4) : ''}
          </Text>
        </View>

        <View style={styles.bankFieldBox}>
          <Text style={[styles.bankFieldLabel, rtlText(isRtl)]}>
            {translate('common.ui_instapay_ipa_handle')}
          </Text>
          <Text style={styles.ipaText}>
            {bankAccount?.instapayIpa || '-'}
          </Text>
          <Text style={[styles.ipaReady, rtlText(isRtl)]}>
            {bankAccount?.isVerified ? (translate('common.ui_account_checked')) : translate('common.ui_account_waiting_for_review')}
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
              {translate('common.ui_bank_transfer_history')}
            </Text>
          </View>
          <Text style={styles.withdrawnTotal}>
            {(earnings?.withdrawnTotalEgp || 0).toLocaleString()} {translate('common.ui_egp')}
          </Text>
        </View>

        {transfers.length === 0 ? (
          <View style={styles.emptyBox}>
            <Receipt size={22} color={DREVO_COLORS.inkMuted} />
            <Text style={styles.emptyText}>
              {translate('common.ui_no_payout_transfers_recorded_yet')}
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
                    +{Number(tx.amountEgp || 0).toLocaleString()} {translate('common.ui_egp')}
                  </Text>
                  <Text style={styles.rowStatusOk}>✓ {translate('common.ui_completed')}</Text>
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
            {translate('common.ui_lesson_breakdown_commission')}
          </Text>
        </View>
        <Text style={[styles.cardSub, rtlText(isRtl)]}>
          {translate('common.ui_for_each_lesson_the_price_the_drevo_fee_and_what')}
        </Text>

        <View style={[styles.segWrap, rtlRow(isRtl)]}>
          {(
            [
              { id: 'all', labelKey: 'common.ui_all' },
              { id: 'completed', labelKey: 'common.ui_lesson_filter_completed' },
              { id: 'pending', labelKey: 'common.ui_lesson_filter_pending' },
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
                  {translate(tab.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {filteredLessons.length === 0 ? (
          <View style={styles.emptyBox}>
            <FileText size={22} color={DREVO_COLORS.inkMuted} />
            <Text style={styles.emptyText}>
              {translate('common.ui_no_lessons_found')}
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
                      {translate('common.ui_gross')} {l.grossLessonPriceEgp} · {translate('common.ui_fee')} -
                      {l.platformCommissionEgp}
                    </Text>
                  </View>
                  <View style={styles.rowRight}>
                    <Text style={styles.rowAmountPlus}>
                      +{l.instructorNetEgp} {translate('common.ui_egp')}
                    </Text>
                    <Text
                      style={[
                        styles.rowStatusOk,
                        !isDone && { color: DREVO_COLORS.amberIcon },
                      ]}
                    >
                      {isDone
                        ? translate('common.ui_settled')
                        : translate('common.ui_kept_for_lessons')}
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
              {translate('common.ui_student_ratings_reviews')}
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
              {translate('common.ui_no_student_ratings_yet')}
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
        title={translate('common.ui_request_a_payout')}
        subtitle={translate('common.ui_our_team_checks_it_before_sending')}
      >
        {payoutError ? (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, rtlText(isRtl)]}>{payoutError}</Text>
          </View>
        ) : null}

        <View style={[styles.availBanner, rtlRow(isRtl)]}>
          <View>
            <Text style={[styles.availLabel, rtlText(isRtl)]}>
              {translate('common.ui_available_to_withdraw')}
            </Text>
            <Text style={styles.availVal}>
              {availableBalance.toLocaleString()} {translate('common.ui_egp')}
            </Text>
          </View>
          <DrevoButton
            size="xs"
            variant="outline"
            onPress={() => setPayoutAmount(String(availableBalance))}
          >
            {translate('common.ui_max_amount')}
          </DrevoButton>
        </View>

        <TextInputField
          label={translate('common.ui_withdrawal_amount_egp')}
          value={payoutAmount}
          onChangeText={setPayoutAmount}
          keyboardType="numeric"
          ltrValue
          isRtl={isRtl}
          placeholder="500"
        />

        <View style={styles.summaryBox}>
          <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
            <Text style={styles.cardSub}>{translate('common.ui_destination')}</Text>
            <Text style={styles.summaryVal} numberOfLines={1}>
              {bankAccount ? `${formatBankLabel(bankAccount.bankName)} ****${bankAccount.iban.slice(-4)}` : '-'}
            </Text>
          </View>
          <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
            <Text style={styles.cardSub}>{translate('common.ui_drevo_payout_fee')}</Text>
            <Text style={styles.rowStatusOk}>{translate('common.ui_free_0_egp')}</Text>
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
            ? translate('common.ui_processing_transfer')
            : translate('common.ui_request_value0_egp', { value0: String(payoutAmount || 0) })}
        </DrevoButton>
      </DrevoModal>

      {/* MODAL: Edit Egyptian Bank Account */}
      <DrevoModal
        visible={showEditBankModal}
        onClose={() => setShowEditBankModal(false)}
        isRtl={isRtl}
        title={translate('common.ui_register_edit_egyptian_bank')}
      >
        {bankError ? (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, rtlText(isRtl)]}>{bankError}</Text>
          </View>
        ) : null}

        <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
          {translate('common.ui_bank_name')}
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
          label={translate('common.ui_account_holder_full_name')}
          value={editHolderName}
          onChangeText={setEditHolderName}
          isRtl={isRtl}
        />
        <TextInputField
          label={translate('common.ui_bank_account_number')}
          value={editAccountNumber}
          onChangeText={setEditAccountNumber}
          ltrValue
          keyboardType="numeric"
          isRtl={isRtl}
        />
        <TextInputField
          label={translate('common.ui_egyptian_iban_starts_with_eg')}
          value={editIban}
          onChangeText={setEditIban}
          ltrValue
          isRtl={isRtl}
          placeholder="EG380010001800000004912389100"
        />
        <TextInputField
          label={translate('common.ui_instapay_ipa_address')}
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
            ? translate('common.ui_saving')
            : translate('common.ui_save_verify_account')}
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
