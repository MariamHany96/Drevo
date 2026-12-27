import { AppText, Button, Modal } from '@components/index';
import { GUIDE_STEPS } from '@core/data/profileHelp';
import { translate } from '@helpers/translate';

export function GuideWindow({ isOpen, onClose, onReplay }: { isOpen: boolean; onClose: () => void; onReplay: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={translate('profile.guideTitle')} subtitle={translate('profile.guideSubtitle')} icon="bookOpen" width="medium">
      <div className="space-y-2.5">
        {GUIDE_STEPS.map((s) => (
          <div key={s.number} className="p-3 rounded-medium bg-canvas border border-border flex gap-3">
            <AppText text={s.number} weight="extrabold" color="cobalt" mono />
            <div className="space-y-0.5">
              <AppText text={translate(s.title)} weight="extrabold" color="ink" />
              <AppText text={translate(s.text)} size="caption" weight="regular" color="inkMuted" lineHeight={15.125} />
            </div>
          </div>
        ))}
        <Button look="raised" size="large" fullWidth text={translate('profile.replay')} onPress={onReplay} />
      </div>
    </Modal>
  );
}
