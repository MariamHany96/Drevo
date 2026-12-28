import { useState } from 'react';
import type { EscrowLedgerEntry, EscrowTransactionType, StudentPackagePass } from '../types';
import type { BadgeProps, IconName } from '../types/components';
import { translate, type TextKey } from '../utils/translate';

interface Device { isRtl: boolean; entries: EscrowLedgerEntry[]; pass: StudentPackagePass | null; /** Answers whether the code was really copied, for the tick. */ copy: (code: string) => Promise<boolean> }
type Filter = 'all' | 'payments' | 'settled' | 'refunds';

const FILTERS: Record<Filter, { text: TextKey; types?: EscrowTransactionType[] }> = {
  all: { text: 'payments.filterAll' },
  payments: { text: 'payments.filterPayments', types: ['ESCROW_HOLD', 'SESSION_RESERVED', 'SESSION_CONFIRMED'] },
  settled: { text: 'payments.filterSettled', types: ['SESSION_SETTLED'] },
  refunds: { text: 'payments.filterRefunds', types: ['PENALTY_REFUND'] },
};
const BADGES: Record<EscrowTransactionType, { text: TextKey; tone: BadgeProps['tone']; icon: IconName }> = {
  ESCROW_HOLD: { text: 'payments.entryPayment', tone: 'warning', icon: 'lock' },
  SESSION_SETTLED: { text: 'payments.entrySettled', tone: 'settled', icon: 'checkCircle2' },
  SESSION_CONFIRMED: { text: 'payments.entryConfirmed', tone: 'primary', icon: 'clock' },
  SESSION_RESERVED: { text: 'payments.entryReserved', tone: 'mutedStrong', icon: 'clock' },
  PENALTY_REFUND: { text: 'payments.entryRefund', tone: 'danger', icon: 'arrowDownLeft' },
  SESSION_CREDIT_MINT: { text: 'payments.entryCredit', tone: 'muted', icon: 'arrowUpRight' },
};
const COPIED_MS = 2000;

/** Every payment, lesson and refund of a student, and where the money of the package is now. */
export function usePaymentHistory({ isRtl, entries, pass, copy }: Device) {
  const [filter, setFilter] = useState<Filter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const lessons = pass?.totalSessions ?? 0, deposit = pass?.totalPaidEgp ?? 0;
  const completed = pass ? pass.sessions.filter((s) => s.status === 'completed').length : 0;
  const paidOut = completed * (lessons > 0 ? Math.round(deposit / lessons) : 0);
  const types = FILTERS[filter].types;

  return {
    totals: [
      { tone: 'muted', title: translate('payments.deposit'), amount: deposit.toLocaleString(), number: lessons, text: translate('payments.depositText') },
      { tone: 'settled', title: translate('payments.paidOut'), amount: paidOut.toLocaleString(), number: completed, text: translate('payments.paidOutText') },
      { tone: 'primary', title: translate('payments.kept'), amount: Math.max(0, deposit - paidOut).toLocaleString(), number: Math.max(0, lessons - completed), text: translate('payments.keptText') },
    ] as const,
    filters: (Object.keys(FILTERS) as Filter[]).map((id) => ({ id, text: translate(FILTERS[id].text, { number: entries.length }), isSelected: id === filter, select: () => setFilter(id) })),
    entries: entries.filter((e) => !types || types.includes(e.type)).map((e) => {
      const { text, ...badge } = BADGES[e.type] ?? BADGES.SESSION_CREDIT_MINT, isPaidOut = e.type === 'SESSION_SETTLED';
      return {
        id: e.id, badge: { ...badge, text: translate(text) }, lesson: e.sessionNumber ? `#${e.sessionNumber}` : undefined, isPaidOut, amount: `${isPaidOut ? '-' : ''}${e.amountEgp.toLocaleString()}`,
        text: isRtl ? e.descriptionAr : e.descriptionEn, time: e.timestamp, code: `${e.hash.substring(0, 14)}...`, isCopied: copiedId === e.id,
        copy: async () => { if (await copy(e.hash)) { setCopiedId(e.id); setTimeout(() => setCopiedId(null), COPIED_MS); } },
      };
    }),
  };
}
export type PaymentHistory = ReturnType<typeof usePaymentHistory>;
