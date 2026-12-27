import { View } from 'react-native';
import { AppText, BottomSheet, Button } from '../../components';
import { translate } from '../../helpers/translate';
import { AccountActions } from './AccountActions';
import { AccountCard } from './components/AccountCard';
import { PersonCard } from './components/PersonCard';
import { PushCard } from './components/PushCard';
import { useAccountSheet } from './hooks/useAccountSheet';

/** The account window: who is signed in, new accounts, notifications, reports and signing out. */
export function AccountSwitcherSheet({ isOpen, onClose, onOpenPitchDemo }: { isOpen: boolean; onClose: () => void; onOpenPitchDemo?: () => void }) {
  const account = useAccountSheet(onClose);

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={translate('account.title')} subtitle={account.subtitle}>
      <PersonCard name={account.name} phone={account.phone} isVerified={account.isVerified} />

      {/* One phone number has one kind of account, so this choice is only for people who are signed out. */}
      {!account.isSignedIn ? (
        <View style={{ gap: 8 }}>
          <AppText text={translate('account.create').toUpperCase()} size="caption" weight="bold" color="inkMuted" />
          <AccountCard icon="graduationCap" title={translate('account.studentApp')} text={translate('account.studentAppText')} onPress={account.startStudent} />
          <AccountCard icon="car" title={translate('account.coachApp')} text={translate('account.coachAppText')} onPress={account.startCoach} />
        </View>
      ) : null}
      {!account.isSignedIn ? <Button look="raised" variant="secondary" fullWidth text={translate('account.haveAccount')} startIcon="userPlus" onPress={account.openSignIn} /> : null}

      {onOpenPitchDemo ? <AccountCard look="dark" icon="presentation" title={translate('account.demoTitleMobile')} text={translate('account.demoTextMobile')} badge={translate('account.open')} onPress={() => { onClose(); onOpenPitchDemo(); }} /> : null}
      {account.isSignedIn ? <PushCard push={account.push} /> : null}
      <AccountActions />
      {account.isSignedIn ? <Button look="raised" variant="secondary" size="small" fullWidth text={translate('account.signOut')} startIcon="logOut" iconSize={15} onPress={account.signOut} /> : null}
    </BottomSheet>
  );
}
