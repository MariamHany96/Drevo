import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { TransmissionType, Gender } from '@core/types';
import { ApiService } from '@core/api/apiService';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import {
  normalizeEgyptianMobile,
  toAsciiDigits,
  validateEgyptianPersonName,
  validateGenderValue,
  validateOtpCode,
  validateTransmissionValue,
} from '@core/validation/egyptianValidation';
import { DrevoLogo } from '@shared/ui';
import { storageSet, triggerHaptic } from '@platform/nativeBridge';
import markWhiteImg from '@assets/drevo/markWhite.png';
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
} from 'lucide-react';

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
    saveAccountSession,
    setAuthScreen,
  } = useApp();
  const isRtl = language === 'ar';

  const [accountType, setAccountType] = useState<'student' | 'coach'>('student');
  const [stage, setStage] = useState<OnboardingStage>('register');

  // Step 1 of 2: Name & Phone + OTP Verification
  const [fullName, setFullName] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // OTP state
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [timerSeconds, setTimerSeconds] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [detectedCarrier, setDetectedCarrier] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'live_gateway' | 'sandbox' | ''>('');
  const [serverDispatchedOtp, setServerDispatchedOtp] = useState('');

  // Driving preferences setup
  const [gender, setGender] = useState<Gender | ''>('');
  const [priorExperience, setPriorExperience] = useState<'beginner' | 'some_practice'>('beginner');
  const [transmission, setTransmission] = useState<TransmissionType>('automatic');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([CANONICAL_EGYPT_REGIONS[0].en]);
  const [isAreaDropdownOpen, setIsAreaDropdownOpen] = useState(false);
  const areaDropdownRef = useRef<HTMLDivElement>(null);
  const [step2Error, setStep2Error] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAreaDropdownOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (areaDropdownRef.current && !areaDropdownRef.current.contains(event.target as Node)) {
        setIsAreaDropdownOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsAreaDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isAreaDropdownOpen]);

  const [isSavingAccount, setIsSavingAccount] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // OTP countdown interval
  React.useEffect(() => {
    if (stage !== 'otp' || timerSeconds <= 0) {
      if (stage === 'otp' && timerSeconds === 0) setCanResend(true);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, timerSeconds]);

  const normalizedPhoneResult = normalizeEgyptianMobile(phoneDigits);
  const normalizedPhoneDisplay = normalizedPhoneResult.valid
    ? normalizedPhoneResult.e164
    : `+20 ${toAsciiDigits(phoneDigits).replace(/\D/g, '')}`;

  // Step 1 submit -> Egyptian validation + cross-role check + real /api/sms/send-otp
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
      setServerDispatchedOtp(res.deliveryMode === 'sandbox' && res.testOtpCode ? res.testOtpCode : '');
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
    const ch = toAsciiDigits(val).replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = ch;
    setOtpDigits(next);
    if (otpError) setOtpError(null);
    if (ch && index < 5) {
      document.getElementById(`reg-otp-input-${index + 1}`)?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      document.getElementById(`reg-otp-input-${index - 1}`)?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = toAsciiDigits(e.clipboardData.getData('text')).replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((c, idx) => {
      if (idx < 6) next[idx] = c;
    });
    setOtpDigits(next);
    document.getElementById(`reg-otp-input-${Math.min(pasted.length, 5)}`)?.focus();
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
      setOtpError(isRtl ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number');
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
        isRtl ? transCheck.errorAr || 'اختر نوع ناقل الحركة' : transCheck.errorEn || 'Select transmission'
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
      setSaveError(isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid full name');
      return;
    }
    const phoneCheck = normalizeEgyptianMobile(phoneDigits);
    if (!phoneCheck.valid) {
      setSaveError(isRtl ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number');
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

  const handleGoToHome = async () => {
    await completeActivation();
  };

  const firstName = fullName.trim().split(/\s+/)[0] || (isRtl ? 'صديقنا' : 'Learner');

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 1 & OTP: Cobalt Wave Header + Overlapping White Sheet (scr.register / scr.otp)
  // ═══════════════════════════════════════════════════════════════════════
  if (stage === 'register' || stage === 'otp') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid={`student-onboarding-${stage}`}
        className="min-h-screen w-full bg-[#F6F7FA] flex flex-col"
      >
        {/* Cobalt Hero Auth Header with Wave Paths & Mark Watermark (matches prototype scr.register) */}
        <div className="yd-authhead text-white px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[92px] relative rounded-b-[32px] overflow-hidden shrink-0 min-h-[300px] flex flex-col gap-[22px]">
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 390 300"
            preserveAspectRatio="none"
            fill="none"
          >
            <path d="M-40 250C80 190 220 170 430 120V320H-40Z" fill="#FFFFFF" fillOpacity=".07" />
            <path d="M-40 110C90 70 240 40 430 -20V-40H-40Z" fill="#001E8C" fillOpacity=".22" />
            <path d="M250 -20C300 80 360 170 440 240" stroke="#FFFFFF" strokeOpacity=".35" strokeWidth="1.2" />
          </svg>
          <img
            aria-hidden="true"
            src={markWhiteImg}
            alt=""
            className="pointer-events-none absolute top-[116px] -end-[10px] w-[120px] h-auto opacity-[0.14]"
          />

          <div className="relative z-10 max-w-lg mx-auto w-full flex flex-col gap-[22px]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (stage === 'otp') {
                    setStage('register');
                  } else if (onCancel) {
                    onCancel();
                  }
                }}
                aria-label={isRtl ? 'رجوع' : 'Back'}
                className="w-11 h-11 rounded-[14px] bg-white/12 hover:bg-white/22 border border-white/40 flex items-center justify-center cursor-pointer yd-press shrink-0"
              >
                <ArrowLeft className="w-[22px] h-[22px] yd-flip" />
              </button>

              <DrevoLogo variant="light" size="md" />

              <span className="flex-1" />

              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
                aria-label={isRtl ? 'تغيير اللغة' : 'Switch language'}
                className="h-11 px-[14px] rounded-[22px] bg-white/12 hover:bg-white/22 border border-white/50 text-[14px] font-bold flex items-center gap-[6px] cursor-pointer yd-press shrink-0"
              >
                <Globe className="w-[18px] h-[18px]" />
                <span>{language === 'en' ? 'عربي' : 'English'}</span>
              </button>
            </div>

            <div className="flex flex-col gap-2 max-w-[300px]">
              <h1 className="m-0 text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-white">
                {stage === 'register'
                  ? isRtl
                    ? 'أنشئ حسابك'
                    : 'Create your account'
                  : isRtl
                  ? 'تأكيد رقم الموبايل'
                  : 'Verify your number'}
              </h1>
              <p className="m-0 text-[15px] leading-[22px] font-medium text-[#DCE4FF]">
                {stage === 'register'
                  ? isRtl
                    ? 'أدخل اسمك ورقم موبايلك للتحقق والمتابعة.'
                    : 'Enter your name and mobile number to verify and continue.'
                  : isRtl
                  ? `أدخل الكود المكوّن من ٦ أرقام المرسل إلى ${normalizedPhoneDisplay}`
                  : `Enter the 6-digit SMS code sent to ${normalizedPhoneDisplay}`}
              </p>
            </div>
          </div>
        </div>

        {/* Overlapping White Form Card (-mt-16 mx-5 rounded-[24px]) */}
        <div className="flex-1 -mt-16 px-5 pb-8 flex flex-col justify-between max-w-lg mx-auto w-full relative z-10">
          <div className="bg-white rounded-[24px] border border-[#E4E7EF] p-6 yd-card-shadow space-y-[18px]">
            {stage === 'register' ? (
              <>
                {/* Account Type Toggle above Full Name: Student or Coach */}
                <div className="space-y-2">
                  <span className="block text-[13px] leading-[18px] font-bold text-[#0A1230]">
                    {isRtl ? 'نوع الحساب' : 'Account type'}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'student' as const,
                          en: 'Student',
                          ar: 'متدرب',
                          icon: GraduationCap,
                        },
                        {
                          id: 'coach' as const,
                          en: 'Coach',
                          ar: 'مدرب (كابتن)',
                          icon: Car,
                        },
                      ] as const
                    ).map((opt) => {
                      const active = accountType === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`register-account-toggle-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            triggerHaptic('light');
                            setAccountType(opt.id);
                            if (step1Error) setStep1Error(null);
                          }}
                          className={`min-h-[46px] px-3 py-2 rounded-[14px] border text-[14px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer yd-press ${
                            active
                              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                              : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:bg-[#F0F2F7]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{isRtl ? opt.ar : opt.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {step1Error && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-[14px] bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-xs flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="font-semibold">{step1Error}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="reg-fullname" className="block text-[14px] leading-[20px] font-bold text-[#0A1230] mb-1.5">
                    {isRtl ? 'الاسم بالكامل' : 'Full name'}
                  </label>
                  <input
                    id="reg-fullname"
                    data-testid="student-name-input"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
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
                    className="w-full min-w-0 box-border h-[52px] px-4 rounded-[14px] bg-white border border-[#C9CEDB] text-[16px] font-medium text-[#0A1230]"
                  />
                </div>

                <div>
                  <label htmlFor="reg-phone" className="block text-[14px] leading-[20px] font-bold text-[#0A1230] mb-1.5">
                    {isRtl ? 'رقم الموبايل' : 'Mobile number'}
                  </label>
                  <div dir="ltr" className="flex items-center gap-2 w-full min-w-0">
                    <div className="h-[52px] px-3.5 rounded-[14px] bg-[#F0F2F7] border border-[#C9CEDB] text-[15px] sm:text-[16px] font-semibold text-[#0A1230] flex items-center gap-1.5 shrink-0">
                      <span className="text-[#5F6582] text-[14px]">EG</span>
                      <span>+20</span>
                    </div>
                    <input
                      id="reg-phone"
                      data-testid="phone-input"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      dir="ltr"
                      maxLength={11}
                      value={phoneDigits}
                      onChange={(e) => {
                        setPhoneDigits(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 11));
                        if (step1Error) setStep1Error(null);
                      }}
                      placeholder="010 1234 5678"
                      className="flex-1 min-w-0 w-full box-border h-[52px] px-3.5 sm:px-4 rounded-[14px] bg-white border border-[#C9CEDB] text-[16px] font-mono tabular-nums font-semibold text-[#0A1230] placeholder:text-[#5F6582]/60 focus:outline-none focus:border-[#0044FC]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="send-otp-btn"
                  disabled={isSendingOtp}
                  onClick={handleSendStep1Otp}
                  className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-55 text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
                >
                  <span>
                    {isSendingOtp
                      ? isRtl
                        ? 'جارٍ إرسال الرمز...'
                        : 'Sending code...'
                      : isRtl
                      ? 'متابعة'
                      : 'Continue'}
                  </span>
                </button>

                <p className="text-[13px] leading-[18px] font-medium text-[#5F6582] text-center pt-1">
                  {isRtl
                    ? 'بالمتابعة أنت توافق على الشروط وسياسة الخصوصية.'
                    : 'By continuing you agree to the Terms and Privacy Policy.'}
                </p>
              </>
            ) : (
              /* OTP Verification inside Overlapping Card */
              <div className="space-y-4">
                {deliveryMode === 'live_gateway' ? (
                  <div className="p-3.5 rounded-[16px] bg-[#0B7A4B] text-white text-xs flex items-start gap-2.5">
                    <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">
                        {detectedCarrier || (isRtl ? 'شبكة المحمول' : 'Mobile Carrier')} ·{' '}
                        {isRtl ? 'رسالة فورية' : 'LIVE SMS'}
                      </span>
                      <span className="text-white/90 text-[11px]">
                        {isRtl
                          ? 'تم إرسال رسالة نصية برمز التحقق إلى هاتفك.'
                          : 'A live SMS verification code was dispatched to your phone.'}
                      </span>
                    </div>
                  </div>
                ) : serverDispatchedOtp ? (
                  <div
                    data-testid="server-otp-display"
                    className="p-3.5 rounded-[16px] bg-[#0A1230] text-white text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] text-white/65 block">
                        {detectedCarrier || (isRtl ? 'وضع التجربة (رسالة نصية)' : 'SMS Sandbox')}
                      </span>
                      <span className="text-xs">
                        {isRtl ? 'رمز التجربة: ' : 'Test OTP: '}
                        <strong dir="ltr" className="font-mono text-[#FFB547] font-extrabold">
                          {serverDispatchedOtp}
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="autofill-sandbox-otp-btn"
                      onClick={() => {
                        const chars = serverDispatchedOtp.replace(/\D/g, '').slice(0, 6).split('');
                        while (chars.length < 6) chars.push('');
                        setOtpDigits(chars);
                        setOtpError(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#FFB547] text-[#0A1230] font-extrabold text-[11px] shrink-0 cursor-pointer yd-press"
                    >
                      {isRtl ? 'تعبئة الرمز' : 'Use Code'}
                    </button>
                  </div>
                ) : null}

                {otpError && (
                  <div
                    data-testid="otp-error-msg"
                    role="alert"
                    className="p-3 rounded-[14px] bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-xs font-semibold text-center"
                  >
                    {otpError}
                  </div>
                )}

                <div dir="ltr" className="flex justify-center gap-2 py-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`reg-otp-input-${idx}`}
                      data-testid={`otp-digit-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={handleOtpPaste}
                      className="w-11 h-14 sm:w-12 text-center font-mono tabular-nums font-extrabold text-xl bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-[#0044FC]"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-center text-[13px] leading-[18px] font-medium text-[#5F6582]">
                  {canResend ? (
                    <button
                      type="button"
                      onClick={handleSendStep1Otp}
                      className="h-11 px-4 font-bold text-[15px] text-[#0044FC] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>{isRtl ? 'أعد إرسال الكود' : 'Resend code'}</span>
                    </button>
                  ) : (
                    <span className="font-mono tabular-nums">
                      {isRtl ? `تقدر تعيد إرسال الكود بعد ${timerSeconds} ث` : `You can resend the code in ${timerSeconds}s`}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="verify-otp-btn"
                  disabled={isVerifyingOtp}
                  onClick={handleVerifyOtp}
                  className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-55 text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
                >
                  <span>
                    {isVerifyingOtp
                      ? isRtl
                        ? 'جارٍ التحقق...'
                        : 'Verifying...'
                      : isRtl
                      ? 'تأكيد والمتابعة'
                      : 'Verify & continue'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {stage === 'register' && (
            <div className="pt-6 text-center space-y-2">
              <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                {isRtl ? 'عندك حساب؟ ' : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthScreen('login');
                    if (onCancel) onCancel();
                  }}
                  className="text-[15px] font-bold text-[#0044FC] hover:text-[#0030B8] cursor-pointer bg-transparent border-0 px-1"
                >
                  {isRtl ? 'سجّل الدخول' : 'Sign in'}
                </button>
              </p>
              {onContinueAsGuest && (
                <div>
                  <button
                    type="button"
                    data-testid="register-guest-btn"
                    onClick={onContinueAsGuest}
                    className="py-1.5 px-4 text-[14px] leading-[20px] font-semibold text-[#5F6582] hover:text-[#0A1230] cursor-pointer transition-colors"
                  >
                    {isRtl ? 'تصفح كزائر' : 'Browse as a guest'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 2: Step 2 of 2 — Your driving setup (Pure #FFFFFF Canvas, Fixed Header, scr.setup)
  // ═══════════════════════════════════════════════════════════════════════
  if (stage === 'setup') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="student-onboarding-setup"
        className="h-[100dvh] w-full bg-white flex flex-col yd-push overflow-hidden"
      >
        <header className="sticky top-0 z-20 bg-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            onClick={() => setStage('otp')}
            aria-label={isRtl ? 'رجوع' : 'Back'}
            className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press"
          >
            <ArrowLeft className="w-[22px] h-[22px] yd-flip" />
          </button>
          <div className="flex-1 min-w-0" />
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-1 pb-6 space-y-5 max-w-lg mx-auto w-full">
          <div className="space-y-1.5">
            <h1 className="text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
              {isRtl ? 'تفضيلات التدريب' : 'Your driving setup'}
            </h1>
            <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
              {isRtl
                ? 'بنستخدمها علشان نرشحلك المدربين المناسبين. تقدر تغيّرها بعدين من البروفايل.'
                : 'We use this to match you with coaches. You can change it later in Profile.'}
            </p>
          </div>

          {/* Gender chips */}
          <div className="space-y-2">
            <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
              {isRtl ? 'النوع' : 'Gender'}
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'female' as const, en: 'Female', ar: 'أنثى' },
                { id: 'male' as const, en: 'Male', ar: 'ذكر' },
              ].map((g) => {
                const active = gender === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    data-testid={`setup-gender-${g.id}`}
                    aria-pressed={active}
                    onClick={() => {
                      setGender(g.id);
                      if (step2Error) setStep2Error(null);
                    }}
                    className={`h-11 px-4 rounded-[22px] text-[14px] font-bold border transition-colors cursor-pointer yd-press ${
                      active
                        ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                        : 'bg-white text-[#0A1230] border-[#C9CEDB] hover:border-[#0044FC]/50 hover:bg-[#F6F7FA]'
                    }`}
                  >
                    {isRtl ? g.ar : g.en}
                  </button>
                );
              })}
            </div>
            {step2Error && (
              <p role="alert" className="text-[13px] leading-[18px] font-semibold text-[#B42318]">
                {step2Error}
              </p>
            )}
            <p className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
              {isRtl
                ? 'علشان تقدر تختار مدربة أو مدرب.'
                : 'Lets you filter for a female or male coach.'}
            </p>
          </div>

          {/* Experience cards */}
          <div className="space-y-2">
            <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
              {isRtl ? 'الخبرة' : 'Experience'}
            </span>
            <div className="flex flex-col gap-2.5">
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
                  <button
                    key={exp.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPriorExperience(exp.id)}
                    className={`w-full text-start px-4 py-3.5 rounded-[16px] border-2 min-h-[60px] flex items-center gap-3 transition-colors cursor-pointer yd-press ${
                      active
                        ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                        : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:bg-[#F6F7FA]'
                    }`}
                  >
                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className={`text-[15px] leading-[22px] font-bold ${active ? 'text-[#0044FC]' : 'text-[#0A1230]'}`}>
                        {isRtl ? exp.titleAr : exp.titleEn}
                      </span>
                      <span className={`text-[13px] leading-[18px] font-medium ${active ? 'text-[#0044FC]/80' : 'text-[#5F6582]'}`}>
                        {isRtl ? exp.descAr : exp.descEn}
                      </span>
                    </span>
                    {active && (
                      <span className="w-6 h-6 rounded-[12px] bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 stroke-[2.4]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full-width distinctive Transmission selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
                {isRtl ? 'ناقل الحركة (نوع السيارة)' : 'Transmission'}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0044FC]">
                {isRtl ? 'أساسي للتدريب' : 'Key preference'}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {[
                {
                  id: 'automatic' as const,
                  en: 'Automatic',
                  ar: 'أوتوماتيك',
                  descEn: 'Smooth city driving — ideal for most modern cars',
                  descAr: 'قيادة سلسة ومريحة — مناسبة لمعظم السيارات الحديثة',
                  Icon: Gauge,
                },
                {
                  id: 'manual' as const,
                  en: 'Manual',
                  ar: 'مانيوال',
                  descEn: 'Full clutch & gear control — qualifies for all licenses',
                  descAr: 'تحكم كامل بالفتيس والدبرياج — تؤهلك لكل الرخص',
                  Icon: Settings2,
                },
              ].map((tr) => {
                const active = transmission === tr.id;
                const Icon = tr.Icon;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    data-testid={`setup-transmission-${tr.id}`}
                    aria-pressed={active}
                    onClick={() => setTransmission(tr.id)}
                    className={`w-full text-start px-4 py-4 rounded-[18px] border-2 min-h-[72px] flex items-center gap-3.5 transition-all cursor-pointer yd-press ${
                      active
                        ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] shadow-[0_6px_18px_-8px_rgba(0,68,252,0.35)]'
                        : 'bg-[#F8FAFC] text-[#0A1230] border-[#D8DEEA] hover:border-[#0044FC]/50 hover:bg-white'
                    }`}
                  >
                    <span
                      className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 transition-colors ${
                        active ? 'bg-white text-[#0044FC] border border-[#0044FC]/25' : 'bg-white text-[#3D4466] border border-[#E4E7EF]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className={`text-[16px] leading-[22px] font-extrabold ${active ? 'text-[#0044FC]' : 'text-[#0A1230]'}`}>
                        {isRtl ? tr.ar : tr.en}
                      </span>
                      <span className={`text-[12px] leading-[17px] font-medium ${active ? 'text-[#0044FC]/85' : 'text-[#5F6582]'}`}>
                        {isRtl ? tr.descAr : tr.descEn}
                      </span>
                    </span>
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                        active ? 'bg-[#0044FC] border-[#0044FC] text-white' : 'bg-white border-[#C9CEDB]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-selection Training Area Dropdown */}
          <div className="space-y-2">
            <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
              {isRtl ? 'مناطق التدريب' : 'Training areas'}
            </span>
            <div ref={areaDropdownRef} className="relative">
              <button
                type="button"
                data-testid="setup-area-dropdown-btn"
                aria-expanded={isAreaDropdownOpen}
                onClick={() => setIsAreaDropdownOpen((prev) => !prev)}
                className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-[16px] border bg-white text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isAreaDropdownOpen
                    ? 'border-[#0044FC] ring-4 ring-[#D6E0FF]/50'
                    : areaError
                    ? 'border-[#B42318]'
                    : 'border-[#C9CEDB] hover:border-[#0044FC]/60'
                }`}
              >
                <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5">
                  {selectedAreas.length === 0 ? (
                    <span className="text-[14px] font-medium text-[#5F6582] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#5F6582]" />
                      <span>{isRtl ? 'اختر منطقة أو أكثر للتدريب' : 'Select one or more training areas'}</span>
                    </span>
                  ) : (
                    selectedAreas.map((areaEn) => {
                      const reg = CANONICAL_EGYPT_REGIONS.find((r) => r.en === areaEn);
                      return (
                        <span
                          key={areaEn}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 border border-[#0044FC] text-[#0044FC] text-[12px] font-bold"
                        >
                          <span>{reg ? (isRtl ? reg.ar : reg.en) : areaEn}</span>
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label={isRtl ? 'إزالة المنطقة' : 'Remove area'}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleAreaSelection(areaEn);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation();
                                e.preventDefault();
                                toggleAreaSelection(areaEn);
                              }
                            }}
                            className="w-4 h-4 rounded-full hover:bg-[#0044FC]/15 inline-flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </span>
                        </span>
                      );
                    })
                  )}
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-[#5F6582] shrink-0 transition-transform duration-150 ${
                    isAreaDropdownOpen ? 'rotate-180 text-[#0044FC]' : ''
                  }`}
                />
              </button>

              {isAreaDropdownOpen && (
                <div
                  data-testid="setup-area-dropdown-menu"
                  className="mt-2 p-2 rounded-[16px] bg-white border border-[#C9CEDB] shadow-[0_14px_32px_-12px_rgba(10,18,48,0.22)] space-y-1 max-h-60 overflow-y-auto z-30"
                >
                  {CANONICAL_EGYPT_REGIONS.map((reg) => {
                    const active = selectedAreas.includes(reg.en);
                    return (
                      <button
                        key={reg.key}
                        type="button"
                        data-testid={`setup-area-option-${reg.key}`}
                        aria-pressed={active}
                        onClick={() => {
                          toggleAreaSelection(reg.en);
                          setIsAreaDropdownOpen(false);
                        }}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-[12px] border text-[13px] font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                            : 'bg-transparent border-transparent text-[#0A1230] hover:bg-[#F6F7FA]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className={`w-4 h-4 ${active ? 'text-[#0044FC]' : 'text-[#5F6582]'}`} />
                          <span>{isRtl ? reg.ar : reg.en}</span>
                        </span>
                        <span
                          className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 ${
                            active ? 'bg-[#0044FC] border-[#0044FC] text-white' : 'bg-white border-[#C9CEDB]'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {areaError && (
              <p role="alert" className="text-[13px] leading-[18px] font-semibold text-[#B42318]">
                {areaError}
              </p>
            )}
            <p className="text-[12px] leading-[17px] font-medium text-[#5F6582]">
              {isRtl
                ? 'يمكنك اختيار أكثر من منطقة لعرض كل المدربين المتاحين حولك.'
                : 'Select multiple areas to discover coaches covering all your zones.'}
            </p>
          </div>
        </div>

        <footer className="px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            data-testid="setup-continue-btn"
            onClick={handleContinueFromSetup}
            className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
          >
            <span>{isRtl ? 'متابعة' : 'Continue'}</span>
          </button>
        </footer>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 3: Ready screen (scr.ready) — 96px Green Check + Face ID + Go to home
  // ═══════════════════════════════════════════════════════════════════════
  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      data-testid="student-onboarding-ready"
      className="min-h-screen w-full bg-white flex flex-col yd-fade max-w-lg mx-auto"
    >
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-8">
        <span className="yd-pop w-24 h-24 rounded-full bg-[#E6F5EC] text-[#0B7A4B] flex items-center justify-center">
          <Check className="w-12 h-12 stroke-[2.4]" />
        </span>

        <h1 className="text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
          {isRtl ? `كله جاهز يا ${firstName}` : `You're all set, ${firstName}`}
        </h1>

        <p className="text-[16px] leading-[24px] font-medium text-[#3D4466] max-w-xs">
          {isRtl
            ? 'حسابك جاهز الآن. يمكنك تصفح المدربين المعتمدين وحجز حصتك الأولى بضمان بنكي كامل.'
            : 'Your account is ready. You can explore coaches, videos and exams from Home and choose a coach when you are ready.'}
        </p>
      </div>

      <div className="px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col gap-3 shrink-0">
        {saveError && (
          <div
            role="alert"
            className="p-3.5 rounded-[14px] bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}
        <button
          type="button"
          data-testid="onboarding-go-home-btn"
          disabled={isSavingAccount}
          onClick={handleGoToHome}
          className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-55 text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
        >
          <span>
            {isSavingAccount
              ? isRtl
                ? 'جارٍ إعداد حسابك...'
                : 'Setting up your account...'
              : isRtl
              ? 'اذهب للرئيسية'
              : 'Go to Home'}
          </span>
        </button>
      </div>
    </div>
  );
};
