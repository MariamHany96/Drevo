import { AppText, Button, ErrorText, ListGroup, ListItem, TextInput } from '@components/index';
import { useAccountActions } from '@core/client/useAccountActions';
import { PRIVACY_URL, TERMS_URL } from '@core/config';
import { useApp } from '@core/store/AppContext';
import { translate } from '@helpers/translate';

/** Report a problem, read the terms and delete the account. Both app stores require a way to delete an account in the app. */
export function AccountActions() {
  const { isRtl, accountKind, deleteAccount, setShowBookingSuccessToast } = useApp();
  const actions = useAccountActions({ isRtl, accountKind, deleteAccount, showMessage: setShowBookingSuccessToast });
  const { isSignedIn, open, isBusy, error } = actions;
  if (!isSignedIn && !TERMS_URL && !PRIVACY_URL) return null;

  return (
    <ListGroup>
      {isSignedIn && <ListItem size="medium" icon="flag" title={translate('account.report')} end={null} isExpanded={open === 'report'} onPress={actions.toggleReport} />}
      {open === 'report' && (
        <form className="p-4 space-y-3" onSubmit={(e) => { e.preventDefault(); actions.sendReport(); }}>
          <TextInput look="report" multiline label={translate('account.whatHappened')} value={actions.reason} maxLength={1000} onChange={actions.changeReason} />
          {error && <ErrorText text={error} size="bodyLarge" weight="regular" />}
          <Button look="raised" submits fullWidth text={translate('account.sendReport')} loading={isBusy} />
        </form>
      )}
      {TERMS_URL && <ListItem size="medium" icon="fileText" title={translate('common.termsOfUse')} url={TERMS_URL} />}
      {PRIVACY_URL && <ListItem size="medium" icon="fileText" title={translate('common.privacyPolicy')} url={PRIVACY_URL} />}
      {isSignedIn && <ListItem size="medium" tone="danger" icon="trash2" title={translate('account.delete')} end={null} isExpanded={open === 'delete'} onPress={actions.toggleDelete} testId="delete-account-btn" />}
      {open === 'delete' && (
        <div className="p-4 space-y-3">
          <AppText text={translate('account.deleteText')} size="bodyLarge" weight="regular" color="ink" />
          {error && <ErrorText text={error} size="bodyLarge" />}
          <div className="flex gap-2">
            <Button look="raised" variant="danger" text={translate('account.deleteMine')} loading={isBusy} onPress={actions.removeAccount} />
            <Button look="raised" variant="outline" text={translate('account.keepMine')} disabled={isBusy} onPress={actions.keepAccount} />
          </div>
        </div>
      )}
    </ListGroup>
  );
}
