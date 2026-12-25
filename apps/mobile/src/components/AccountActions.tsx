import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FileText, Flag, Trash2 } from 'lucide-react-native';
import { ApiService } from '../core/api/apiService';
import { PRIVACY_URL, TERMS_URL } from '../core/config';
import { useApp } from '../context/MobileAppContext';
import { openExternalUrl } from '../services/nativeBridge';
import { DREVO_COLORS, rtlText } from '../theme/drevoTheme';
import { DrevoButton, TextInputField } from './UiControls';

/** Report a problem, read the terms and delete the account. Both app stores require a way to delete an account in the app. */
export const AccountActions: React.FC = () => {
  const { isRtl, accountKind, deleteAccount, setShowBookingSuccessToast } = useApp();
  const [open, setOpen] = useState<'report' | 'delete' | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = (ar: string, en: string) => (isRtl ? ar : en);
  const show = (next: 'report' | 'delete') => { setError(''); setOpen(open === next ? null : next); };
  const run = async (action: () => Promise<{ success: boolean; error?: string; errorAr?: string }>, done: string) => {
    setBusy(true);
    setError('');
    const r = await action();
    setBusy(false);
    if (!r.success) { setError((isRtl ? r.errorAr : r.error) || t('لم يتم الإرسال. حاول مرة أخرى.', 'Not sent. Try again.')); return; }
    setOpen(null);
    setReason('');
    setShowBookingSuccessToast(done);
  };
  const signedIn = accountKind === 'student' || accountKind === 'instructor';
  return (
    <View style={styles.root}>
      {signedIn ? <DrevoButton variant="outline" fullWidth isRtl={isRtl} onPress={() => show('report')} leftIcon={<Flag size={15} color={DREVO_COLORS.cobalt} />}>{t('الإبلاغ عن مشكلة', 'Report a problem')}</DrevoButton> : null}
      {open === 'report' ? (
        <View style={styles.box}>
          <TextInputField label={t('ماذا حدث؟', 'What happened?')} value={reason} onChangeText={setReason} multiline numberOfLines={4} isRtl={isRtl} />
          {error ? <Text style={[styles.error, rtlText(isRtl)]}>{error}</Text> : null}
          <DrevoButton fullWidth loading={busy} isRtl={isRtl} onPress={() => (reason.trim().length >= 5 ? void run(() => ApiService.sendReport(reason.trim()), t('وصلنا بلاغك وسنراجعه.', 'We received your report and will review it.')) : setError(t('اكتب ما حدث.', 'Write what happened.')))}>{t('إرسال البلاغ', 'Send report')}</DrevoButton>
        </View>
      ) : null}
      {TERMS_URL ? <DrevoButton variant="outline" fullWidth isRtl={isRtl} onPress={() => void openExternalUrl(TERMS_URL)} leftIcon={<FileText size={15} color={DREVO_COLORS.cobalt} />}>{t('شروط الاستخدام', 'Terms of use')}</DrevoButton> : null}
      {PRIVACY_URL ? <DrevoButton variant="outline" fullWidth isRtl={isRtl} onPress={() => void openExternalUrl(PRIVACY_URL)} leftIcon={<FileText size={15} color={DREVO_COLORS.cobalt} />}>{t('سياسة الخصوصية', 'Privacy policy')}</DrevoButton> : null}
      {signedIn ? <DrevoButton variant="outline" fullWidth isRtl={isRtl} onPress={() => show('delete')} style={{ borderColor: DREVO_COLORS.crimsonBorder }} leftIcon={<Trash2 size={15} color={DREVO_COLORS.crimson} />}>{t('حذف الحساب', 'Delete account')}</DrevoButton> : null}
      {open === 'delete' ? (
        <View style={styles.box}>
          <Text style={[styles.text, rtlText(isRtl)]}>{t('سنحذف اسمك ورقمك وصورك نهائياً. نحتفظ بسجلات الدفع بدون بياناتك الشخصية. لا يمكن التراجع عن الحذف.', 'We permanently remove your name, number and photos. Payment records stay without your personal details. This cannot be undone.')}</Text>
          {error ? <Text style={[styles.error, rtlText(isRtl)]}>{error}</Text> : null}
          <DrevoButton variant="danger" fullWidth loading={busy} isRtl={isRtl} onPress={() => void run(deleteAccount, t('تم حذف حسابك.', 'Your account was deleted.'))}>{t('حذف حسابي', 'Delete my account')}</DrevoButton>
          <DrevoButton variant="outline" fullWidth disabled={busy} isRtl={isRtl} onPress={() => setOpen(null)}>{t('الاحتفاظ بالحساب', 'Keep my account')}</DrevoButton>
        </View>
      ) : null}
    </View>
  );
};
const styles = StyleSheet.create({
  root: { gap: 8 },
  box: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: DREVO_COLORS.canvas, borderWidth: 1, borderColor: DREVO_COLORS.border },
  text: { fontSize: 13, lineHeight: 20, color: DREVO_COLORS.ink },
  error: { fontSize: 13, color: DREVO_COLORS.crimson },
});
