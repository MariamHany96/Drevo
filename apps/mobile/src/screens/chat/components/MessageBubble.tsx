import { StyleSheet, View } from 'react-native';
import { AppText, Icon, Link } from '../../../components';
import type { ChatMessage } from '../../../core/client/useBookingChat';
import { colors, radius } from '../../../core/utils/designTokens';
import { seeThrough } from '../../../helpers/seeThrough';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { DREVO_SHADOWS } from '../../../theme/drevoTheme';

/** One message: blue and on the far side when it is the reader's own. */
export function MessageBubble({ message: { isMine, sender, time, text, isRead, place, pin } }: { message: ChatMessage }) {
  const { isRtl, row } = useDirection();
  return (
    <View style={{ width: '100%', alignItems: isMine === isRtl ? 'flex-start' : 'flex-end' }}>
      <View style={[styles.bubble, isMine ? styles.mine : styles.theirs]}>
        <View style={[row, styles.top, { borderBottomColor: isMine ? seeThrough('white', 16) : seeThrough('ink', 8) }]}>
          <AppText text={sender} size="micro" weight="bold" color={isMine ? 'white' : 'inkSecondary'} opacity={isMine ? 90 : undefined} direction="content" />
          <AppText text={time} size="micro" weight="regular" color={isMine ? 'white' : 'inkMuted'} opacity={isMine ? 80 : undefined} direction="content" mono />
        </View>
        {place ? (
          <View style={[row, styles.place, isMine ? styles.onBlue : styles.placeTheirs]}>
            <Icon name="mapPin" size="small" color={isMine ? 'white' : 'crimson'} /><View style={{ flex: 1 }}><AppText text={place} size="caption" weight="bold" color={isMine ? 'white' : 'emeraldBright'} direction="content" /></View>
          </View>
        ) : null}
        {pin ? (
          <View style={[styles.pin, isMine ? styles.onBlue : styles.pinTheirs]}>
            <View style={[row, styles.pinTitle]}><Icon name="navigation" size={13} color={isMine ? 'white' : 'cobalt'} /><AppText text={translate('chat.pin')} size="caption" weight="bold" color={isMine ? 'white' : 'cobalt'} direction="content" /></View>
            <AppText text={<>{pin.lat}, {pin.lng}</>} size="caption" weight="regular" color={isMine ? 'white' : 'cobalt'} direction="content" mono />
            <Link url={pin.url} text={translate('chat.openMap')} size="caption" color={isMine ? 'white' : 'cobalt'} underline />
          </View>
        ) : null}
        <AppText text={text} weight="regular" color={isMine ? 'white' : 'ink'} lineHeight={18} />
        {isMine ? <View style={{ alignItems: 'flex-end' }}><Icon name={isRead ? 'checkCheck' : 'check'} size="tiny" color="mint" label={translate(isRead ? 'chat.read' : 'chat.delivered')} /></View> : null}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  bubble: { maxWidth: '85%', borderRadius: radius.tile, padding: 12, gap: 6, ...DREVO_SHADOWS.soft },
  mine: { backgroundColor: colors.cobalt },
  theirs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  top: { alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 4, borderBottomWidth: 1 },
  onBlue: { backgroundColor: seeThrough('white', 16) },
  place: { padding: 8, borderRadius: radius.inner, alignItems: 'center', gap: 6 },
  placeTheirs: { backgroundColor: colors.emeraldSoftAlt, borderWidth: 1, borderColor: colors.emeraldBorder },
  pin: { padding: 10, borderRadius: radius.inner, gap: 4 },
  pinTheirs: { backgroundColor: colors.cobaltSoft, borderWidth: 1, borderColor: colors.cobaltBorder },
  pinTitle: { alignItems: 'center', gap: 6 },
});
