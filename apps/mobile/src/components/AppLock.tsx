import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { ScanFace } from 'lucide-react-native';
import { useApp } from '../context/MobileAppContext';
import { authenticateWithBiometrics } from '../services/biometrics';
import { DREVO_COLORS, rtlText } from '../theme/drevoTheme';
import { DrevoButton } from './UiControls';

const RELOCK_AFTER_MS = 5 * 60_000;

/** Covers a signed-in account until the phone's owner unlocks it. It never signs anyone in. */
export const AppLock: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accountKind, faceIdEnabledPhone, isRtl, signOutUser } = useApp();
  const needsLock = accountKind !== 'guest' && Boolean(faceIdEnabledPhone);
  const [unlocked, setUnlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const leftAt = useRef(0);
  const asking = useRef(false);

  const unlock = async () => {
    if (asking.current) return;
    asking.current = true;
    setFailed(false);
    const r = await authenticateWithBiometrics(isRtl ? 'افتح تطبيق دريفو' : 'Unlock Drevo');
    asking.current = false;
    if (r.success) setUnlocked(true);
    else setFailed(true);
  };
  useEffect(() => { if (needsLock && !unlocked) void unlock(); }, [needsLock, unlocked]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // The next account on this phone starts locked again.
    if (accountKind === 'guest') setUnlocked(false);
  }, [accountKind]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt.current = Date.now();
      else if (state === 'active' && leftAt.current && Date.now() - leftAt.current > RELOCK_AFTER_MS) { leftAt.current = 0; setUnlocked(false); }
    });
    return () => sub.remove();
  }, []);

  if (!needsLock || unlocked) return <>{children}</>;
  return (
    <View style={styles.root}>
      <ScanFace size={56} color={DREVO_COLORS.cobalt} />
      <Text style={[styles.title, rtlText(isRtl)]}>{isRtl ? 'التطبيق مقفل' : 'Drevo is locked'}</Text>
      {failed ? <Text style={[styles.sub, rtlText(isRtl)]}>{isRtl ? 'لم يتم التحقق. حاول مرة أخرى.' : 'We could not verify you. Try again.'}</Text> : null}
      <DrevoButton fullWidth isRtl={isRtl} onPress={() => void unlock()}>{isRtl ? 'فتح التطبيق' : 'Unlock'}</DrevoButton>
      <DrevoButton fullWidth variant="ghost" isRtl={isRtl} onPress={() => void signOutUser()}>{isRtl ? 'تسجيل الخروج' : 'Sign out'}</DrevoButton>
    </View>
  );
};
const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32, backgroundColor: DREVO_COLORS.canvas },
  title: { fontSize: 20, fontWeight: '800', color: DREVO_COLORS.ink },
  sub: { fontSize: 14, color: DREVO_COLORS.crimson },
});
