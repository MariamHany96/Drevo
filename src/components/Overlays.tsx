import type { AlertProps, ModalProps } from '@core/types/components';
import { Modal as Window } from '@shared/ui';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';

const WIDTH = { small: 'sm', medium: 'md', large: 'lg' } as const;

/** A window in the middle of the page, or a sheet from the bottom on phones. It keeps the focus and closes with Escape. */
export function Modal({ isOpen, onClose, title, subtitle, icon, iconSize, width = 'large', footer, children, testId }: ModalProps) {
  return <Window isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle} icon={icon && <Icon name={icon} size={iconSize} />} maxWidth={WIDTH[width]} footer={footer} testId={testId}>{children}</Window>;
}
/** The same as Modal on the web, where it is already a sheet on small screens. */
export const BottomSheet = Modal;

export function Alert({ isOpen, title, message, confirmText, onConfirm, cancelText, onCancel, danger }: AlertProps) {
  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title} footer={
      <div className="flex gap-2">
        {cancelText && <Button text={cancelText} variant="outline" fullWidth onPress={onCancel} />}
        <Button text={confirmText} variant={danger ? 'danger' : 'primary'} fullWidth onPress={onConfirm} />
      </div>}>
      <AppText text={message} size="bodyLarge" color="inkSecondary" />
    </Modal>
  );
}
