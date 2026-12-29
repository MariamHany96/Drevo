import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { DREVO_COLORS, DREVO_RADII, DREVO_SHADOWS, rtlRow, rtlText } from '../theme/drevoTheme';
import { translate } from '../helpers/translate';

interface DrevoModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  isRtl?: boolean;
  children: React.ReactNode;
  fullHeight?: boolean;
  dark?: boolean;
}

export const DrevoModal: React.FC<DrevoModalProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  headerRight,
  footer,
  isRtl = false,
  children,
  fullHeight = false,
  dark = false,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable accessibilityRole="button" style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            fullHeight ? styles.sheetFull : styles.sheetMax,
            dark ? styles.sheetDark : styles.sheetLight,
          ]}
        >
          <View style={[styles.dragPill, dark && { backgroundColor: 'rgba(255,255,255,0.22)' }]} />

          {(title || subtitle || headerRight) && (
            <View
              style={[
                styles.header,
                rtlRow(isRtl),
                dark && { borderBottomColor: 'rgba(255,255,255,0.12)' },
              ]}
            >
              <View style={styles.headerTextWrap}>
                {title ? (
                  <Text
                    style={[
                      styles.title,
                      rtlText(isRtl),
                      dark && { color: '#FFFFFF' },
                    ]}
                  >
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text
                    style={[
                      styles.subtitle,
                      rtlText(isRtl),
                      dark && { color: 'rgba(255,255,255,0.68)' },
                    ]}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <View style={[styles.headerActions, rtlRow(isRtl)]}>
                {headerRight}
                <TouchableOpacity accessibilityRole="button"
                  onPress={onClose}
                  activeOpacity={0.75}
                  style={[
                    styles.closeBtn,
                    dark && { backgroundColor: 'rgba(255,255,255,0.14)' },
                  ]}
                  accessibilityLabel={translate('common.close')}
                >
                  <X size={18} color={dark ? '#FFFFFF' : DREVO_COLORS.inkMuted} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>

          {footer ? (
            <View
              style={[
                styles.footer,
                dark && { borderTopColor: 'rgba(255,255,255,0.12)' },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 18, 48, 0.56)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: DREVO_RADII.sheetTop,
    borderTopRightRadius: DREVO_RADII.sheetTop,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 28 : 18,
    overflow: 'hidden',
    ...DREVO_SHADOWS.card,
  },
  sheetLight: {
    backgroundColor: DREVO_COLORS.surface,
    borderTopWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  sheetDark: {
    backgroundColor: DREVO_COLORS.reelsBg,
  },
  sheetMax: {
    maxHeight: '92%',
  },
  sheetFull: {
    height: '92%',
  },
  dragPill: {
    width: 40,
    height: 4,
    borderRadius: 99,
    backgroundColor: '#D9DDE8',
    alignSelf: 'center',
    marginBottom: 8,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  headerActions: {
    alignItems: 'center',
    gap: 8,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 14,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
});
