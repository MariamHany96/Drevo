import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, ErrorState } from '../../components';
import type { CheckoutProps } from '../../core/client/usePaymentCheckout';
import { colors, radius } from '../../core/utils/designTokens';
import { seeThrough } from '../../helpers/seeThrough';
import { translate } from '../../helpers/translate';
import { DREVO_SHADOWS } from '../../theme/drevoTheme';
import { CheckoutFooter } from './components/CheckoutFooter';
import { CheckoutHeader } from './components/CheckoutHeader';
import { MethodDetails } from './components/MethodDetails';
import { MethodPicker } from './components/MethodPicker';
import { PackageSummary } from './components/PackageSummary';
import { Receipt } from './components/Receipt';
import { WaitingForPayment } from './components/WaitingForPayment';
import { useCheckout } from './hooks/useCheckout';

/** Paying for a package, in a window. */
export function PaymentGatewayModal(props: CheckoutProps) {
  const checkout = useCheckout(props);
  const { isRtl, step, receipt, waiting, error, isTestMode, isUnavailable } = checkout;
  if (!props.isOpen) return null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={props.onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel={translate('common.close')} style={{ flex: 1 }} onPress={props.onClose} />
        <View accessibilityViewIsModal style={styles.sheet}>
          <CheckoutHeader isPaid={Boolean(receipt)} isTestMode={isTestMode} onClose={props.onClose} />
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.inside} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps={step === 'choose' ? 'handled' : undefined}>
            {receipt ? <Receipt receipt={receipt} isRtl={isRtl} /> : waiting ? <WaitingForPayment waiting={waiting} error={error} /> : (
              <>
                <PackageSummary summary={checkout.summary} />
                <MethodPicker methods={checkout.methods} />
                {isTestMode ? <View style={styles.testMode}><AppText text={translate('payments.testNotice')} weight="bold" color="ink" /></View> : null}
                {isUnavailable ? <ErrorState look="payment" message={translate('payments.unavailable')} /> : null}
                <MethodDetails checkout={checkout} />
                {error ? <ErrorState look="payment" message={error} /> : null}
              </>
            )}
          </ScrollView>
          <CheckoutFooter checkout={checkout} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: seeThrough('ink', 65) },
  sheet: { maxHeight: '94%', overflow: 'hidden', backgroundColor: colors.canvas, borderTopLeftRadius: radius.sheetTop, borderTopRightRadius: radius.sheetTop, borderTopWidth: 1, borderColor: colors.border, ...DREVO_SHADOWS.card },
  inside: { padding: 20, gap: 16 },
  testMode: { padding: 14, borderRadius: radius.tile, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
});
