import { AppText, Button, Card, Chip, EmptyState, Icon, Modal, SideScroll } from '@components/index';
import { translate } from '@helpers/translate';
import { HistoryEntry } from './components/HistoryEntry';
import { HistoryTotals } from './components/HistoryTotals';
import { useHistory } from './hooks/useHistory';

/** Every payment, lesson and refund of a student. */
export function PaymentHistoryWindow({ onClose }: { onClose: () => void }) {
  const { totals, filters, entries } = useHistory();
  return (
    <Modal isOpen onClose={onClose} title={translate('payments.history')} subtitle={translate('payments.historyText')} icon="shieldCheck" iconSize="xlarge" testId="escrow-ledger-drawer" footer={
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5"><Icon name="building" size="small" color="cobalt" /><AppText text={translate('payments.protection')} size="caption" weight="semibold" color="inkMuted" lineHeight={22} /></div>
        <Button look="raised" variant="secondary" size="small" text={translate('common.close')} onPress={onClose} />
      </div>}>
      <HistoryTotals totals={totals} />
      <Card padding="small" tone="settled">
        <div className="flex items-start gap-2.5">
          <span className="shrink-0 mt-0.5"><Icon name="shieldCheck" color="emeraldBright" /></span>
          <AppText text={translate('payments.guarantee')} size="caption" color="ink" lineHeight={17.875} />
        </div>
      </Card>
      <div className="pb-px border-b border-border">
        <div className="-mt-[7px]"><SideScroll>{filters.map((f) => <Chip key={f.id} look="filter" text={f.text} selected={f.isSelected} onPress={f.select} />)}</SideScroll></div>
      </div>
      <div className="space-y-2.5">
        {entries.length === 0 ? <EmptyState look="framed" icon="receiptText" title={translate('payments.noEntries')} description={translate('payments.noEntriesText')} />
          : entries.map((entry) => <HistoryEntry key={entry.id} entry={entry} />)}
      </div>
    </Modal>
  );
}
