import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { EscrowTransactionType } from '../../core/types';
import { DrevoButton, DrevoModal } from '../../components';
import { DREVO_COLORS, DREVO_RADII, DREVO_TYPE, rtlRow, rtlText } from '../../theme/drevoTheme';

interface Props {
  onClose: () => void;
}

export const EscrowLedgerDrawer: React.FC<Props> = ({ onClose }) => {
  const { language, ledgerEntries, packagePass, setShowBookingSuccessToast } = useApp();
  const isRtl = language === 'ar';

  const [activeFilter, setActiveFilter] = useState<'all' | 'holds' | 'settled' | 'refunds'>('all');
  const [copiedHashId, setCopiedHashId] = useState<string | null>(null);

  const totalSessions = packagePass ? packagePass.totalSessions : 0;
  const totalPackageAmount = packagePass ? packagePass.totalPaidEgp : 0;
  const completedCount = packagePass
    ? packagePass.sessions.filter((s) => s.status === 'completed').length
    : 0;
  const perSessionVal = totalSessions > 0 ? Math.round(totalPackageAmount / totalSessions) : 0;
  const settledAmount = completedCount * perSessionVal;
  const remainingInEscrow = Math.max(0, totalPackageAmount - settledAmount);

  const filteredEntries = ledgerEntries.filter((entry) => {
    if (activeFilter === 'holds') {
      return (
        entry.type === 'ESCROW_HOLD' ||
        entry.type === 'SESSION_RESERVED' ||
        entry.type === 'SESSION_CONFIRMED'
      );
    }
    if (activeFilter === 'settled') {
      return entry.type === 'SESSION_SETTLED';
    }
    if (activeFilter === 'refunds') {
      return entry.type === 'PENALTY_REFUND';
    }
    return true;
  });

  const handleCopyHash = (hash: string, id: string) => {
    setCopiedHashId(id);
    setShowBookingSuccessToast(
      isRtl ? `تم التحقق من رمز المعاملة: ${hash.slice(0, 12)}...` : `Verified hash: ${hash.slice(0, 12)}...`
    );
    setTimeout(() => setCopiedHashId(null), 2000);
  };

  const getTypeBadge = (type: EscrowTransactionType) => {
    switch (type) {
      case 'ESCROW_HOLD':
        return {
          label: isRtl ? 'دفع الباقة' : 'Package payment',
          bg: DREVO_COLORS.amberSoft,
          fg: DREVO_COLORS.amberTextDeep,
          border: DREVO_COLORS.amberBorder,
          icon: Lock,
        };
      case 'SESSION_SETTLED':
        return {
          label: isRtl ? 'تسوية وصرف للمدرب' : 'Session Settled',
          bg: DREVO_COLORS.emeraldSoftAlt,
          fg: DREVO_COLORS.emeraldBright,
          border: DREVO_COLORS.emeraldBorder,
          icon: CheckCircle2,
        };
      case 'SESSION_CONFIRMED':
        return {
          label: isRtl ? 'تأكيد وحجز موعد' : 'Slot Confirmed',
          bg: DREVO_COLORS.cobaltSoft,
          fg: DREVO_COLORS.cobalt,
          border: DREVO_COLORS.cobaltBorder,
          icon: Clock,
        };
      case 'SESSION_RESERVED':
        return {
          label: isRtl ? 'حجز قيد المراجعة' : 'Slot Reserved',
          bg: DREVO_COLORS.surfaceMuted,
          fg: DREVO_COLORS.inkSecondary,
          border: DREVO_COLORS.borderStrong,
          icon: Clock,
        };
      case 'PENALTY_REFUND':
        return {
          label: isRtl ? 'استرداد وتعويض' : 'Penalty Refund',
          bg: DREVO_COLORS.crimsonSoft,
          fg: DREVO_COLORS.crimson,
          border: DREVO_COLORS.crimsonBorder,
          icon: ArrowDownLeft,
        };
      default:
        return {
          label: isRtl ? 'حركة رصيد' : 'Credit Mint',
          bg: DREVO_COLORS.surfaceMuted,
          fg: DREVO_COLORS.inkSecondary,
          border: DREVO_COLORS.border,
          icon: ArrowUpRight,
        };
    }
  };

  const filterTabs: Array<{ id: typeof activeFilter; label: string }> = [
    { id: 'all', label: `${isRtl ? 'كل العمليات' : 'All Entries'} (${ledgerEntries.length})` },
    { id: 'holds', label: isRtl ? 'المدفوعات' : 'Payments' },
    { id: 'settled', label: isRtl ? 'المصروفات' : 'Settled' },
    { id: 'refunds', label: isRtl ? 'التعويضات' : 'Refunds' },
  ];

  return (
    <DrevoModal
      visible
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'سجل المدفوعات' : 'Payment history'}
      subtitle={
        isRtl
          ? 'سجل غير قابل للتعديل لحماية أموال المتدرب وحقوق المدرب · بيئة حماية الدفع'
          : 'Every payment, lesson and refund on your account'
      }
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          <View style={[styles.footerProtocol, rtlRow(isRtl)]}>
            <Building size={14} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.footerProtocolText, rtlText(isRtl)]}>
              {isRtl ? 'حماية المدفوعات' : 'Payment protection'}
            </Text>
          </View>
          <DrevoButton variant="secondary" size="sm" onPress={onClose} isRtl={isRtl}>
            {isRtl ? 'إغلاق' : 'Close'}
          </DrevoButton>
        </View>
      }
    >
      {/* Financial Summary Cards */}
      <View style={[styles.summaryGrid, rtlRow(isRtl)]}>
        <View style={[styles.summaryCard, styles.summarySubtle]}>
          <Text style={[styles.summaryLabel, { color: DREVO_COLORS.inkMuted }, rtlText(isRtl)]}>
            {isRtl ? 'إجمالي الباقة' : 'Package Deposit'}
          </Text>
          <Text style={[styles.summaryValue, rtlText(isRtl)]}>
            {totalPackageAmount.toLocaleString()}{' '}
            <Text style={[styles.summaryUnit, { color: DREVO_COLORS.inkMuted }]}>
              {isRtl ? 'ج.م' : 'EGP'}
            </Text>
          </Text>
          <Text style={[styles.summaryMeta, { color: DREVO_COLORS.inkMuted }, rtlText(isRtl)]}>
            {totalSessions} {isRtl ? 'حصص' : 'sessions'}
          </Text>
        </View>

        <View style={[styles.summaryCard, styles.summaryEmerald]}>
          <Text style={[styles.summaryLabel, { color: DREVO_COLORS.emeraldBright }, rtlText(isRtl)]}>
            {isRtl ? 'صُرف للمدرب' : 'Disbursed'}
          </Text>
          <Text style={[styles.summaryValue, rtlText(isRtl)]}>
            {settledAmount.toLocaleString()}{' '}
            <Text style={[styles.summaryUnit, { color: DREVO_COLORS.emeraldBright }]}>
              {isRtl ? 'ج.م' : 'EGP'}
            </Text>
          </Text>
          <Text style={[styles.summaryMeta, { color: DREVO_COLORS.emeraldBright }, rtlText(isRtl)]}>
            {completedCount} {isRtl ? 'حصص مكتملة' : 'completed'}
          </Text>
        </View>

        <View style={[styles.summaryCard, styles.summaryBlue]}>
          <Text style={[styles.summaryLabel, { color: DREVO_COLORS.cobalt }, rtlText(isRtl)]}>
            {isRtl ? 'محفوظ للحصص' : 'Kept for lessons'}
          </Text>
          <Text style={[styles.summaryValue, rtlText(isRtl)]}>
            {remainingInEscrow.toLocaleString()}{' '}
            <Text style={[styles.summaryUnit, { color: DREVO_COLORS.cobalt }]}>
              {isRtl ? 'ج.م' : 'EGP'}
            </Text>
          </Text>
          <Text style={[styles.summaryMeta, { color: DREVO_COLORS.cobalt }, rtlText(isRtl)]}>
            {Math.max(0, totalSessions - completedCount)} {isRtl ? 'حصص مؤمنة' : 'protected'}
          </Text>
        </View>
      </View>

      {/* Protection Guarantee Notice */}
      <View style={[styles.guaranteeCard, rtlRow(isRtl)]}>
        <ShieldCheck size={16} color={DREVO_COLORS.emeraldBright} style={{ marginTop: 2 }} />
        <Text style={[styles.guaranteeText, rtlText(isRtl)]}>
          {isRtl
            ? 'لا يستحق المدرب مقابل أي حصة إلا بعد إتمامها.'
            : 'The coach earns each lesson only after it is completed.'}
        </Text>
      </View>

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.filterBar, rtlRow(isRtl)]}
      >
        {filterTabs.map((tab) => {
          const active = activeFilter === tab.id;
          return (
            <TouchableOpacity accessibilityRole="button"
              key={tab.id}
              activeOpacity={0.8}
              onPress={() => setActiveFilter(tab.id)}
              style={[
                styles.filterChip,
                active ? styles.filterChipActive : styles.filterChipInactive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Ledger Entries List */}
      <View style={styles.listWrap}>
        {filteredEntries.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <ReceiptText size={20} color={DREVO_COLORS.inkMuted} />
            </View>
            <Text style={[styles.emptyTitle, rtlText(isRtl)]}>
              {isRtl ? 'لا توجد حركات مطابقة لهذا التصنيف' : 'No matching ledger entries'}
            </Text>
            <Text style={[styles.emptyDesc, rtlText(isRtl)]}>
              {isRtl
                ? 'ستظهر العمليات المالية الموثقة هنا فور تنفيذ أي حجز أو تسوية.'
                : 'Verified financial entries will appear here once sessions are reserved or settled.'}
            </Text>
          </View>
        ) : (
          filteredEntries.map((entry) => {
            const badge = getTypeBadge(entry.type);
            const Icon = badge.icon;
            const isSettled = entry.type === 'SESSION_SETTLED';

            return (
              <View key={entry.id} style={styles.entryCard}>
                <View style={[styles.entryTopRow, rtlRow(isRtl)]}>
                  <View style={[styles.entryBadgeGroup, rtlRow(isRtl)]}>
                    <View
                      style={[
                        styles.typeBadge,
                        rtlRow(isRtl),
                        { backgroundColor: badge.bg, borderColor: badge.border },
                      ]}
                    >
                      <Icon size={12} color={badge.fg} />
                      <Text style={[styles.typeBadgeText, { color: badge.fg }]}>
                        {badge.label}
                      </Text>
                    </View>

                    {entry.sessionNumber ? (
                      <View style={styles.sessionChip}>
                        <Text style={styles.sessionChipText}>#{entry.sessionNumber}</Text>
                      </View>
                    ) : null}
                  </View>

                  <Text
                    style={[
                      styles.amountText,
                      { color: isSettled ? DREVO_COLORS.emeraldBright : DREVO_COLORS.ink },
                    ]}
                  >
                    {isSettled ? '-' : ''}
                    {entry.amountEgp.toLocaleString()}{' '}
                    <Text style={styles.amountUnit}>{isRtl ? 'ج.م' : 'EGP'}</Text>
                  </Text>
                </View>

                <Text style={[styles.entryDesc, rtlText(isRtl)]}>
                  {isRtl ? entry.descriptionAr : entry.descriptionEn}
                </Text>

                <View style={[styles.entryFooter, rtlRow(isRtl)]}>
                  <Text style={styles.timestampText}>{entry.timestamp}</Text>

                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.75}
                    onPress={() => handleCopyHash(entry.hash, entry.id)}
                    style={[styles.hashBtn, rtlRow(isRtl)]}
                  >
                    <Text style={styles.hashText}>{entry.hash.substring(0, 14)}...</Text>
                    {copiedHashId === entry.id ? (
                      <Check size={12} color={DREVO_COLORS.emeraldBright} />
                    ) : (
                      <Copy size={12} color={DREVO_COLORS.inkMuted} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  footerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerProtocol: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  footerProtocolText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  summaryGrid: {
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
  },
  summarySubtle: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderColor: DREVO_COLORS.border,
  },
  summaryEmerald: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  summaryBlue: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '800',
  },
  summaryValue: {
    ...DREVO_TYPE.mono,
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    marginTop: 3,
  },
  summaryUnit: {
    fontSize: 10,
    fontWeight: '600',
  },
  summaryMeta: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '600',
  },
  guaranteeCard: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
    borderRadius: 14,
    padding: 12,
    alignItems: 'flex-start',
    gap: 10,
  },
  guaranteeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  filterBar: {
    gap: 6,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterChipActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  filterChipInactive: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderColor: 'transparent',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listWrap: {
    gap: 10,
  },
  emptyCard: {
    backgroundColor: DREVO_COLORS.canvas,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  entryCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 16,
    padding: 12,
    gap: 8,
  },
  entryTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  entryBadgeGroup: {
    flex: 1,
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  typeBadge: {
    borderRadius: DREVO_RADII.badge,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    gap: 4,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  sessionChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  sessionChipText: {
    ...DREVO_TYPE.mono,
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  amountText: {
    ...DREVO_TYPE.mono,
    fontSize: 13,
    fontWeight: '800',
    writingDirection: 'ltr',
  },
  amountUnit: {
    fontSize: 10,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  entryDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: DREVO_COLORS.inkSecondary,
    fontWeight: '500',
  },
  entryFooter: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timestampText: {
    ...DREVO_TYPE.mono,
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    writingDirection: 'ltr',
  },
  hashBtn: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  hashText: {
    ...DREVO_TYPE.mono,
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    writingDirection: 'ltr',
  },
});
