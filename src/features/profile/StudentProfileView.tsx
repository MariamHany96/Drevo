import { AppText, CountBadge, Icon, ListGroup, ListItem } from '@components/index';
import { PaymentHistoryWindow } from '@features/payments/PaymentHistoryWindow';
import { DrevoNotificationsOverlay } from '@features/notifications/NotificationsModalOrDrawer';
import { translate } from '@helpers/translate';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
import { EditProfileWindow } from './components/EditProfileWindow';
import { GuideWindow } from './components/GuideWindow';
import { HelpWindow } from './components/HelpWindow';
import { ProfileCard } from './components/ProfileCard';
import { ProfileHeader } from './components/ProfileHeader';
import { useProfile } from './hooks/useProfile';

export function StudentProfileView() {
  const profile = useProfile();
  const { summary, editor, openWindow, closeWindow, show } = profile;

  return (
    <div data-testid="student-profile-view" className="bg-canvas min-h-full pb-8 space-y-4">
      <ProfileHeader onSwitchLanguage={profile.switchLanguage} />

      <div className="-mt-10 px-5 max-w-lg mx-auto space-y-4 relative z-10">
        <ProfileCard summary={summary} onPress={editor.open} />
        {!profile.isInstalled && <PWAInstallButton variant="banner" />}
        <ListGroup>
          <ListItem size="large" icon="award" title={translate('profile.coach')} subtitle={summary.coach} numberOfLines={1} onPress={profile.openCoach} />
        </ListGroup>
        <ListGroup>
          <ListItem size="large" icon="creditCard" title={translate('profile.payments')} subtitle={<span className="tabular-nums">{translate('profile.paymentsText')}</span>} onPress={show('payments')} testId="profile-payments-btn" />
          <ListItem size="large" icon="bell" title={translate('profile.notifications')} subtitle={summary.notificationsText} onPress={show('notifications')} testId="profile-notifications-btn"
            end={<span className="flex items-center gap-2 shrink-0"><CountBadge count={summary.unread} /><Icon name="chevronForward" color="inkMuted" /></span>} />
          <ListItem size="large" icon="globe" title={translate('profile.language')} subtitle={translate('profile.languageName')} onPress={profile.switchLanguageFromRow} testId="profile-language-toggle"
            end={<AppText text={translate('profile.switchTo')} size="label" weight="bold" color="cobalt" lineHeight={22} />} />
        </ListGroup>
        <ListGroup>
          <ListItem size="large" icon="bookOpen" title={translate('profile.guide')} subtitle={translate('profile.guideText')} onPress={show('guide')} />
          <ListItem size="large" icon="helpCircle" title={translate('profile.help')} subtitle={translate('profile.helpText')} onPress={show('help')} />
        </ListGroup>
        <ListGroup>
          <ListItem size="large" icon="repeat" title={translate('profile.settings')} subtitle={translate('profile.settingsText')} numberOfLines={1} onPress={profile.openSettings} testId="profile-switch-mode-btn" />
          <ListItem size="large" tone="danger" icon="logOut" title={translate('profile.signOut')} end={null} onPress={profile.signOut} testId="profile-sign-out-btn" />
        </ListGroup>
      </div>

      <EditProfileWindow editor={editor} />
      {openWindow === 'payments' && <PaymentHistoryWindow onClose={closeWindow} />}
      <DrevoNotificationsOverlay isOpen={openWindow === 'notifications'} onClose={closeWindow} roleFilter="student" onOpenCoachOrSession={profile.openCoachFromNotification} />
      <HelpWindow isOpen={openWindow === 'help'} onClose={closeWindow} />
      <GuideWindow isOpen={openWindow === 'guide'} onClose={closeWindow} onReplay={profile.replayTour} />
    </div>
  );
}
