import { View } from 'react-native';
import { AppText, Button, CobaltWaveHeader, DrevoLogo } from '../../../components';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

/** The blue top of the profile. The card below lies over its edge. */
export function ProfileHeader({ onSwitchLanguage }: { onSwitchLanguage: () => void }) {
  const { isRtl, row } = useDirection();
  return (
    <CobaltWaveHeader variant="hero" paddingBottom={56} isRtl={isRtl}>
      <View style={{ gap: 12 }}>
        <View style={[row, { alignItems: 'center', justifyContent: 'space-between', gap: 8 }]}>
          <DrevoLogo variant="light" size="xs" />
          <Button variant="glassSoft" size="xsmall" height={36} radius="full" textSize="body" paddingX={14} text={translate('profile.otherLanguage')} onPress={onSwitchLanguage} />
        </View>
        <View style={{ gap: 2 }}>
          <AppText text={translate('profile.title')} size="heading" weight="extrabold" color="white" headingLevel={1} />
          <AppText text={translate('profile.text')} size="bodyLarge" color="onCobalt" lineHeight={20} />
        </View>
      </View>
    </CobaltWaveHeader>
  );
}
