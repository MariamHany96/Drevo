import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, Chip, ErrorState, Icon } from '../../../components';
import type { BookingChat } from '../../../core/client/useBookingChat';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

/** Sends a well-known place, or where the person is now. */
export function PlacesBar({ chat }: { chat: BookingChat }) {
  const { row } = useDirection();
  return (
    <View style={styles.bar}>
      <View style={[row, styles.top]}>
        <View style={[row, styles.label]}><Icon name="building2" size="tiny" color="cobalt" /><AppText text={translate('chat.places')} size="micro" weight="bold" color="inkMuted" /></View>
        <Button variant="soft" size="xsmall" radius="badge" iconSize={13} startIcon="navigation" disabled={chat.isLocating} disabledOpacity={60} text={translate(chat.isLocating ? 'chat.locating' : 'chat.shareGps')} onPress={chat.sendOwnPlace} />
      </View>
      {chat.isGpsRefused ? <ErrorState look="compact" message={translate('chat.gpsRefusedMobile')} /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={[row, styles.places]}>
        {chat.places.map((place) => <Chip key={place.name} look="suggestion" size="medium" icon="mapPin" iconColor="crimson" text={place.name} onPress={place.send} />)}
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.canvas, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 6 },
  top: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { flex: 1, minWidth: 0, alignItems: 'center', gap: 4 },
  /** A little higher than it looks, so the small buttons also react just above and below. */
  scroll: { marginTop: -6, marginBottom: -4 },
  places: { gap: 6, paddingTop: 6, paddingBottom: 6 },
});
