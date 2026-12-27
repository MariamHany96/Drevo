import { View } from 'react-native';
import type { AlertProps, ModalProps } from '../core/types/components';
import { useDirection } from '../hooks/useDirection';
import { AppText } from './AppText';
import { Button } from './Button';
import { DrevoModal } from './DrevoModal';

/** On phones every window is a sheet from the bottom. */
export function BottomSheet({ isOpen, onClose, title, subtitle, headerEnd, footer, children }: ModalProps) {
  const { isRtl } = useDirection();
  return <DrevoModal visible={isOpen} onClose={onClose} title={title} subtitle={subtitle} headerRight={headerEnd} footer={footer} isRtl={isRtl}>{children}</DrevoModal>;
}
export const Modal = BottomSheet;

export function Alert({ isOpen, title, message, confirmText, onConfirm, cancelText, onCancel, danger }: AlertProps) {
  return (
    <BottomSheet isOpen={isOpen} onClose={onCancel} title={title} footer={
      <View style={{ gap: 8 }}>
        <Button text={confirmText} variant={danger ? 'danger' : 'primary'} fullWidth onPress={onConfirm} />
        {cancelText ? <Button text={cancelText} variant="outline" fullWidth onPress={onCancel} /> : null}
      </View>}>
      <AppText text={message} size="bodyLarge" color="inkSecondary" lineHeight={20} />
    </BottomSheet>
  );
}
