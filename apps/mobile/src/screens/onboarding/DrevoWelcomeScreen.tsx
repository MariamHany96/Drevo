import { Dimensions, Image, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { DREVO_ASSETS } from '../../assets/drevoAssets';
import { AppText, Button, getTopSafeOffset, Link, ScreenContainer } from '../../components';
import { colors } from '../../core/utils/designTokens';
import { translate } from '../../helpers/translate';
import { useDirection } from '../../hooks/useDirection';
import { LanguageButton } from './components/LanguageButton';
import { useWelcome, type WelcomeActions } from './hooks/useWelcome';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const HERO_HEIGHT = Math.min(Math.max(Math.round(SCREEN_HEIGHT * 0.48), 330), 460);

/** Darkens the top of the photo for the logo, and fades its bottom into the page. */
const PhotoShade = () => (
  <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id="welcomeScrim" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor={colors.ink} stopOpacity="0.58" />
        <Stop offset="32%" stopColor={colors.ink} stopOpacity="0" />
        <Stop offset="62%" stopColor={colors.white} stopOpacity="0" />
        <Stop offset="100%" stopColor={colors.white} stopOpacity="1" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100" height="100" fill="url(#welcomeScrim)" />
  </Svg>
);

export const DrevoWelcomeScreen = (props: WelcomeActions) => {
  const { getStarted, openSignIn, browseAsGuest, openCentrePitch, openCentreSignIn } = useWelcome(props);
  const { row } = useDirection();
  return (
    <ScreenContainer background="white">
      <ScrollView style={styles.fill} contentContainerStyle={styles.scroll} bounces={false} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image source={DREVO_ASSETS.welcome} accessibilityLabel={translate('signIn.welcomePhoto')} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <PhotoShade />
          <View style={[styles.top, row, { top: getTopSafeOffset() + 8 }]}>
            <Image source={DREVO_ASSETS.logoWhite} accessibilityLabel="Drevo" style={styles.logo} resizeMode="contain" />
            <LanguageButton vibrate />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.words}>
            <AppText text={translate('signIn.welcomeTitle')} size="display" weight="extrabold" color="ink" headingLevel={1} />
            <AppText text={translate('signIn.welcomeText')} size="subtitle" lineHeight={24} color="inkSecondary" />
          </View>

          <View style={styles.actions}>
            <Button size="large" height={52} paddingX={20} textSize="subtitle" text={translate('signIn.getStarted')} fullWidth testId="welcome-get-started-btn" onPress={getStarted} />
            <Button size="large" height={52} paddingX={20} textSize="subtitle" variant="text" text={translate('signIn.haveAccount')} fullWidth testId="welcome-already-account-btn" onPress={openSignIn} />

            <View style={[row, styles.more, { gap: 10 }]}>
              <Link text={translate('signIn.welcomeGuest')} size="label" weight="semibold" color="inkMuted" paddingX={12} paddingY={8} testId="welcome-guest-btn" onPress={browseAsGuest} />
              {openCentrePitch ? <Button variant="dark" size="xsmall" height={36} radius="medium" paddingX={12} textSize="body" text={translate('signIn.centrePitch')} startIcon="presentation" iconColor="amberVivid" onPress={openCentrePitch} /> : null}
            </View>
            <View style={[row, styles.more, { gap: 8 }]}>
              <Button variant="muted" size="xsmall" height={34} radius="medium" paddingX={12} textSize="body" text={translate('signIn.centreSignIn')} startIcon="building2" iconColor="cobalt" testId="welcome-open-center-btn" onPress={openCentreSignIn} />
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between', backgroundColor: colors.white },
  hero: { width: '100%', height: HERO_HEIGHT, overflow: 'hidden', backgroundColor: colors.ink },
  top: { position: 'absolute', left: 24, right: 24, alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 110, height: 34 },
  body: { flex: 1, paddingHorizontal: 24, paddingBottom: 28, justifyContent: 'space-between' },
  words: { marginTop: -20, gap: 12 },
  actions: { paddingTop: 24, gap: 8 },
  more: { paddingTop: 4, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' },
});
