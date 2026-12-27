import { View } from 'react-native';
import { AppText, CobaltWaveHeader, DrevoLogo, IconButton } from '../../../components';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { LanguageButton } from './LanguageButton';

/** The blue header of the sign-in screens: back, logo, language, and what this step is about. */
export function AuthHeader({ title, text, onBack, textWidth = 310 }: { title: string; text: string; onBack: () => void; textWidth?: number }) {
  const { isRtl, row } = useDirection();
  return (
    <CobaltWaveHeader variant="auth" isRtl={isRtl}>
      <View style={{ gap: 22 }}>
        <View style={[row, { alignItems: 'center', gap: 12 }]}>
          <IconButton icon="arrowBack" iconSize={22} variant="glass" accessibilityLabel={translate('common.back')} onPress={onBack} />
          <DrevoLogo variant="light" size="md" isRtl={isRtl} />
          <View style={{ flex: 1 }} />
          <LanguageButton />
        </View>
        <View style={{ gap: 8, maxWidth: textWidth }}>
          <AppText text={title} size="heading" weight="extrabold" color="white" headingLevel={1} />
          <AppText text={text} size="bodyXLarge" lineHeight={22} color="onCobalt" />
        </View>
      </View>
    </CobaltWaveHeader>
  );
}
