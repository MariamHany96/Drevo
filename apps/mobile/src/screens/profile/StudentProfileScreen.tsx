import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, CountBadge, Icon, ListGroup, ListItem, ScreenContainer, Switch } from '../../components';
import { translate } from '../../helpers/translate';
import { useDirection } from '../../hooks/useDirection';
import { PaymentHistoryWindow } from '../payments/PaymentHistoryWindow';
import { NotificationsSheet } from '../notifications/NotificationsSheet';
import { EditProfileWindow } from './components/EditProfileWindow';
import { GuideWindow } from './components/GuideWindow';
import { HelpWindow } from './components/HelpWindow';
import { ProfileCard } from './components/ProfileCard';
import { ProfileHeader } from './components/ProfileHeader';
import { useProfile } from './hooks/useProfile';

export function StudentProfileScreen() {
  const profile = useProfile();
  const { row } = useDirection();
  const { summary, editor, openWindow, closeWindow, show } = profile;

  return (
    <ScreenContainer>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <ProfileHeader onSwitchLanguage={profile.switchLanguage} />

        <View style={styles.body}>
          <ProfileCard summary={summary} onPress={editor.open} />
          <ListGroup>
            <ListItem size="large" icon="award" title={translate('profile.coach')} subtitle={summary.coach} numberOfLines={1} onPress={profile.openCoach} />
          </ListGroup>
          <ListGroup>
            <ListItem size="large" icon="creditCard" title={translate('profile.payments')} subtitle={translate('profile.paymentsText')} numberOfLines={1} onPress={show('payments')} />
            <ListItem size="large" icon="bell" title={translate('profile.notifications')} subtitle={summary.notificationsText} numberOfLines={1} onPress={show('notifications')}
              end={<View style={[row, { alignItems: 'center', gap: 8 }]}><CountBadge count={summary.unread} /><Icon name="chevronForward" color="inkMuted" /></View>} />
            <ListItem size="large" icon="globe" title={translate('profile.language')} subtitle={translate('profile.languageName')} onPress={profile.switchLanguage}
              end={<AppText text={translate('profile.switchTo')} size="label" weight="bold" color="cobalt" direction="content" />} />
          </ListGroup>
          <ListGroup>
            <ListItem size="large" icon="scanFace" title={translate('profile.lock')} subtitle={translate(profile.isLocked ? 'profile.lockOn' : 'profile.lockOff')}
              end={<Switch size="large" label={translate('profile.lock')} value={profile.isLocked} onChange={profile.toggleLock} />} />
            <ListItem size="large" icon="bookOpen" title={translate('profile.guide')} subtitle={translate('profile.guideText')} onPress={show('guide')} />
            <ListItem size="large" icon="helpCircle" title={translate('profile.help')} subtitle={translate('profile.helpText')} onPress={show('help')} />
          </ListGroup>
          <ListGroup>
            <ListItem size="large" icon="repeat" title={translate('profile.settings')} subtitle={translate('profile.settingsText')} numberOfLines={1} onPress={profile.openSettings} />
            <ListItem size="large" tone="danger" icon="logOut" title={translate('profile.signOut')} end={null} onPress={profile.signOut} />
          </ListGroup>
        </View>
      </ScrollView>

      <EditProfileWindow editor={editor} />
      {openWindow === 'payments' ? <PaymentHistoryWindow onClose={closeWindow} /> : null}
      <NotificationsSheet isOpen={openWindow === 'notifications'} onClose={closeWindow} onOpenItem={profile.openCoachFromNotification} />
      <HelpWindow isOpen={openWindow === 'help'} onClose={closeWindow} />
      <GuideWindow isOpen={openWindow === 'guide'} onClose={closeWindow} onReplay={profile.replayTour} />
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({ body: { marginTop: -40, paddingHorizontal: 20, gap: 16, zIndex: 10 } });
