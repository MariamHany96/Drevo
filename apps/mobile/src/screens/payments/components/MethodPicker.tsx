import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText, Icon } from '../../../components';
import type { PaymentCheckout } from '../../../core/client/usePaymentCheckout';
import { colors, radius } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { IconTile } from './IconTile';

const TONE = { instapay: 'filled', paymob_card: 'blue', vodafone_cash: 'red', fawry: 'amber' } as const;

/** The ways to pay that are set up on the server. */
export function MethodPicker({ methods }: { methods: PaymentCheckout['methods'] }) {
  const { row } = useDirection();
  return (
    <View style={{ gap: 10 }}>
      <AppText text={translate('payments.choose')} size="bodyXLarge" weight="bold" color="ink" />
      <View style={{ gap: 10 }}>
        {methods.map((m) => (
          <TouchableOpacity key={m.id} accessibilityRole="button" accessibilityState={{ selected: m.isChosen }} activeOpacity={0.85} onPress={m.choose} style={[row, styles.method, m.isChosen && styles.chosen]}>
            <IconTile icon={m.icon} tone={TONE[m.id]} size="medium" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText text={m.title} size="bodyLarge" weight="bold" color="ink" />
              <AppText text={m.text} color="inkMuted" numberOfLines={1} />
            </View>
            {m.isChosen ? <View style={styles.check}><Icon name="check" size={13} strokeWidth={2.5} color="white" /></View> : null}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  method: { minHeight: 68, padding: 14, gap: 12, alignItems: 'center', borderRadius: radius.tile, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  chosen: { borderColor: colors.cobalt, backgroundColor: colors.cobaltSoft },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cobalt },
});
