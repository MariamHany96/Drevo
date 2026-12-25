import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { EscrowTransactionType } from '@core/types';
import { Modal, Card, Button, EmptyState } from '@shared/ui';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  Copy,
  Check,
  Building,
  ReceiptText,
} from 'lucide-react';

interface Props {
  onClose: () => void;
}

export const EscrowLedgerDrawer: React.FC<Props> = ({ onClose }) => {
  const { language, ledgerEntries, packagePass } = useApp();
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
      return entry.type === 'ESCROW_HOLD' || entry.type === 'SESSION_RESERVED' || entry.type === 'SESSION_CONFIRMED';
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
    navigator.clipboard?.writeText(hash);
    setCopiedHashId(id);
    setTimeout(() => setCopiedHashId(null), 2000);
  };

  const getTypeBadge = (type: EscrowTransactionType) => {
    switch (type) {
      case 'ESCROW_HOLD':
        return {
          label: isRtl ? 'دفع الباقة' : 'Package payment',
          bg: 'bg-[#FFF4DC] text-[#7A4D00] border-[#F5DFA8]',
          icon: Lock,
        };
      case 'SESSION_SETTLED':
        return {
          label: isRtl ? 'تسوية وصرف للمدرب' : 'Session Settled',
          bg: 'bg-[#E6F6EE] text-[#0B8A4E] border-[#A6E2C4]',
          icon: CheckCircle2,
        };
      case 'SESSION_CONFIRMED':
        return {
          label: isRtl ? 'تأكيد وحجز موعد' : 'Slot Confirmed',
          bg: 'bg-[#EBF0FF] text-[#0044FC] border-[#D6E0FF]',
          icon: Clock,
        };
      case 'SESSION_RESERVED':
        return {
          label: isRtl ? 'حجز قيد المراجعة' : 'Slot Reserved',
          bg: 'bg-[#F0F2F7] text-[#3D4466] border-[#C9CEDB]',
          icon: Clock,
        };
      case 'PENALTY_REFUND':
        return {
          label: isRtl ? 'استرداد وتعويض' : 'Penalty Refund',
          bg: 'bg-[#FDECEA] text-[#B42318] border-[#F5C2C0]',
          icon: ArrowDownLeft,
        };
      default:
        return {
          label: isRtl ? 'حركة رصيد' : 'Credit Mint',
          bg: 'bg-[#F0F2F7] text-[#3D4466] border-[#E4E7EF]',
          icon: ArrowUpRight,
        };
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isRtl ? 'سجل المدفوعات' : 'Payment history'}
      subtitle={
        isRtl
          ? 'سجل غير قابل للتعديل لحماية أموال المتدرب وحقوق المدرب · بيئة حماية الدفع'
          : 'Every payment, lesson and refund on your account'
      }
      icon={<ShieldCheck className="w-5 h-5" />}
      maxWidth="lg"
      testId="escrow-ledger-drawer"
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5F6582]">
            <Building className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
            <span>{isRtl ? 'حماية المدفوعات' : 'Payment protection'}</span>
          </span>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {isRtl ? 'إغلاق' : 'Close'}
          </Button>
        </div>
      }
    >
      {/* Financial Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <Card padding="sm" tone="subtle">
          <span className="text-[10px] text-[#5F6582] block font-bold">
            {isRtl ? 'إجمالي الباقة' : 'Package Deposit'}
          </span>
          <span className="font-mono tabular-nums text-sm font-extrabold text-[#0A1230] block mt-0.5">
            {totalPackageAmount.toLocaleString()}{' '}
            <span className="text-[10px] font-sans font-semibold text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
          </span>
          <span className="text-[10px] text-[#5F6582] block mt-0.5 tabular-nums">
            {totalSessions} {isRtl ? 'حصص' : 'sessions'}
          </span>
        </Card>

        <Card padding="sm" tone="emerald">
          <span className="text-[10px] text-[#0B8A4E] block font-bold">
            {isRtl ? 'صُرف للمدرب' : 'Disbursed'}
          </span>
          <span className="font-mono tabular-nums text-sm font-extrabold text-[#0A1230] block mt-0.5">
            {settledAmount.toLocaleString()}{' '}
            <span className="text-[10px] font-sans font-semibold text-[#0B8A4E]">{isRtl ? 'ج.م' : 'EGP'}</span>
          </span>
          <span className="text-[10px] text-[#0B8A4E] block mt-0.5 tabular-nums">
            {completedCount} {isRtl ? 'حصص مكتملة' : 'completed'}
          </span>
        </Card>

        <Card padding="sm" tone="blue">
          <span className="text-[10px] text-[#0044FC] block font-bold">
            {isRtl ? 'محفوظ للحصص' : 'Kept for lessons'}
          </span>
          <span className="font-mono tabular-nums text-sm font-extrabold text-[#0A1230] block mt-0.5">
            {remainingInEscrow.toLocaleString()}{' '}
            <span className="text-[10px] font-sans font-semibold text-[#0044FC]">{isRtl ? 'ج.م' : 'EGP'}</span>
          </span>
          <span className="text-[10px] text-[#0044FC] block mt-0.5 tabular-nums">
            {Math.max(0, totalSessions - completedCount)} {isRtl ? 'حصص مؤمنة' : 'protected'}
          </span>
        </Card>
      </div>

      {/* Protection Guarantee Notice */}
      <Card padding="sm" tone="emerald" className="flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-[#0B8A4E] shrink-0 mt-0.5" />
        <p className="text-[11px] text-[#0A1230] leading-relaxed font-medium">
          {isRtl
            ? 'لا يستحق المدرب مقابل أي حصة إلا بعد إتمامها.'
            : 'The coach earns each lesson only after it is completed.'}
        </p>
      </Card>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 pb-2 border-b border-[#E4E7EF] overflow-x-auto no-scrollbar text-xs">
        {[
          { id: 'all', label: `${isRtl ? 'كل العمليات' : 'All Entries'} (${ledgerEntries.length})` },
          { id: 'holds', label: isRtl ? 'المدفوعات' : 'Payments' },
          { id: 'settled', label: isRtl ? 'المصروفات' : 'Settled' },
          { id: 'refunds', label: isRtl ? 'التعويضات' : 'Refunds' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id as typeof activeFilter)}
            className={`px-3 py-1.5 rounded-xl border font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeFilter === tab.id
                ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                : 'bg-[#F0F2F7] border-transparent text-[#5F6582] hover:bg-[#E4E7EF] hover:text-[#0A1230]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Ledger Entries List */}
      <div className="space-y-2.5">
        {filteredEntries.length === 0 ? (
          <EmptyState
            icon={<ReceiptText className="w-5 h-5" />}
            title={isRtl ? 'لا توجد حركات مطابقة لهذا التصنيف' : 'No matching ledger entries'}
            description={
              isRtl
                ? 'ستظهر العمليات المالية الموثقة هنا فور تنفيذ أي حجز أو تسوية.'
                : 'Verified financial entries will appear here once sessions are reserved or settled.'
            }
          />
        ) : (
          filteredEntries.map((entry) => {
            const badge = getTypeBadge(entry.type);
            const Icon = badge.icon;
            const isSettled = entry.type === 'SESSION_SETTLED';

            return (
              <Card key={entry.id} padding="sm" className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-lg border font-bold inline-flex items-center gap-1 ${badge.bg}`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{badge.label}</span>
                    </span>

                    {entry.sessionNumber && (
                      <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-md bg-[#F0F2F7] text-[#3D4466] font-bold">
                        #{entry.sessionNumber}
                      </span>
                    )}
                  </div>

                  <span
                    dir="ltr"
                    className={`font-mono tabular-nums text-xs font-extrabold shrink-0 ${
                      isSettled ? 'text-[#0B8A4E]' : 'text-[#0A1230]'
                    }`}
                  >
                    {isSettled ? '-' : ''}
                    {entry.amountEgp.toLocaleString()}{' '}
                    <span className="text-[10px] font-sans font-semibold text-[#5F6582]">
                      {isRtl ? 'ج.م' : 'EGP'}
                    </span>
                  </span>
                </div>

                <p className="text-xs text-[#3D4466] leading-relaxed">
                  {isRtl ? entry.descriptionAr : entry.descriptionEn}
                </p>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E4E7EF] text-[10px] text-[#5F6582]">
                  <span dir="ltr" className="font-mono tabular-nums">
                    {entry.timestamp}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCopyHash(entry.hash, entry.id)}
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] px-2.5 py-1 rounded-lg bg-[#F6F7FA] border border-[#E4E7EF] hover:border-[#0044FC] text-[#5F6582] hover:text-[#0044FC] transition-colors cursor-pointer"
                    title={isRtl ? 'نسخ رمز التحقق' : 'Copy Cryptographic Verification Hash'}
                  >
                    <span dir="ltr">{entry.hash.substring(0, 14)}...</span>
                    {copiedHashId === entry.id ? (
                      <Check className="w-3 h-3 text-[#0B8A4E]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </Modal>
  );
};
