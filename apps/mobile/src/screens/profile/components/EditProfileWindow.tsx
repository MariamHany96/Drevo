import { View } from 'react-native';
import { BottomSheet, Button, Chip, ErrorState, FormField, TextInput } from '../../../components';
import type { ProfileEditor } from '../../../core/client/useProfileEditor';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

const LABEL = { labelSize: 'label', labelWeight: 'semibold', labelGap: 6 } as const;

export function EditProfileWindow({ editor }: { editor: ProfileEditor }) {
  const { row } = useDirection();
  return (
    <BottomSheet isOpen={editor.isOpen} onClose={editor.close} title={translate('profile.edit')} subtitle={translate('profile.editText')}>
      {editor.error ? <ErrorState look="banner" message={editor.error} /> : null}
      <TextInput label={translate('profile.fullName')} value={editor.name} onChange={editor.changeName} placeholder={translate('profile.fullName')} />
      <TextInput label={translate('profile.phone')} value={editor.phone} onChange={editor.changePhone} keyboard="phone" placeholder={translate('profile.phoneExample')} direction="ltr" />
      <FormField label={translate('profile.gender')} {...LABEL}>
        <View style={[row, { gap: 10 }]}>{(['male', 'female'] as const).map((g) => <Chip key={g} look="half" text={translate(`profile.${g}`)} selected={editor.gender === g} onPress={() => editor.changeGender(g)} />)}</View>
      </FormField>
      <FormField label={translate('profile.transmission')} {...LABEL}>
        <View style={[row, { gap: 10 }]}>{(['automatic', 'manual'] as const).map((t) => <Chip key={t} look="half" text={translate(`profile.${t}`)} selected={editor.transmission === t} onPress={() => editor.changeTransmission(t)} />)}</View>
      </FormField>
      <FormField label={translate('profile.zones')} {...LABEL}>
        <View style={[row, { flexWrap: 'wrap', gap: 6 }]}>{editor.areas.map((a) => <Chip key={a.key} look="pill" text={a.text} selected={a.isChosen} onPress={() => editor.toggleArea(a.value)} />)}</View>
      </FormField>
      <View style={[row, { gap: 10, paddingTop: 6 }]}>
        <View style={{ flex: 1 }}><Button look="raised" variant="secondary" size="large" fullWidth text={translate('profile.cancel')} onPress={editor.close} /></View>
        <View style={{ flex: 1 }}><Button look="raised" size="large" fullWidth text={translate('profile.save')} loading={editor.isSaving} onPress={() => void editor.save()} /></View>
      </View>
    </BottomSheet>
  );
}
