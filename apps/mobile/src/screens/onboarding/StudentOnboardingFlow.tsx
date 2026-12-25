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
  Car,
  Check,
  ChevronDown,
  Gauge,
  Globe,
  GraduationCap,
  MapPin,
  RotateCcw,
  Settings2,
  Smartphone,
  X,
} from 'lucide-react-native';
import { CobaltWaveHeader, getTopSafeOffset } from '../../components/CobaltWaveHeader';
import { DrevoLogo } from '../../components/DrevoLogo';
import { useApp } from '../../context/MobileAppContext';
import { ApiService } from '../../core/api/apiService';
import {
  CANONICAL_EGYPT_REGIONS,
  resolveAreaBilingualLabels,
} from '../../core/booking/areaMatcher';
import type { Gender, TransmissionType } from '../../core/types';
import {
  normalizeEgyptianMobile,
  toAsciiDigits,
  validateEgyptianPersonName,
  validateGenderValue,
  validateOtpCode,
  validateTransmissionValue,
} from '../../core/validation/egyptianValidation';
import { storageSet, triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface StudentOnboardingFlowProps {
  onComplete: () => void;
  onCancel?: () => void;
  onSwitchToInstructorFlow?: (data: { fullName: string; phone: string }) => void;
  onContinueAsGuest?: () => void;
}

type OnboardingStage = 'register' | 'otp' | 'setup' | 'ready';

const BEGINNER_PREDETERMINED_CURRICULUM = [
  'Session 1: Cockpit Orientation, Pedals & Quiet Street Control',
  'Session 2: Steering Precision, Lane Centering & Gentle Turns',
  'Session 3: 90-Degree Perpendicular & Angle Parking',
  'Session 4: Tight Parallel Parking Between Real Cars',
  'Session 5: Cairo Roundabouts, U-Turns & Right-of-Way',
  'Session 6: Flyover Bridges, Mall Basement Ramps & Incline Holds',
  'Session 7: Cairo Ring Road, Mehwar & High-Speed Merging',
  'Session 8: Heavy Traffic, Cairo Microbus Behavior & Defensive Tactics',
  'Session 9: Egyptian Moroor Test Simulation (S-Curve & Slalom Track)',
  'Session 10: Graduation Solo Mock Drive & Readiness Evaluation',
];

const BEGINNER_PREDETERMINED_CURRICULUM_AR = [
  'الحصة ١: ضبط المقصورة والدواسات والتحكم في الشوارع الهادئة',
  'الحصة ٢: دقة التوجيه والثبات في الحارة والمنعطفات الهادئة',
  'الحصة ٣: الركن العمودي ٩٠ درجة والركن المائل',
  'الحصة ٤: الركن الموازي الدقيق بين السيارات',
  'الحصة ٥: الميادين والدوران للخلف وأولوية المرور',
  'الحصة ٦: الكباري ومنازل الجراجات والتوقف على المطالع',
  'الحصة ٧: الطريق الدائري والمحور والاندماج على السرعات',
  'الحصة ٨: الزحام الشديد والقيادة الدفاعية الآمنة',
  'الحصة ٩: محاكاة اختبار المرور العملي (المناورة المتعرجة والقمع)',
  'الحصة ١٠: تقييم القيادة الفردية والجاهزية للتخرج',
];

export const StudentOnboardingFlow: React.FC<StudentOnboardingFlowProps> = ({
  onComplete,
  onCancel,
  onSwitchToInstructorFlow,
  onContinueAsGuest,
}) => {
  const {
    language,
    setLanguage,
    setStudentProfile,
    updateStudentGender,
    setShowBookingSuccessToast,
    setPackagePass,
    setActiveSession,
    setCenterRequests,
    saveAccountSession,
    setAuthScreen,
  } = useApp();
  const isRtl = language === 'ar';

  const [accountType, setAccountType] = useState<'student' | 'coach'>('student');
  const [stage, setStage] = useState<OnboardingStage>('register');

  const [fullName, setFullName] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [timerSeconds, setTimerSeconds] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [detectedCarrier, setDetectedCarrier] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'live_gateway' | 'sandbox' | ''>('');
  const [serverDispatchedOtp, setServerDispatchedOtp] = useState('');

  const otpInputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  const [gender, setGender] = useState<Gender | ''>('');
  const [priorExperience, setPriorExperience] = useState<'beginner' | 'some_practice'>('beginner');
  const [transmission, setTransmission] = useState<TransmissionType>('automatic');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([CANONICAL_EGYPT_REGIONS[0].en]);
  const [isAreaDropdownOpen, setIsAreaDropdownOpen] = useState(false);
  const [step2Error, setStep2Error] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);

  const [isSavingAccount, setIsSavingAccount] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (stage !== 'otp' || timerSeconds <= 0) {
      if (stage === 'otp' && timerSeconds === 0) setCanResend(true);
      return;
    }
    const id = setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [stage, timerSeconds]);

  const normalizedPhoneResult = normalizeEgyptianMobile(phoneDigits);
  const normalizedPhoneDisplay = normalizedPhoneResult.valid
    ? normalizedPhoneResult.e164
    : `+20 ${toAsciiDigits(phoneDigits).replace(/\D/g, '')}`;

  const handleSendStep1Otp = async () => {
    setStep1Error(null);
    const nameCheck = validateEgyptianPersonName(fullName, accountType);
    if (!nameCheck.valid) {
      setStep1Error(
        isRtl
          ? nameCheck.errorAr || 'يرجى إدخال اسم صحيح'
          : nameCheck.errorEn || 'Please enter a valid full name'
      );
      return;
    }

    const phoneCheck = normalizeEgyptianMobile(phoneDigits);
    if (!phoneCheck.valid) {
      setStep1Error(
        isRtl
          ? phoneCheck.errorAr || 'يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678)'
          : phoneCheck.errorEn || 'Please enter a valid Egyptian mobile number (e.g. 01012345678)'
      );
      return;
    }

    setIsSendingOtp(true);
    try {
      const res = await ApiService.sendSmsOtp(phoneCheck.e164, {
        intentRole: accountType,
        flow: 'register',
      });
      setIsSendingOtp(false);
      if (!res.success) {
        setStep1Error(
          isRtl
            ? res.errorAr || res.error || res.message || 'تعذر إرسال رسالة التحقق'
            : res.error || res.message || 'Could not dispatch SMS code'
        );
        return;
      }
      setFullName(nameCheck.value);
      setDetectedCarrier(res.carrier || phoneCheck.carrier || '');
      setDeliveryMode(res.deliveryMode || '');
      setServerDispatchedOtp(
        res.deliveryMode === 'sandbox' && res.testOtpCode ? res.testOtpCode : ''
      );
      setOtpDigits(['', '', '', '', '', '']);
      setTimerSeconds(45);
      setCanResend(false);
      setOtpError(null);
      setStage('otp');
    } catch (e: any) {
      setIsSendingOtp(false);
      setStep1Error(e?.message || 'SMS Gateway error');
    }
  };

  const handleOtpDigitChange = (index: number, val: string) => {
    const cleaned = toAsciiDigits(val).replace(/\D/g, '');
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, idx) => {
        if (idx < 6) next[idx] = c;
      });
      setOtpDigits(next);
      if (otpError) setOtpError(null);
      otpInputRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }
    const ch = cleaned.slice(-1);
    const next = [...otpDigits];
    next[index] = ch;
    setOtpDigits(next);
    if (otpError) setOtpError(null);
    if (ch && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const otpCheck = validateOtpCode(otpDigits.join(''));
    if (!otpCheck.valid) {
      setOtpError(
        isRtl
          ? otpCheck.errorAr || 'أدخل رمز التحقق المكون من ٦ أرقام'
          : otpCheck.errorEn || 'Enter the full 6-digit verification code'
      );
      return;
    }
    const phoneCheck = normalizeEgyptianMobile(phoneDigits);
    if (!phoneCheck.valid) {
      setOtpError(
        isRtl
          ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح'
          : phoneCheck.errorEn || 'Invalid mobile number'
      );
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError(null);
    try {
      const res = await ApiService.verifySmsOtp(phoneCheck.e164, otpCheck.value);
      setIsVerifyingOtp(false);
      if (res.success || res.verified) {
        triggerHaptic('success');
        if (accountType === 'coach' && onSwitchToInstructorFlow) {
          onSwitchToInstructorFlow({
            fullName: fullName.trim(),
            phone: phoneCheck.e164,
          });
        } else {
          setStage('setup');
        }
      } else {
        setOtpError(
          isRtl
            ? res.errorAr || res.error || 'رمز التحقق غير صحيح'
            : res.error || 'Invalid verification code'
        );
      }
    } catch (e: any) {
      setIsVerifyingOtp(false);
      setOtpError(
        e?.message || (isRtl ? 'تعذر التحقق من الرمز' : 'Verification failed')
      );
    }
  };

  const toggleAreaSelection = (areaEn: string) => {
    setSelectedAreas((prev) =>
      prev.includes(areaEn) ? prev.filter((item) => item !== areaEn) : [...prev, areaEn]
    );
    if (areaError) setAreaError(null);
  };

  const handleContinueFromSetup = () => {
    setStep2Error(null);
    setAreaError(null);
    const genderCheck = validateGenderValue(gender, true);
    if (!genderCheck.valid) {
      setStep2Error(
        isRtl
          ? 'يرجى تحديد النوع لتخصيص المدربين المناسبين لك'
          : 'Please pick an option so we match the right coaches'
      );
      return;
    }
    const transCheck = validateTransmissionValue(transmission, false);
    if (!transCheck.valid) {
      setStep2Error(
        isRtl
          ? transCheck.errorAr || 'اختر نوع ناقل الحركة'
          : transCheck.errorEn || 'Select transmission'
      );
      return;
    }
    const validAreas = selectedAreas.filter((a) =>
      CANONICAL_EGYPT_REGIONS.some((reg) => reg.en === a)
    );
    if (validAreas.length === 0) {
      setAreaError(
        isRtl
          ? 'يرجى اختيار منطقة تدريب مصرية واحدة على الأقل'
          : 'Please select at least one training area'
      );
      return;
    }
    setSaveError(null);
    setStage('ready');
  };

  const completeActivation = async () => {
    setSaveError(null);
    const nameCheck = validateEgyptianPersonName(fullName, 'student');
    if (!nameCheck.valid) {
      setSaveError(
        isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid full name'
      );
      return;
    }
    const phoneCheck = normalizeEgyptianMobile(phoneDigits);
    if (!phoneCheck.valid) {
      setSaveError(
        isRtl ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number'
      );
      return;
    }

    setIsSavingAccount(true);
    try {
      const resolvedGender: Gender = gender === 'female' ? 'female' : 'male';
      const activeAreas = selectedAreas.length > 0 ? selectedAreas : [CANONICAL_EGYPT_REGIONS[0].en];
      const areaLabels = resolveAreaBilingualLabels(activeAreas.join(', '));
      const areasEnList = activeAreas.map((a) => resolveAreaBilingualLabels(a).en);
      const areasArList = activeAreas.map((a) => resolveAreaBilingualLabels(a).ar);
      const goals =
        priorExperience === 'beginner'
          ? BEGINNER_PREDETERMINED_CURRICULUM
          : [
              'Cairo Ring Road & Highway Speed Confidence',
              'Tight Parallel & Mall Basement Parking',
              'Moroor License Test Readiness',
            ];
      const goalsAr =
        priorExperience === 'beginner'
          ? BEGINNER_PREDETERMINED_CURRICULUM_AR
          : [
              'الثقة على الطريق الدائري والسرعات العالية',
              'احتراف الركن الموازي ومواقف المولات',
              'الجاهزية الكاملة لاختبار رخصة المرور',
            ];

      const studentData = {
        id: `std-${Date.now()}`,
        name: nameCheck.value,
        phone: phoneCheck.e164,
        gender: resolvedGender,
        area: areaLabels.en,
        areaAr: areaLabels.ar,
        areas: areasEnList,
        areasAr: areasArList,
        transmission,
        goals,
        goalsAr,
        idVerified: true,
        onboarded: true,
        completedHours: 0,
        totalRequiredHours: 20,
      };

      const saveRes = await ApiService.saveStudentWithResult(studentData);
      if (!saveRes.success) {
        setSaveError(
          isRtl
            ? saveRes.errorAr || saveRes.error || 'تعذر حفظ الحساب. يرجى مراجعة البيانات.'
            : saveRes.error || 'Could not save account. Please check your inputs.'
        );
        return;
      }

      const savedStudent = { ...studentData, ...(saveRes.student || {}) };
      setStudentProfile((prev) => ({
        ...prev,
        ...savedStudent,
      }));
      updateStudentGender(resolvedGender);
      await saveAccountSession(savedStudent);
      await storageSet('drivemate_guest_browsing', '0');
      setCenterRequests([]);
      setPackagePass(null);
      setActiveSession(null);
      setAuthScreen(null);

      setShowBookingSuccessToast(
        isRtl
          ? `أهلاً بك يا ${savedStudent.name.split(' ')[0]}! تم تفعيل حسابك في دريفو بنجاح.`
          : 'Drevo account activated! You can now explore certified coaches.'
      );
      onComplete();
    } finally {
      setIsSavingAccount(false);
    }
  };

  const firstName = fullName.trim().split(/\s+/)[0] || (isRtl ? 'صديقنا' : 'Learner');
  const topOffset = getTopSafeOffset() + 10;

  // STAGE 1 & OTP: Cobalt Wave Header + Overlapping White Sheet
  if (stage === 'register' || stage === 'otp') {
    return (
      <KeyboardAvoidingView
        style={styles.canvasRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <CobaltWaveHeader variant="auth" isRtl={isRtl}>
            <View style={{ gap: 22 }}>
              <View style={[styles.authNavRow, rtlRow(isRtl)]}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => {
                    if (stage === 'otp') {
                      setStage('register');
                    } else if (onCancel) {
                      onCancel();
                    }
                  }}
                  style={styles.authBackBtn}
                >
                  <ArrowLeft size={22} color="#FFFFFF" style={rtlFlip(isRtl)} />
                </TouchableOpacity>

                <DrevoLogo variant="light" size="md" isRtl={isRtl} />

                <View style={{ flex: 1 }} />

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => setLanguage(language === 'en' ? 'ar' : 'en')}
                  style={[styles.authLangBtn, rtlRow(isRtl)]}
                >
                  <Globe size={18} color="#FFFFFF" />
                  <Text style={styles.authLangText}>
                    {language === 'en' ? 'عربي' : 'English'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ gap: 8, maxWidth: 300 }}>
                <Text style={[styles.authTitle, rtlText(isRtl)]}>
                  {stage === 'register'
                    ? isRtl
                      ? 'أنشئ حسابك'
                      : 'Create your account'
                    : isRtl
                    ? 'تأكيد رقم الموبايل'
                    : 'Verify your number'}
                </Text>
                <Text style={[styles.authSub, rtlText(isRtl)]}>
                  {stage === 'register'
                    ? isRtl
                      ? 'أدخل اسمك ورقم موبايلك للتحقق والمتابعة.'
                      : 'Enter your name and mobile number to verify and continue.'
                    : isRtl
                    ? `أدخل الكود المكوّن من ٦ أرقام المرسل إلى ${normalizedPhoneDisplay}`
                    : `Enter the 6-digit SMS code sent to ${normalizedPhoneDisplay}`}
                </Text>
              </View>
            </View>
          </CobaltWaveHeader>

          <View style={styles.overlapWrap}>
            <View style={[styles.formCard, DREVO_SHADOWS.card]}>
              {stage === 'register' ? (
                <View style={{ gap: 18 }}>
                  {/* Account Type Toggle above Full Name */}
                  <View style={{ gap: 8 }}>
                    <Text style={[styles.accountTypeLabel, rtlText(isRtl)]}>
                      {isRtl ? 'نوع الحساب' : 'Account type'}
                    </Text>
                    <View style={[styles.toggleGrid, rtlRow(isRtl)]}>
                      {(
                        [
                          { id: 'student' as const, en: 'Student', ar: 'متدرب', icon: 'student' },
                          { id: 'coach' as const, en: 'Coach', ar: 'مدرب (كابتن)', icon: 'coach' },
                        ] as const
                      ).map((opt) => {
                        const active = accountType === opt.id;
                        return (
                          <TouchableOpacity accessibilityRole="button"
                            key={opt.id}
                            activeOpacity={0.82}
                            onPress={() => {
                              triggerHaptic('light');
                              setAccountType(opt.id);
                              if (step1Error) setStep1Error(null);
                            }}
                            style={[
                              styles.toggleBtn,
                              rtlRow(isRtl),
                              active ? styles.toggleBtnActive : styles.toggleBtnIdle,
                            ]}
                          >
                            {opt.icon === 'student' ? (
                              <GraduationCap
                                size={16}
                                color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkSecondary}
                              />
                            ) : (
                              <Car
                                size={16}
                                color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkSecondary}
                              />
                            )}
                            <Text
                              style={[
                                styles.toggleText,
                                active && { color: DREVO_COLORS.cobalt },
                              ]}
                            >
                              {isRtl ? opt.ar : opt.en}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {step1Error ? (
                    <View style={[styles.errBanner, rtlRow(isRtl)]}>
                      <AlertCircle size={16} color={DREVO_COLORS.crimson} />
                      <Text style={[styles.errBannerText, rtlText(isRtl)]}>{step1Error}</Text>
                    </View>
                  ) : null}

                  <View>
                    <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                      {isRtl ? 'الاسم بالكامل' : 'Full name'}
                    </Text>
                    <TextInput
                      value={fullName}
                      onChangeText={(txt: string) => {
                        setFullName(txt);
                        if (step1Error) setStep1Error(null);
                      }}
                      placeholder={
                        accountType === 'coach'
                          ? isRtl
                            ? 'مثال: كابتن كريم منصور'
                            : 'e.g. Capt. Karim Mansour'
                          : isRtl
                          ? 'مثال: ليلى حسن'
                          : 'e.g. Laila Hassan'
                      }
                      placeholderTextColor="#5F658299"
                      style={[styles.textInput, rtlText(isRtl)]}
                    />
                  </View>

                  <View>
                    <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                      {isRtl ? 'رقم الموبايل' : 'Mobile number'}
                    </Text>
                    <View style={styles.phoneRow}>
                      <View style={styles.countryPill}>
                        <Text style={styles.countryEg}>EG</Text>
                        <Text style={styles.countryCode}>+20</Text>
                      </View>
                      <TextInput
                        value={phoneDigits}
                        onChangeText={(txt: string) => {
                          setPhoneDigits(toAsciiDigits(txt).replace(/\D/g, '').slice(0, 11));
                          if (step1Error) setStep1Error(null);
                        }}
                        keyboardType="phone-pad"
                        maxLength={11}
                        placeholder="010 1234 5678"
                        placeholderTextColor="#5F658299"
                        style={styles.phoneInput}
                      />
                    </View>
                  </View>

                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    disabled={isSendingOtp}
                    onPress={handleSendStep1Otp}
                    style={[
                      styles.primaryBtn,
                      DREVO_SHADOWS.button,
                      isSendingOtp && { opacity: 0.55 },
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>
                      {isSendingOtp
                        ? isRtl
                          ? 'جارٍ إرسال الرمز...'
                          : 'Sending code...'
                        : isRtl
                        ? 'متابعة'
                        : 'Continue'}
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.termsText}>
                    {isRtl
                      ? 'بالمتابعة أنت توافق على الشروط وسياسة الخصوصية.'
                      : 'By continuing you agree to the Terms and Privacy Policy.'}
                  </Text>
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
                            : 'A live SMS verification code was dispatched to your phone.'}
                        </Text>
                      </View>
                    </View>
                  ) : serverDispatchedOtp ? (
                    <View style={[styles.sandboxBanner, rtlRow(isRtl)]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sandboxCarrier, rtlText(isRtl)]}>
                          {detectedCarrier || (isRtl ? 'وضع التجربة (رسالة نصية)' : 'SMS Sandbox')}
                        </Text>
                        <Text style={[styles.sandboxText, rtlText(isRtl)]}>
                          {isRtl ? 'رمز التجربة: ' : 'Test OTP: '}
                          <Text style={{ color: DREVO_COLORS.amber, fontWeight: '800' }}>
                            {serverDispatchedOtp}
                          </Text>
                        </Text>
                      </View>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={() => {
                          const chars = serverDispatchedOtp.replace(/\D/g, '').slice(0, 6).split('');
                          while (chars.length < 6) chars.push('');
                          setOtpDigits(chars);
                          setOtpError(null);
                        }}
                        style={styles.useCodeBtn}
                      >
                        <Text style={styles.useCodeText}>
                          {isRtl ? 'تعبئة الرمز' : 'Use Code'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {otpError ? (
                    <View style={styles.otpErrBox}>
                      <Text style={styles.otpErrText}>{otpError}</Text>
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
                        onChangeText={(txt: string) => handleOtpDigitChange(idx, txt)}
                        onKeyPress={({ nativeEvent }: { nativeEvent: { key: string } }) => handleOtpKeyPress(idx, nativeEvent.key)}
                        keyboardType="number-pad"
                        maxLength={idx === 0 ? 6 : 1}
                        style={styles.otpBox}
                      />
                    ))}
                  </View>

                  <View style={{ alignItems: 'center' }}>
                    {canResend ? (
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={handleSendStep1Otp}
                        style={[styles.resendBtn, rtlRow(isRtl)]}
                      >
                        <RotateCcw size={16} color={DREVO_COLORS.cobalt} />
                        <Text style={styles.resendText}>
                          {isRtl ? 'أعد إرسال الكود' : 'Resend code'}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.timerText}>
                        {isRtl
                          ? `تقدر تعيد إرسال الكود بعد ${timerSeconds} ث`
                          : `You can resend the code in ${timerSeconds}s`}
                      </Text>
                    )}
                  </View>

                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    disabled={isVerifyingOtp}
                    onPress={handleVerifyOtp}
                    style={[
                      styles.primaryBtn,
                      DREVO_SHADOWS.button,
                      isVerifyingOtp && { opacity: 0.55 },
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>
                      {isVerifyingOtp
                        ? isRtl
                          ? 'جارٍ التحقق...'
                          : 'Verifying...'
                        : isRtl
                        ? 'تأكيد والمتابعة'
                        : 'Verify & continue'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {stage === 'register' && (
              <View style={styles.registerFooter}>
                <View style={[styles.signinPromptRow, rtlRow(isRtl)]}>
                  <Text style={styles.signinLead}>
                    {isRtl ? 'عندك حساب؟ ' : 'Already have an account? '}
                  </Text>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.75}
                    onPress={() => {
                      setAuthScreen('login');
                      if (onCancel) onCancel();
                    }}
                  >
                    <Text style={styles.signinLink}>
                      {isRtl ? 'سجّل الدخول' : 'Sign in'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {onContinueAsGuest ? (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.75}
                    onPress={onContinueAsGuest}
                    style={{ paddingVertical: 6, paddingHorizontal: 16 }}
                  >
                    <Text style={styles.guestLink}>
                      {isRtl ? 'تصفح كزائر' : 'Browse as a guest'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // STAGE 2: Step 2 of 2 — Your driving setup
  if (stage === 'setup') {
    return (
      <View style={styles.whiteRoot}>
        <View style={[styles.whiteHeader, rtlRow(isRtl), { paddingTop: topOffset }]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => setStage('otp')}
            style={styles.whiteBackBtn}
          >
            <ArrowLeft size={22} color={DREVO_COLORS.ink} style={rtlFlip(isRtl)} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.setupScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ gap: 6 }}>
            <Text style={[styles.setupTitle, rtlText(isRtl)]}>
              {isRtl ? 'تفضيلات التدريب' : 'Your driving setup'}
            </Text>
            <Text style={[styles.setupSub, rtlText(isRtl)]}>
              {isRtl
                ? 'بنستخدمها علشان نرشحلك المدربين المناسبين. تقدر تغيّرها بعدين من البروفايل.'
                : 'We use this to match you with coaches. You can change it later in Profile.'}
            </Text>
          </View>

          {/* Gender chips */}
          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'النوع' : 'Gender'}
            </Text>
            <View style={[styles.chipRow, rtlRow(isRtl)]}>
              {[
                { id: 'female' as const, en: 'Female', ar: 'أنثى' },
                { id: 'male' as const, en: 'Male', ar: 'ذكر' },
              ].map((g) => {
                const active = gender === g.id;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={g.id}
                    activeOpacity={0.82}
                    onPress={() => {
                      setGender(g.id);
                      if (step2Error) setStep2Error(null);
                    }}
                    style={[
                      styles.genderChip,
                      active ? styles.genderChipActive : styles.genderChipIdle,
                    ]}
                  >
                    <Text
                      style={[
                        styles.genderChipText,
                        active && { color: DREVO_COLORS.cobalt },
                      ]}
                    >
                      {isRtl ? g.ar : g.en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {step2Error ? (
              <Text style={[styles.inlineErr, rtlText(isRtl)]}>{step2Error}</Text>
            ) : null}
            <Text style={[styles.helperCaption, rtlText(isRtl)]}>
              {isRtl
                ? 'علشان تقدر تختار مدربة أو مدرب.'
                : 'Lets you filter for a female or male coach.'}
            </Text>
          </View>

          {/* Experience cards */}
          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'الخبرة' : 'Experience'}
            </Text>
            {[
              {
                id: 'beginner' as const,
                titleEn: 'Beginner',
                titleAr: 'مبتدئ',
                descEn: 'I have never driven, or only a little',
                descAr: 'ما سقتش قبل كده أو سقت قليل',
              },
              {
                id: 'some_practice' as const,
                titleEn: 'Some practice',
                titleAr: 'عندي تجربة بسيطة',
                descEn: 'I can move the car but need structure',
                descAr: 'بعرف أحرك العربية ومحتاج تدريب منظم',
              },
            ].map((exp) => {
              const active = priorExperience === exp.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={exp.id}
                  activeOpacity={0.82}
                  onPress={() => setPriorExperience(exp.id)}
                  style={[
                    styles.expCard,
                    rtlRow(isRtl),
                    active ? styles.expCardActive : styles.expCardIdle,
                  ]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={[
                        styles.expTitle,
                        rtlText(isRtl),
                        active && { color: DREVO_COLORS.cobalt },
                      ]}
                    >
                      {isRtl ? exp.titleAr : exp.titleEn}
                    </Text>
                    <Text
                      style={[
                        styles.expDesc,
                        rtlText(isRtl),
                        active && { color: 'rgba(0,68,252,0.82)' },
                      ]}
                    >
                      {isRtl ? exp.descAr : exp.descEn}
                    </Text>
                  </View>
                  {active ? (
                    <View style={styles.checkPill}>
                      <Check size={15} color="#FFFFFF" strokeWidth={2.5} />
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Transmission selector */}
          <View style={{ gap: 10 }}>
            <View style={[styles.transHeaderRow, rtlRow(isRtl)]}>
              <Text style={styles.sectionLabel}>
                {isRtl ? 'ناقل الحركة (نوع السيارة)' : 'Transmission'}
              </Text>
              <Text style={styles.keyPrefTag}>
                {isRtl ? 'أساسي للتدريب' : 'KEY PREFERENCE'}
              </Text>
            </View>
            {[
              {
                id: 'automatic' as const,
                en: 'Automatic',
                ar: 'أوتوماتيك',
                descEn: 'Smooth city driving — ideal for most modern cars',
                descAr: 'قيادة سلسة ومريحة — مناسبة لمعظم السيارات الحديثة',
              },
              {
                id: 'manual' as const,
                en: 'Manual',
                ar: 'مانيوال',
                descEn: 'Full clutch & gear control — qualifies for all licenses',
                descAr: 'تحكم كامل بالفتيس والدبرياج — تؤهلك لكل الرخص',
              },
            ].map((tr) => {
              const active = transmission === tr.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={tr.id}
                  activeOpacity={0.82}
                  onPress={() => setTransmission(tr.id)}
                  style={[
                    styles.transCard,
                    rtlRow(isRtl),
                    active ? styles.transCardActive : styles.transCardIdle,
                    active && DREVO_SHADOWS.cardSubtle,
                  ]}
                >
                  <View
                    style={[
                      styles.transIconBox,
                      active && { borderColor: 'rgba(0,68,252,0.25)' },
                    ]}
                  >
                    {tr.id === 'automatic' ? (
                      <Gauge
                        size={20}
                        color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkSecondary}
                      />
                    ) : (
                      <Settings2
                        size={20}
                        color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkSecondary}
                      />
                    )}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={[
                        styles.transTitle,
                        rtlText(isRtl),
                        active && { color: DREVO_COLORS.cobalt },
                      ]}
                    >
                      {isRtl ? tr.ar : tr.en}
                    </Text>
                    <Text
                      style={[
                        styles.transDesc,
                        rtlText(isRtl),
                        active && { color: 'rgba(0,68,252,0.85)' },
                      ]}
                    >
                      {isRtl ? tr.descAr : tr.descEn}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.radioCircle,
                      active && {
                        backgroundColor: DREVO_COLORS.cobalt,
                        borderColor: DREVO_COLORS.cobalt,
                      },
                    ]}
                  >
                    {active && <Check size={14} color="#FFFFFF" strokeWidth={2.6} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Multi-selection Training Area Dropdown */}
          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'مناطق التدريب' : 'Training areas'}
            </Text>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setIsAreaDropdownOpen((prev) => !prev)}
              style={[
                styles.dropdownTrigger,
                rtlRow(isRtl),
                isAreaDropdownOpen && { borderColor: DREVO_COLORS.cobalt },
                areaError ? { borderColor: DREVO_COLORS.crimson } : undefined,
              ]}
            >
              <View style={[styles.selectedTagsWrap, rtlRow(isRtl)]}>
                {selectedAreas.length === 0 ? (
                  <View style={[styles.placeholderRow, rtlRow(isRtl)]}>
                    <MapPin size={16} color={DREVO_COLORS.inkMuted} />
                    <Text style={styles.placeholderText}>
                      {isRtl ? 'اختر منطقة أو أكثر للتدريب' : 'Select one or more training areas'}
                    </Text>
                  </View>
                ) : (
                  selectedAreas.map((areaEn) => {
                    const reg = CANONICAL_EGYPT_REGIONS.find((r) => r.en === areaEn);
                    return (
                      <View key={areaEn} style={[styles.areaTag, rtlRow(isRtl)]}>
                        <Text style={styles.areaTagText}>
                          {reg ? (isRtl ? reg.ar : reg.en) : areaEn}
                        </Text>
                        <TouchableOpacity accessibilityRole="button"
                          onPress={() => toggleAreaSelection(areaEn)}
                          style={styles.areaTagClose}
                        >
                          <X size={12} color={DREVO_COLORS.cobalt} />
                        </TouchableOpacity>
                      </View>
                    );
                  })
                )}
              </View>
              <ChevronDown
                size={20}
                color={isAreaDropdownOpen ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
              />
            </TouchableOpacity>

            {isAreaDropdownOpen && (
              <View style={[styles.dropdownMenu, DREVO_SHADOWS.card]}>
                {CANONICAL_EGYPT_REGIONS.map((reg) => {
                  const active = selectedAreas.includes(reg.en);
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={reg.key}
                      activeOpacity={0.8}
                      onPress={() => {
                        toggleAreaSelection(reg.en);
                        setIsAreaDropdownOpen(false);
                      }}
                      style={[
                        styles.dropdownItem,
                        rtlRow(isRtl),
                        active && styles.dropdownItemActive,
                      ]}
                    >
                      <View style={[styles.dropdownItemLeft, rtlRow(isRtl)]}>
                        <MapPin
                          size={16}
                          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
                        />
                        <Text
                          style={[
                            styles.dropdownItemText,
                            active && { color: DREVO_COLORS.cobalt },
                          ]}
                        >
                          {isRtl ? reg.ar : reg.en}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.checkSquare,
                          active && {
                            backgroundColor: DREVO_COLORS.cobalt,
                            borderColor: DREVO_COLORS.cobalt,
                          },
                        ]}
                      >
                        {active && <Check size={14} color="#FFFFFF" strokeWidth={2.6} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {areaError ? (
              <Text style={[styles.inlineErr, rtlText(isRtl)]}>{areaError}</Text>
            ) : null}
            <Text style={[styles.helperCaption, rtlText(isRtl)]}>
              {isRtl
                ? 'يمكنك اختيار أكثر من منطقة لعرض كل المدربين المتاحين حولك.'
                : 'Select multiple areas to discover coaches covering all your zones.'}
            </Text>
          </View>
        </ScrollView>

        <View style={styles.whiteFooter}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={handleContinueFromSetup}
            style={[styles.primaryBtn, DREVO_SHADOWS.button]}
          >
            <Text style={styles.primaryBtnText}>{isRtl ? 'متابعة' : 'Continue'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // STAGE 3: Ready screen (96px Green Check + Go to Home)
  return (
    <View style={styles.readyRoot}>
      <View style={styles.readyCenter}>
        <View style={styles.readyCircle}>
          <Check size={48} color={DREVO_COLORS.emerald} strokeWidth={2.4} />
        </View>
        <Text style={[styles.readyTitle, rtlText(isRtl)]}>
          {isRtl ? `كله جاهز يا ${firstName}` : `You're all set, ${firstName}`}
        </Text>
        <Text style={[styles.readySub, rtlText(isRtl)]}>
          {isRtl
            ? 'حسابك جاهز الآن. يمكنك تصفح المدربين المعتمدين وحجز حصتك الأولى بضمان بنكي كامل.'
            : 'Your account is ready. You can explore coaches, videos and exams from Home and choose a coach when you are ready.'}
        </Text>
      </View>

      <View style={styles.readyFooter}>
        {saveError ? (
          <View style={[styles.errBanner, rtlRow(isRtl)]}>
            <AlertCircle size={16} color={DREVO_COLORS.crimson} />
            <Text style={[styles.errBannerText, rtlText(isRtl)]}>{saveError}</Text>
          </View>
        ) : null}
        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.85}
          disabled={isSavingAccount}
          onPress={completeActivation}
          style={[
            styles.primaryBtn,
            DREVO_SHADOWS.button,
            isSavingAccount && { opacity: 0.55 },
          ]}
        >
          <Text style={styles.primaryBtnText}>
            {isSavingAccount
              ? isRtl
                ? 'جارٍ إعداد حسابك...'
                : 'Setting up your account...'
              : isRtl
              ? 'اذهب للرئيسية'
              : 'Go to Home'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  canvasRoot: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  authNavRow: {
    alignItems: 'center',
    gap: 12,
  },
  authBackBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authLangBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    gap: 6,
  },
  authLangText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  authTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#FFFFFF',
  },
  authSub: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: '#DCE4FF',
  },
  overlapWrap: {
    flex: 1,
    marginTop: -64,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    zIndex: 4,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: DREVO_RADII.cardLg,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 24,
  },
  accountTypeLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  toggleGrid: {
    gap: 8,
  },
  toggleBtn: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  toggleBtnActive: {
    backgroundColor: '#DBEAFE',
    borderColor: DREVO_COLORS.cobalt,
  },
  toggleBtnIdle: {
    backgroundColor: DREVO_COLORS.canvas,
    borderColor: DREVO_COLORS.border,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  errBanner: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F5C2BE',
    alignItems: 'center',
    gap: 8,
  },
  errBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    marginBottom: 6,
  },
  textInput: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    fontSize: 16,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryPill: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countryEg: {
    fontSize: 14,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  countryCode: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  phoneInput: {
    flex: 1,
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 14,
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
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  termsText: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
    paddingTop: 2,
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
  otpErrBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F5C2BE',
  },
  otpErrText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
    textAlign: 'center',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  otpBox: {
    width: 44,
    height: 56,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  resendBtn: {
    height: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  resendText: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  registerFooter: {
    paddingTop: 24,
    alignItems: 'center',
    gap: 8,
  },
  signinPromptRow: {
    alignItems: 'center',
  },
  signinLead: {
    fontSize: 15,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  signinLink: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  guestLink: {
    fontSize: 14,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  whiteRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  whiteHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 12,
  },
  whiteBackBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 20,
  },
  setupTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: DREVO_COLORS.ink,
  },
  setupSub: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  chipRow: {
    flexWrap: 'wrap',
    gap: 8,
  },
  genderChip: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderChipActive: {
    backgroundColor: '#DBEAFE',
    borderColor: DREVO_COLORS.cobalt,
  },
  genderChipIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.borderStrong,
  },
  genderChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  inlineErr: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  helperCaption: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  expCard: {
    minHeight: 62,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    gap: 12,
  },
  expCardActive: {
    backgroundColor: '#DBEAFE',
    borderColor: DREVO_COLORS.cobalt,
  },
  expCardIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.border,
  },
  expTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  expDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  checkPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  keyPrefTag: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  transCard: {
    minHeight: 72,
    padding: 16,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    gap: 14,
  },
  transCardActive: {
    backgroundColor: '#DBEAFE',
    borderColor: DREVO_COLORS.cobalt,
  },
  transCardIdle: {
    backgroundColor: '#F8FAFC',
    borderColor: '#D8DEEA',
  },
  transIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  transDesc: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    lineHeight: 17,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTrigger: {
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectedTagsWrap: {
    flex: 1,
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  placeholderRow: {
    alignItems: 'center',
    gap: 6,
  },
  placeholderText: {
    fontSize: 14,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  areaTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 4,
  },
  areaTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  areaTagClose: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownMenu: {
    marginTop: 4,
    padding: 8,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    gap: 4,
  },
  dropdownItem: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dropdownItemActive: {
    backgroundColor: '#DBEAFE',
    borderColor: DREVO_COLORS.cobalt,
  },
  dropdownItemLeft: {
    alignItems: 'center',
    gap: 8,
  },
  dropdownItemText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  checkSquare: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  readyRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
  },
  readyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  readyCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  readySub: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    maxWidth: 310,
  },
  readyFooter: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 12,
  },
});
