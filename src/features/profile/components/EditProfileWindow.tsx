import { Button, Chip, ErrorState, FormField, Modal, TextInput } from '@components/index';
import type { ProfileEditor } from '@core/client/useProfileEditor';
import { translate } from '@helpers/translate';

const LABEL = { labelSize: 'label', labelWeight: 'semibold', labelLineHeight: 22 } as const;

export function EditProfileWindow({ editor }: { editor: ProfileEditor }) {
  return (
    <Modal isOpen={editor.isOpen} onClose={editor.close} title={translate('profile.edit')} subtitle={translate('profile.editText')} icon="user" width="medium">
      <form onSubmit={(e) => { e.preventDefault(); void editor.save(); }} className="space-y-3.5">
        {editor.error && <ErrorState look="banner" message={editor.error} />}
        <TextInput look="profile" label={translate('profile.fullName')} value={editor.name} onChange={editor.changeName} required />
        <TextInput look="profile" label={translate('profile.phone')} value={editor.phone} onChange={editor.changePhone} keyboard="phone" direction="ltr" mono />
        <FormField label={translate('profile.gender')} {...LABEL}>
          <div className="grid grid-cols-2 gap-2.5">{(['male', 'female'] as const).map((g) => <Chip key={g} look="half" text={translate(`profile.${g}`)} selected={editor.gender === g} onPress={() => editor.changeGender(g)} />)}</div>
        </FormField>
        <FormField label={translate('profile.transmission')} {...LABEL}>
          <div className="grid grid-cols-2 gap-2.5">{(['automatic', 'manual'] as const).map((t) => <Chip key={t} look="half" text={translate(`profile.${t}`)} selected={editor.transmission === t} onPress={() => editor.changeTransmission(t)} />)}</div>
        </FormField>
        <FormField label={translate('profile.zones')} {...LABEL}>
          <div className="flex flex-wrap gap-1.5">{editor.areas.map((a) => <Chip key={a.key} look="pill" text={a.text} selected={a.isChosen} onPress={() => editor.toggleArea(a.value)} />)}</div>
        </FormField>
        <div className="flex items-center gap-2.5 pt-2">
          <Button look="raised" variant="secondary" size="large" fullWidth text={translate('profile.cancel')} onPress={editor.close} />
          <Button look="raised" submits size="large" fullWidth text={translate('profile.save')} loading={editor.isSaving} />
        </div>
      </form>
    </Modal>
  );
}
