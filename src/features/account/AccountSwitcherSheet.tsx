import { AppText, Button, Modal } from '@components/index';
import { PREVIEW_FEATURES } from '@core/config';
import { translate } from '@helpers/translate';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
import { AccountActions } from './AccountActions';
import { AccountCard } from './components/AccountCard';
import { PersonCard } from './components/PersonCard';
import { PushCard } from './components/PushCard';
import { useAccountSheet } from './hooks/useAccountSheet';

/** The account window: who is signed in, new accounts, notifications, reports and signing out. */
export function AccountSwitcherSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const account = useAccountSheet(onClose);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={translate('account.title')} subtitle={account.subtitle} width="medium">
      <div className="space-y-4">
        <PersonCard name={account.name} phone={account.phone} isVerified={account.isVerified} />

        {/* One phone number has one kind of account, so this choice is only for people who are signed out. */}
        {!account.isSignedIn && (
          <div className="space-y-2">
            <span className="block uppercase"><AppText text={translate('account.create')} size="caption" weight="bold" color="inkMuted" tracking="wide" lineHeight={22} /></span>
            <AccountCard icon="graduationCap" title={translate('account.studentApp')} text={translate('account.studentAppText')} onPress={account.startStudent} testId="role-btn-student" />
            <AccountCard icon="car" title={translate('account.coachApp')} text={translate('account.coachAppText')} onPress={account.startCoach} testId="role-btn-instructor" />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {!account.isSignedIn && <Button look="raised" variant="secondary" fullWidth text={translate('account.haveAccount')} startIcon="userPlus" iconColor="cobalt" onPress={account.openSignIn} testId="open-sign-in-btn" />}
          {!account.isInstalled && <div className="flex items-center justify-center"><PWAInstallButton /></div>}
        </div>

        {PREVIEW_FEATURES && <AccountCard look="dark" icon="presentation" title={translate('account.demoTitle')} text={translate('account.demoText')} badge={translate('account.open')} onPress={account.openDemo} testId="open-center-pitch-demo-btn" />}
        {account.isSignedIn && <PushCard push={account.push} />}
        <AccountActions />
        {account.isSignedIn && <Button look="raised" variant="secondary" size="small" fullWidth text={translate('account.signOut')} startIcon="logOut" iconColor="cobalt" onPress={account.signOut} testId="sign-out-btn" />}
      </div>
    </Modal>
  );
}
