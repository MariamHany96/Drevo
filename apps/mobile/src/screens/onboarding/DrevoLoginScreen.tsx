import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Globe,
  RotateCcw,
  Send,
  Smartphone,
  UserPlus,
} from 'lucide-react-native';
import { CobaltWaveHeader } from '../../components/CobaltWaveHeader';
import { DrevoLogo } from '../../components/DrevoLogo';
import { useApp } from '../../context/MobileAppContext';
import { ApiService } from '../../core/api/apiService';
import {
  normalizeEgyptianMobile,
  toAsciiDigits,
  validateOtpCode,
} from '../../core/validation/egyptianValidation';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface DrevoLoginScreenProps {
  onBack: () => void;
  onCreateNewAccount: () => void;
  onContinueAsGuest: () => void;
  onSuccess: (role: 'student' | 'instructor') => void;
}

export const DrevoLoginScreen: React.FC<DrevoLoginScreenProps> = ({
  onBack,
  onCreateNewAccount,
  onContinueAsGuest,
  onSuccess,
}) => {
  const {
    language,
    setLanguage,
    isRtl,
    loginStudentByPhone,
    loginInstructorByPhone,
  } = useApp();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [timerSeconds, setTimerSeconds] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notFoundPrompt, setNotFoundPrompt] = useState(false);
  const [detectedCarrier, setDetectedCarrier] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'live_gateway' | 'sandbox' | ''>('');
  const [serverOtp, setServerOtp] = useState('');

  const otpInputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  useEffect(() => {
    if (step !== 'otp' || timerSeconds <= 0) {
      if (step === 'otp' && timerSeconds === 0) setCanResend(true);
      return;
    }
    const id = setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [step, timerSeconds]);

  const handleSendOtp = async (overrideDigits?: string) => {
    const phoneCheck = normalizeEgyptianMobile(overrideDigits ?? phoneNumber);
    if (!phoneCheck.valid) {
      setErrorMsg(
        isRtl
          ? phoneCheck.errorAr || 'يرجى إدخال رقم هاتف محمول مصري صحيح'
          : phoneCheck.errorEn || 'Please enter a valid Egyptian mobile number (e.g. 01012345678)'
      );
      return;
    }

    setErrorMsg(null);
    setNotFoundPrompt(false);
    setIsSending(true);
    try {
      const res = await ApiService.sendSmsOtp(phoneCheck.e164, { flow: 'login' });
      setIsSending(false);
      if (!res.success) {
        setErrorMsg(
          isRtl
            ? res.errorAr || res.error || res.message || 'تعذر إرسال رمز التحقق'
            : res.error || res.message || 'Could not dispatch verification SMS'
        );
        return;
      }
      setStep('otp');
      setTimerSeconds(45);
      setCanResend(false);
      setDetectedCarrier(res.carrier || phoneCheck.carrier || '');
      setDeliveryMode(res.deliveryMode || '');
      setServerOtp(res.deliveryMode === 'sandbox' && res.testOtpCode ? res.testOtpCode : '');
      setOtpDigits(['', '', '', '', '', '']);
    } catch (e: any) {
      setIsSending(false);
      setErrorMsg(e?.message || (isRtl ? 'حدث خطأ في خدمة الرسائل' : 'SMS Gateway error'));
    }
  };

  const handleDigitChange = (index: number, val: string) => {
    const cleaned = toAsciiDigits(val).replace(/\D/g, '');
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, idx) => {
        if (idx < 6) next[idx] = c;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }
    const ch = cleaned.slice(-1);
    const next = [...otpDigits];
    next[index] = ch;
    setOtpDigits(next);
    if (ch && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyAndSignIn = async () => {
    const otpCheck = validateOtpCode(otpDigits.join(''));
    if (!otpCheck.valid) {
      setErrorMsg(
        isRtl
          ? otpCheck.errorAr || 'أدخل رمز التحقق المكون من ٦ أرقام'
          : otpCheck.errorEn || 'Enter the full 6-digit verification code'
      );
      return;
    }

    const phoneCheck = normalizeEgyptianMobile(phoneNumber);
    if (!phoneCheck.valid) {
      setErrorMsg(
        isRtl
          ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح'
          : phoneCheck.errorEn || 'Invalid Egyptian mobile number'
      );
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);
    setNotFoundPrompt(false);

    try {
      const otpRes = await ApiService.verifySmsOtp(phoneCheck.e164, otpCheck.value);
      if (!otpRes.success && !otpRes.verified) {
        setIsVerifying(false);
        setErrorMsg(
          isRtl
            ? otpRes.errorAr || otpRes.error || 'رمز التحقق غير صحيح'
            : otpRes.error || 'Invalid verification code'
        );
        return;
      }

      const studentRes = await loginStudentByPhone(phoneCheck.e164);
      if (studentRes.success) {
        setIsVerifying(false);
        triggerHaptic('success');
        onSuccess('student');
        return;
      }

      const coachRes = await loginInstructorByPhone(phoneCheck.e164);
      setIsVerifying(false);
      if (coachRes.success) {
        triggerHaptic('success');
        onSuccess('instructor');
        return;
      }

      setNotFoundPrompt(true);
      setErrorMsg(
        isRtl
          ? 'لا يوجد حساب دريفو مسجل بهذا الرقم بعد. يمكنك إنشاء حساب جديد الآن.'
          : 'No Drevo account matches this phone number yet. You can create a new account now.'
      );
    } catch (e: any) {
      setIsVerifying(false);
      setErrorMsg(e?.message || (isRtl ? 'فشل تسجيل الدخول' : 'Login failed'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <CobaltWaveHeader variant="auth" isRtl={isRtl}>
          <View style={styles.headerInner}>
            <View style={[styles.navRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={step === 'otp' ? () => setStep('phone') : onBack}
                style={styles.backBtn}
              >
                <ArrowLeft size={22} color="#FFFFFF" style={rtlFlip(isRtl)} />
              </TouchableOpacity>

              <DrevoLogo variant="light" size="md" isRtl={isRtl} />

              <View style={{ flex: 1 }} />

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => setLanguage(language === 'en' ? 'ar' : 'en')}
                style={[styles.langBtn, rtlRow(isRtl)]}
              >
                <Globe size={18} color="#FFFFFF" />
                <Text style={styles.langBtnText}>
                  {language === 'en' ? 'عربي' : 'English'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.heroTextWrap}>
              <Text style={[styles.heroTitle, rtlText(isRtl)]}>
                {step === 'phone'
                  ? isRtl
                    ? 'أهلاً بعودتك'
                    : 'Welcome back'
                  : isRtl
                  ? 'تأكيد رقم الموبايل'
                  : 'Verify your number'}
              </Text>
              <Text style={[styles.heroSub, rtlText(isRtl)]}>
                {step === 'phone'
                  ? isRtl
                    ? 'سجّل دخولك برقم موبايلك، وهنبعتلك كود من ٦ أرقام.'
                    : 'Sign in with your mobile number. We will text you a 6-digit code.'
                  : isRtl
                  ? `تم إرسال الكود المكوّن من ٦ أرقام إلى +20 ${phoneNumber}`
                  : `We dispatched a 6-digit SMS code to +20 ${phoneNumber}`}
              </Text>
            </View>
          </View>
        </CobaltWaveHeader>

        {/* Overlapping Form Sheet (-mt-16) */}
        <View style={styles.body}>
          <View style={[styles.card, DREVO_SHADOWS.card]}>
            {errorMsg ? (
              <View style={styles.errorBox}>
                <View style={[styles.errorRow, rtlRow(isRtl)]}>
                  <AlertCircle size={16} color={DREVO_COLORS.crimson} style={{ marginTop: 2 }} />
                  <Text style={[styles.errorText, rtlText(isRtl)]}>{errorMsg}</Text>
                </View>
                {notFoundPrompt ? (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.82}
                    onPress={onCreateNewAccount}
                    style={[styles.createFromErrorBtn, rtlRow(isRtl)]}
                  >
                    <UserPlus size={14} color={DREVO_COLORS.crimson} />
                    <Text style={styles.createFromErrorText}>
                      {isRtl ? 'إنشاء حساب دريفو جديد الآن' : 'Create a new Drevo account'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            {step === 'phone' ? (
              <View style={{ gap: 16 }}>
                <View>
                  <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                    {isRtl ? 'رقم الموبايل' : 'Mobile number'}
                  </Text>
                  <View style={styles.phoneRow}>
                    <View style={styles.countryBadge}>
                      <Text style={styles.countryEg}>EG</Text>
                      <Text style={styles.countryCode}>+20</Text>
                    </View>
                    <TextInput
                      value={phoneNumber}
                      onChangeText={(txt: string) => {
                        setPhoneNumber(toAsciiDigits(txt).replace(/\D/g, '').slice(0, 11));
                        if (errorMsg) setErrorMsg(null);
                      }}
                      keyboardType="phone-pad"
                      maxLength={11}
                      placeholder="01012345678"
                      placeholderTextColor="#5F658299"
                      style={styles.phoneInput}
                    />
                  </View>
                </View>

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  disabled={isSending}
                  onPress={() => handleSendOtp()}
                  style={[
                    styles.primaryBtn,
                    rtlRow(isRtl),
                    DREVO_SHADOWS.button,
                    isSending && { opacity: 0.55 },
                  ]}
                >
                  <Send size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {isSending
                      ? isRtl
                        ? 'جارٍ إرسال الرمز...'
                        : 'Sending code...'
                      : isRtl
                      ? 'إرسال رمز الدخول (رسالة نصية)'
                      : 'Send login code'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ gap: 16 }}>
                {deliveryMode === 'live_gateway' ? (
                  <View style={[styles.liveBanner, rtlRow(isRtl)]}>
                    <Smartphone size={16} color="#FFFFFF" />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.bannerTitle, rtlText(isRtl)]}>
                        {detectedCarrier || (isRtl ? 'شبكة المحمول' : 'Mobile Carrier')} ·{' '}
                        {isRtl ? 'رسالة فورية' : 'LIVE SMS'}
                      </Text>
                      <Text style={[styles.bannerSub, rtlText(isRtl)]}>
                        {isRtl
                          ? 'تم إرسال رسالة نصية برمز التحقق إلى هاتفك.'
                          : 'A live SMS verification code was sent to your phone.'}
                      </Text>
                    </View>
                  </View>
                ) : serverOtp ? (
                  <View style={[styles.sandboxBanner, rtlRow(isRtl)]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sandboxCarrier, rtlText(isRtl)]}>
                        {detectedCarrier || (isRtl ? 'وضع التجربة (رسالة نصية)' : 'SMS Sandbox')}
                      </Text>
                      <Text style={[styles.sandboxText, rtlText(isRtl)]}>
                        {isRtl ? 'رمز التجربة: ' : 'Test OTP: '}
                        <Text style={{ color: DREVO_COLORS.amber, fontWeight: '800' }}>
                          {serverOtp}
                        </Text>
                      </Text>
                    </View>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.8}
                      onPress={() => {
                        const chars = serverOtp.replace(/\D/g, '').slice(0, 6).split('');
                        while (chars.length < 6) chars.push('');
                        setOtpDigits(chars);
                        setErrorMsg(null);
                      }}
                      style={styles.useCodeBtn}
                    >
                      <Text style={styles.useCodeText}>
                        {isRtl ? 'تعبئة الرمز' : 'Use Code'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                <View style={styles.otpRow}>
                  {otpDigits.map((digit, idx) => (
                    <TextInput
                      key={idx}
                      ref={(el: any) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      value={digit}
                      onChangeText={(txt: string) => handleDigitChange(idx, txt)}
                      onKeyPress={({ nativeEvent }: { nativeEvent: { key: string } }) => handleKeyPress(idx, nativeEvent.key)}
                      keyboardType="number-pad"
                      maxLength={idx === 0 ? 6 : 1}
                      style={styles.otpBox}
                    />
                  ))}
                </View>

                <View style={[styles.otpMetaRow, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.75}
                    onPress={() => setStep('phone')}
                  >
                    <Text style={styles.changeNumText}>
                      {isRtl ? 'تغيير الرقم' : 'Change number'}
                    </Text>
                  </TouchableOpacity>
                  {canResend ? (
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.8}
                      onPress={() => handleSendOtp()}
                      style={[styles.resendBtn, rtlRow(isRtl)]}
                    >
                      <RotateCcw size={14} color={DREVO_COLORS.cobalt} />
                      <Text style={styles.resendText}>
                        {isRtl ? 'إعادة الإرسال' : 'Resend code'}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.timerText}>
                      {isRtl
                        ? `إعادة الإرسال بعد ${timerSeconds} ث`
                        : `Resend in ${timerSeconds}s`}
                    </Text>
                  )}
                </View>

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  disabled={isVerifying}
                  onPress={handleVerifyAndSignIn}
                  style={[
                    styles.primaryBtn,
                    rtlRow(isRtl),
                    DREVO_SHADOWS.button,
                    isVerifying && { opacity: 0.55 },
                  ]}
                >
                  <CheckCircle2 size={18} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {isVerifying
                      ? isRtl
                        ? 'جارٍ الدخول...'
                        : 'Signing in...'
                      : isRtl
                      ? 'تأكيد ودخول الحساب'
                      : 'Verify & Sign in'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Footer links */}
          <View style={styles.footer}>
            <View style={[styles.signupRow, rtlRow(isRtl)]}>
              <Text style={styles.signupLead}>
                {isRtl ? 'جديد على دريفو؟ ' : 'New to Drevo? '}
              </Text>
              <TouchableOpacity accessibilityRole="button" activeOpacity={0.75} onPress={onCreateNewAccount}>
                <Text style={styles.signupAction}>
                  {isRtl ? 'أنشئ حساب' : 'Create an account'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.75}
              onPress={onContinueAsGuest}
              style={styles.guestBtn}
            >
              <Text style={styles.guestText}>
                {isRtl ? 'تصفح كزائر' : 'Browse as a guest'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  headerInner: {
    gap: 22,
  },
  navRow: {
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    gap: 6,
  },
  langBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroTextWrap: {
    gap: 8,
    maxWidth: 310,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: '#DCE4FF',
  },
  body: {
    flex: 1,
    marginTop: -64,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    zIndex: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: DREVO_RADII.cardLg,
    padding: 24,
    gap: 18,
  },
  errorBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F5C2BE',
    gap: 8,
  },
  errorRow: {
    alignItems: 'flex-start',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
    lineHeight: 17,
  },
  createFromErrorBtn: {
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(180,35,24,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  createFromErrorText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
  },
  fieldLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    marginBottom: 8,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryBadge: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countryEg: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  countryCode: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  phoneInput: {
    flex: 1,
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    fontSize: 16,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
    textAlign: 'left',
  },
  primaryBtn: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  faceIdBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  faceIdBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  liveBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.emerald,
    alignItems: 'flex-start',
    gap: 10,
  },
  bannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  sandboxBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sandboxCarrier: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.65)',
  },
  sandboxText: {
    fontSize: 12,
    color: '#FFFFFF',
    marginTop: 2,
  },
  useCodeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.amber,
  },
  useCodeText: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  otpBox: {
    width: 45,
    height: 56,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
  },
  otpMetaRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeNumText: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
    textDecorationLine: 'underline',
  },
  resendBtn: {
    alignItems: 'center',
    gap: 4,
  },
  resendText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  timerText: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
  },
  footer: {
    paddingTop: 24,
    alignItems: 'center',
    gap: 10,
  },
  signupRow: {
    alignItems: 'center',
  },
  signupLead: {
    fontSize: 15,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  signupAction: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  guestBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  guestText: {
    fontSize: 14,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
});
