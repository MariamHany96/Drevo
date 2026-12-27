import { StyleSheet, View } from 'react-native';
import { AppText, Button, ErrorText, TextInput } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import { useAccountActions } from '../../core/client/useAccountActions';
import { PRIVACY_URL, TERMS_URL } from '../../core/config';
import { colors } from '../../core/utils/designTokens';
import { translate } from '../../helpers/translate';
import { openExternalUrl } from '../../services/nativeBridge';

const ROW = { look: 'raised', fullWidth: true, iconSize: 15 } as const;

/** Report a problem, read the terms and delete the account. Both app stores require a way to delete an account in the app. */
export function AccountActions() {
  const { isRtl, accountKind, deleteAccount, setShowBookingSuccessToast } = useApp();
  const actions = useAccountActions({ isRtl, accountKind, deleteAccount, showMessage: setShowBookingSuccessToast });
  const { isSignedIn, open, isBusy, error } = actions;

  return (
    <View style={{ gap: 8 }}>
      {isSignedIn ? <Button {...ROW} variant="outline" startIcon="flag" iconColor="cobalt" text={translate('account.report')} onPress={actions.toggleReport} /> : null}
      {open === 'report' ? (
        <View style={styles.box}>
          <TextInput multiline label={translate('account.whatHappened')} value={actions.reason} onChange={actions.changeReason} />
          {error ? <ErrorText text={error} weight="regular" /> : null}
          <Button look="raised" fullWidth text={translate('account.sendReport')} loading={isBusy} onPress={actions.sendReport} />
        </View>
      ) : null}
      {TERMS_URL ? <Button {...ROW} variant="outline" startIcon="fileText" iconColor="cobalt" text={translate('common.termsOfUse')} onPress={() => void openExternalUrl(TERMS_URL)} /> : null}
      {PRIVACY_URL ? <Button {...ROW} variant="outline" startIcon="fileText" iconColor="cobalt" text={translate('common.privacyPolicy')} onPress={() => void openExternalUrl(PRIVACY_URL)} /> : null}
      {isSignedIn ? <Button {...ROW} variant="dangerQuiet" startIcon="trash2" iconColor="crimson" text={translate('account.delete')} onPress={actions.toggleDelete} /> : null}
      {open === 'delete' ? (
        <View style={styles.box}>
          <AppText text={translate('account.deleteText')} size="label" weight="regular" color="ink" lineHeight={20} />
          {error ? <ErrorText text={error} weight="regular" /> : null}
          <Button look="raised" variant="danger" fullWidth text={translate('account.deleteMine')} loading={isBusy} onPress={actions.removeAccount} />
          <Button look="raised" variant="outline" fullWidth text={translate('account.keepMine')} disabled={isBusy} onPress={actions.keepAccount} />
        </View>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({ box: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border } });
