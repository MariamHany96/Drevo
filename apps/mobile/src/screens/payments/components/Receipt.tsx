import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon } from '../../../components';
import { MapViewCard } from '../../../components/MapViewCard';
import type { PaymentCheckout } from '../../../core/client/usePaymentCheckout';
import { colors, radius } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { DREVO_SHADOWS } from '../../../theme/drevoTheme';

function Row({ label, isFirst, children }: { label: string; isFirst?: boolean; children: ReactNode }) {
  const { row } = useDirection();
  return (
    <>
      {isFirst ? null : <View style={styles.line} />}
      <View style={[row, styles.row]}><AppText text={label} size="label" color="inkMuted" />{children}</View>
    </>
  );
}

/** The payment went through. */
export function Receipt({ receipt, isRtl }: { receipt: NonNullable<PaymentCheckout['receipt']>; isRtl: boolean }) {
  const { row } = useDirection();
  return (
    <>
      <View style={styles.booked}>
        <View style={styles.tick}><Icon name="checkCircle2" size={28} color="emerald" /></View>
        <AppText text={translate('payments.booked')} size="title" weight="extrabold" color="ink" align="center" direction="content" headingLevel={4} />
        <AppText text={translate('payments.bookedText', { amount: translate('payments.egp', { amount: receipt.amount }), lessons: receipt.lessons })} size="label" weight="semibold" color="inkMuted" align="center" direction="content" />
      </View>

      <View style={styles.facts}>
        <Row isFirst label={translate('payments.receiptReference')}><AppText text={receipt.reference} size="label" weight="bold" color="ink" direction="content" mono /></Row>
        <Row label={translate('payments.receiptCoach')}><AppText text={receipt.coach} size="bodyLarge" weight="bold" color="ink" /></Row>
        {receipt.slot ? <Row label={translate('payments.receiptLesson')}><AppText text={<>{receipt.slot.date} · {receipt.slot.time}</>} size="bodyLarge" weight="bold" color="ink" direction="content" /></Row> : null}
        <Row label={translate('payments.receiptMethod')}><AppText text={receipt.method} size="bodyLarge" weight="bold" color="ink" /></Row>
        <Row label={translate('payments.receiptProtection')}><View style={[row, styles.fact]}><Icon name="shieldCheck" size={15} color="emerald" /><AppText text={translate('payments.paidPerLesson')} size="label" weight="bold" color="emerald" direction="content" /></View></Row>
      </View>

      {receipt.map ? (
        <View style={styles.map}>
          <View style={[row, { alignItems: 'center', justifyContent: 'space-between', gap: 8 }]}>
            <View style={[row, styles.fact]}><Icon name="mapPin" size={15} color="cobalt" /><AppText text={translate('payments.pickup')} size="label" weight="bold" color="ink" direction="content" /></View>
            <View style={{ flex: 1 }}><AppText text={receipt.map.address} weight="semibold" color="inkMuted" numberOfLines={1} /></View>
          </View>
          <MapViewCard {...receipt.map} height={155} isRtl={isRtl} />
        </View>
      ) : null}

      <View style={[row, styles.policy]}>
        <View style={{ marginTop: 2 }}><Icon name="clock" color="cobalt" /></View>
        <View style={{ flex: 1 }}><AppText text={translate('payments.policy')} color="inkSecondary" lineHeight={18} /></View>
      </View>
    </>
  );
}
const card = { borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface } as const;
const styles = StyleSheet.create({
  booked: { ...card, padding: 20, gap: 8, alignItems: 'center', ...DREVO_SHADOWS.cardSubtle },
  tick: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.emeraldSoft },
  facts: { ...card, paddingHorizontal: 16, paddingVertical: 4 },
  row: { paddingVertical: 12, justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  line: { height: 1, backgroundColor: colors.surfaceMuted },
  fact: { alignItems: 'center', gap: 6 },
  map: { ...card, padding: 16, gap: 10 },
  policy: { padding: 14, gap: 10, alignItems: 'flex-start', borderRadius: radius.tile, borderWidth: 1, borderColor: colors.cobaltBorder, backgroundColor: colors.cobaltSoft },
});
