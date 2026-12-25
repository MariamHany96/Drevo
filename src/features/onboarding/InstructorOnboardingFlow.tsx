import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import {
  TransmissionType,
  ShiftId,
  Gender,
  CenterPoint,
  Coordinates,
  Instructor,
} from '@core/types';
import { ApiService } from '@core/api/apiService';
import {
  SHIFT_DEFINITIONS,
  ORDERED_WEEK_DAYS,
  buildWorkingHoursFromDayShifts,
  buildAvailableSlotsFromWorkingHours,
} from '@core/booking/shiftSchedule';
import { resolveHubCoordinatesForArea } from '@core/hooks/useStudentLocation';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import {
  normalizeEgyptianMobile,
  toAsciiDigits,
  validateEgyptCoordinates,
  validateEgyptianLicenseNumber,
  validateEgyptianNationalId,
  validateEgyptianPersonName,
  validateExperienceYears,
  validateGenderValue,
  validateOtpCode,
  validateSafeText,
  validateTransmissionValue,
  validateVehicleModel,
  validateVehicleYear,
} from '@core/validation/egyptianValidation';
import { DrevoLogo, LocationPointsEditor } from '@shared/ui';
import { triggerHaptic } from '@platform/nativeBridge';
import markWhiteImg from '@assets/drevo/markWhite.png';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  Gauge,
  Globe,
  MapPin,
  Moon,
  RotateCcw,
  Settings2,
  Smartphone,
  Sun,
  Sunset,
  X,
} from 'lucide-react';

interface InstructorOnboardingFlowProps {
  onComplete: () => void;
  onCancel?: () => void;
  initialFullName?: string;
  initialVerifiedPhone?: string;
  initialStep?: 1 | 2 | 3 | 4;
}

type CoachStage = 'register' | 'otp' | 'profile' | 'vehicle' | 'review' | 'ready';

const fieldInputClass =
  'w-full min-w-0 box-border h-[52px] px-4 rounded-[14px] bg-white border border-[#C9CEDB] text-[16px] font-medium text-[#0A1230] placeholder:text-[#5F6582]/60 focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]/50 transition-colors';

export const InstructorOnboardingFlow: React.FC<InstructorOnboardingFlowProps> = ({
  onComplete,
  onCancel,
  initialFullName = '',
  initialVerifiedPhone = '',
  initialStep = 1,
}) => {
  const {
    language,
    setLanguage,
    packages,
    setInstructorProfile,
    setPendingInstructors,
    setShowBookingSuccessToast,
  } = useApp();
  const isRtl = language === 'ar';
  const activePackages = (packages || []).filter((p) => p.active !== false);
  const lowestPkg = activePackages.slice().sort((a, b) => a.priceEgp - b.priceEgp)[0];
  const platformRateEgp =
    lowestPkg && lowestPkg.hours > 0 ? Math.round(lowestPkg.priceEgp / lowestPkg.hours) : 320;

  const [stage, setStage] = useState<CoachStage>(() => {
    if (initialStep === 2) return 'profile';
    if (initialStep === 3) return 'vehicle';
    if (initialStep === 4) return 'review';
    return 'register';
  });

  // Step 1: Phone & OTP (if started directly without prefill)
  const [fullName, setFullName] = useState(initialFullName);
  const [phoneDigits, setPhoneDigits] = useState(
    initialVerifiedPhone.replace(/^\+?20\s*/, '').replace(/\D/g, '')
  );
  const [verifiedPhone, setVerifiedPhone] = useState(initialVerifiedPhone);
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

  // Step 2: Personal Profile & Credentials
  const [gender, setGender] = useState<Gender>('male');
  const [nationalId, setNationalId] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [step2Error, setStep2Error] = useState<string | null>(null);

  // Step 3: Vehicle, Coverage Zones & Schedule
  const [vehicleModel, setVehicleModel] = useState('Hyundai Elantra CN7');
  const [vehicleYear, setVehicleYear] = useState('2023');
  const [transmission, setTransmission] = useState<TransmissionType>('automatic');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([
    CANONICAL_EGYPT_REGIONS[0].en,
    CANONICAL_EGYPT_REGIONS[1].en,
  ]);
  const [isZoneDropdownOpen, setIsZoneDropdownOpen] = useState(false);
  const zoneDropdownRef = useRef<HTMLDivElement>(null);

  const [selectedShifts, setSelectedShifts] = useState<ShiftId[]>(['morning', 'evening']);
  const [selectedWorkingDays, setSelectedWorkingDays] = useState<string[]>([
    'Saturday',
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
  ]);
  const sessionDurationMinutes = 120;
  const [address, setAddress] = useState<string>('');
  const [coordinates, setCoordinates] = useState<Coordinates>(() =>
    resolveHubCoordinatesForArea(CANONICAL_EGYPT_REGIONS[0].en)
  );
  const [points, setPoints] = useState<CenterPoint[]>([]);
  const [step3Error, setStep3Error] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isZoneDropdownOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (zoneDropdownRef.current && !zoneDropdownRef.current.contains(event.target as Node)) {
        setIsZoneDropdownOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsZoneDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isZoneDropdownOpen]);

  useEffect(() => {
    if (stage !== 'otp' || timerSeconds <= 0) {
      if (stage === 'otp' && timerSeconds === 0) setCanResend(true);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, timerSeconds]);

  const phoneCheckCurrent = normalizeEgyptianMobile(verifiedPhone || phoneDigits);
  const normalizedPhoneDisplay = phoneCheckCurrent.valid
    ? phoneCheckCurrent.e164
    : verifiedPhone || `+20 ${toAsciiDigits(phoneDigits).replace(/\D/g, '')}`.trim();

  const nidPreview =
    nationalId.length === 14 ? validateEgyptianNationalId(nationalId) : null;

  const handleSendStep1Otp = async () => {
    setStep1Error(null);
    const nameCheck = validateEgyptianPersonName(fullName, 'coach');
    if (!nameCheck.valid) {
      setStep1Error(
        isRtl
          ? nameCheck.errorAr || 'يرجى إدخال اسمك القانوني بالكامل'
          : nameCheck.errorEn || 'Please enter a valid full legal name'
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
        intentRole: 'coach',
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
    const ch = toAsciiDigits(val).replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = ch;
    setOtpDigits(next);
    if (otpError) setOtpError(null);
    if (ch && index < 5) {
      document.getElementById(`coach-reg-otp-input-${index + 1}`)?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      document.getElementById(`coach-reg-otp-input-${index - 1}`)?.focus();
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
    document.getElementById(`coach-reg-otp-input-${Math.min(pasted.length, 5)}`)?.focus();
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
      setOtpError(isRtl ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number');
      return;
    }
    setIsVerifyingOtp(true);
    setOtpError(null);
    try {
      const res = await ApiService.verifySmsOtp(phoneCheck.e164, otpCheck.value);
      setIsVerifyingOtp(false);
      if (res.success || res.verified) {
        triggerHaptic('success');
        setVerifiedPhone(phoneCheck.e164);
        setStage('profile');
      } else {
        setOtpError(
          isRtl
            ? res.errorAr || res.error || 'رمز التحقق غير صحيح'
            : res.error || 'Invalid verification code'
        );
      }
    } catch (e: any) {
      setIsVerifyingOtp(false);
      setOtpError(e?.message || (isRtl ? 'تعذر التحقق من الرمز' : 'Verification failed'));
    }
  };

  const toggleShift = (shiftId: ShiftId) => {
    setSelectedShifts((prev) =>
      prev.includes(shiftId) ? prev.filter((s) => s !== shiftId) : [...prev, shiftId]
    );
  };

  const toggleWorkingDay = (dayEn: string) => {
    setSelectedWorkingDays((prev) =>
      prev.includes(dayEn) ? prev.filter((d) => d !== dayEn) : [...prev, dayEn]
    );
  };

  const toggleArea = (areaName: string) => {
    setSelectedAreas((prev) =>
      prev.includes(areaName) ? prev.filter((a) => a !== areaName) : [...prev, areaName]
    );
    if (areaError) setAreaError(null);
    if (step3Error) setStep3Error(null);
  };

  const validateProfileStage = () => {
    setStep2Error(null);
    const genderCheck = validateGenderValue(gender, true);
    if (!genderCheck.valid) {
      setStep2Error(isRtl ? genderCheck.errorAr || 'يرجى اختيار النوع' : genderCheck.errorEn || 'Select gender');
      return;
    }

    const nidCheck = validateEgyptianNationalId(nationalId, { minAge: 21, maxAge: 70 });
    if (!nidCheck.valid) {
      setStep2Error(
        isRtl
          ? nidCheck.errorAr || 'الرقم القومي المصري غير صحيح'
          : nidCheck.errorEn || 'Invalid Egyptian National ID'
      );
      return;
    }

    const licenseCheck = validateEgyptianLicenseNumber(licenseNumber);
    if (!licenseCheck.valid) {
      setStep2Error(
        isRtl
          ? licenseCheck.errorAr || 'يرجى إدخال رقم رخصة قيادة سارية'
          : licenseCheck.errorEn || 'Please enter a valid Moroor driving license number'
      );
      return;
    }

    const expCheck = validateExperienceYears(experienceYears, nidCheck.age);
    if (!expCheck.valid) {
      setStep2Error(
        isRtl
          ? expCheck.errorAr || 'سنوات الخبرة غير صالحة'
          : expCheck.errorEn || 'Invalid years of coaching experience'
      );
      return;
    }

    setNationalId(nidCheck.value);
    setLicenseNumber(licenseCheck.value);
    setExperienceYears(String(expCheck.value));
    setStage('vehicle');
  };

  const validateVehicleStage = () => {
    setStep3Error(null);
    setAreaError(null);
    const modelCheck = validateVehicleModel(vehicleModel);
    if (!modelCheck.valid) {
      setStep3Error(
        isRtl
          ? modelCheck.errorAr || 'يرجى إدخال موديل سيارة التدريب'
          : modelCheck.errorEn || 'Please enter a valid vehicle model'
      );
      return;
    }

    const yearCheck = validateVehicleYear(vehicleYear);
    if (!yearCheck.valid) {
      setStep3Error(
        isRtl
          ? yearCheck.errorAr || 'سنة صنع السيارة غير صالحة'
          : yearCheck.errorEn || 'Invalid vehicle manufacturing year'
      );
      return;
    }

    const transCheck = validateTransmissionValue(transmission, false);
    if (!transCheck.valid) {
      setStep3Error(
        isRtl ? transCheck.errorAr || 'اختر ناقل الحركة' : transCheck.errorEn || 'Select transmission'
      );
      return;
    }

    const validAreas = selectedAreas.filter((a) =>
      CANONICAL_EGYPT_REGIONS.some((reg) => reg.en === a)
    );
    if (validAreas.length === 0) {
      setAreaError(
        isRtl ? 'يرجى اختيار منطقة عمل واحدة على الأقل' : 'Please select at least one coverage zone'
      );
      return;
    }

    if (selectedWorkingDays.length === 0 || selectedShifts.length === 0) {
      setStep3Error(
        isRtl
          ? 'يرجى اختيار يوم عمل واحد وفترة عمل واحدة على الأقل'
          : 'Please select at least one working day and one shift window'
      );
      return;
    }

    if (address.trim()) {
      const addrCheck = validateSafeText(address, {
        labelEn: 'Address',
        labelAr: 'العنوان',
        maxLen: 200,
      });
      if (!addrCheck.valid) {
        setStep3Error(isRtl ? addrCheck.errorAr || 'العنوان غير صالح' : addrCheck.errorEn || 'Invalid address');
        return;
      }
      setAddress(addrCheck.value);
    }

    const coordCheck = validateEgyptCoordinates(coordinates.lat, coordinates.lng);
    if (!coordCheck.valid) {
      setStep3Error(
        isRtl ? coordCheck.errorAr || 'الموقع خارج نطاق مصر' : coordCheck.errorEn || 'Location outside Egypt'
      );
      return;
    }

    setVehicleModel(modelCheck.value);
    setVehicleYear(String(yearCheck.value));
    setSubmitError(null);
    setStage('review');
  };

  const handleFinishOnboarding = async () => {
    setSubmitError(null);
    const nameCheck = validateEgyptianPersonName(fullName, 'coach');
    if (!nameCheck.valid) {
      setSubmitError(isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid name');
      return;
    }
    const phoneCheck = normalizeEgyptianMobile(verifiedPhone || phoneDigits);
    if (!phoneCheck.valid) {
      setSubmitError(isRtl ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number');
      return;
    }
    const nidCheck = validateEgyptianNationalId(nationalId, { minAge: 21, maxAge: 70 });
    if (!nidCheck.valid) {
      setSubmitError(isRtl ? nidCheck.errorAr || 'الرقم القومي غير صحيح' : nidCheck.errorEn || 'Invalid National ID');
      return;
    }
    const licenseCheck = validateEgyptianLicenseNumber(licenseNumber);
    if (!licenseCheck.valid) {
      setSubmitError(isRtl ? licenseCheck.errorAr || 'رقم الرخصة غير صحيح' : licenseCheck.errorEn || 'Invalid license number');
      return;
    }

    setIsSubmitting(true);
    try {
      const coachId = `inst-${Date.now()}`;
      const generatedWorkingHours = buildWorkingHoursFromDayShifts(
        ORDERED_WEEK_DAYS.map((d) => ({
          dayEn: d.dayEn,
          dayAr: d.dayAr,
          enabled: selectedWorkingDays.includes(d.dayEn),
          shifts: selectedShifts,
        }))
      );

      const generatedSlots = buildAvailableSlotsFromWorkingHours(
        coachId,
        generatedWorkingHours,
        10,
        sessionDurationMinutes
      );
      const primaryArea = selectedAreas[0] || CANONICAL_EGYPT_REGIONS[0].en;
      const bilingualArea = resolveAreaBilingualLabels(primaryArea);

      const finalPhotos: string[] = []; // The coach adds photos and videos later, in the Media tab.
      const finalReels: Instructor['videoReels'] = [];

      const newCoach: Instructor = {
        id: coachId,
        name: nameCheck.value,
        nameAr: nameCheck.value,
        phone: phoneCheck.e164,
        status: 'pending',
        transmission,
        vehicleModel: vehicleModel.trim(),
        vehicleYear: Number(toAsciiDigits(vehicleYear)) || 2023,
        rating: 0,
        reviewsCount: 0,
        hourlyRateEgp: platformRateEgp,
        locationArea: bilingualArea.en,
        locationAreaAr: bilingualArea.ar,
        address: address.trim() || bilingualArea.en,
        addressAr: address.trim() || bilingualArea.ar,
        coordinates,
        points,
        gender,
        experienceYears: Number(toAsciiDigits(experienceYears)) || 3,
        bio: isRtl
          ? 'مدرب قيادة معتمد ومحترف من دريفو'
          : 'Certified professional instructor with Drevo',
        bioAr: isRtl
          ? 'مدرب قيادة معتمد ومحترف من دريفو'
          : 'Certified professional instructor with Drevo',
        avatar: finalPhotos[0],
        verified: true,
        nationalIdNumber: nidCheck.value,
        licenseNumber: licenseCheck.value,
        rokhsaExpiry: '2028-12-31',
        criminalRecordChecked: true,
        completedLessons: 0,
        passRate: 0,
        cancellationRate: 0,
        penaltyFinesTotalEgp: 0,
        rejectionCount30Days: 0,
        videoReels: finalReels,
        galleryPhotos: finalPhotos,
        imageUrls: finalPhotos,
        videoLinks: finalReels.map((r) => r.videoUrl || r.thumbnail),
        workingHours: generatedWorkingHours,
        availableSlots: generatedSlots,
        badges: ['Verified', 'Pro Instructor'],
        ...({ coverageZones: selectedAreas } as any),
      };

      const createRes = await ApiService.createInstructorWithResult(newCoach);
      if (!createRes.success) {
        setSubmitError(
          isRtl
            ? createRes.errorAr || createRes.error || 'تعذر إرسال الطلب. يرجى مراجعة البيانات المدخلة.'
            : createRes.error || 'Could not submit coach application. Please verify your entries.'
        );
        return;
      }

      const savedCoach = createRes.instructor ? { ...newCoach, ...createRes.instructor } : newCoach;
      setInstructorProfile(savedCoach);
      setPendingInstructors((prev: Instructor[]) => [
        savedCoach,
        ...prev.filter((c) => c.id !== savedCoach.id),
      ]);

      setShowBookingSuccessToast(
        isRtl
          ? `أهلاً بك يا ${savedCoach.name}! تم إرسال طلب الكابتن بنجاح.`
          : `Welcome ${savedCoach.name}! Coach application submitted.`
      );
      setStage('ready');
    } finally {
      setIsSubmitting(false);
    }
  };

  const firstName = fullName.trim().split(/\s+/)[0] || (isRtl ? 'كابتن' : 'Coach');

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 1 & OTP: Cobalt Wave Header + Overlapping White Card (Matching Student App)
  // ═══════════════════════════════════════════════════════════════════════
  if (stage === 'register' || stage === 'otp') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid={`coach-onboarding-${stage}`}
        className="min-h-screen w-full bg-[#F6F7FA] flex flex-col"
      >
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
            <path
              d="M250 -20C300 80 360 170 440 240"
              stroke="#FFFFFF"
              strokeOpacity=".35"
              strokeWidth="1.2"
            />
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
                    ? 'انضم كمدرب دريفو'
                    : 'Join as a Drevo Coach'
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

        <div className="flex-1 -mt-16 px-5 pb-8 flex flex-col justify-between max-w-lg mx-auto w-full relative z-10">
          <div className="bg-white rounded-[24px] border border-[#E4E7EF] p-6 yd-card-shadow space-y-[18px]">
            {stage === 'register' ? (
              <>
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
                  <label
                    htmlFor="coach-reg-fullname"
                    className="block text-[14px] leading-[20px] font-bold text-[#0A1230] mb-1.5"
                  >
                    {isRtl ? 'الاسم بالكامل' : 'Full name'}
                  </label>
                  <input
                    id="coach-reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (step1Error) setStep1Error(null);
                    }}
                    placeholder={isRtl ? 'مثال: كابتن كريم منصور' : 'e.g. Capt. Karim Mansour'}
                    className={fieldInputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="coach-reg-phone"
                    className="block text-[14px] leading-[20px] font-bold text-[#0A1230] mb-1.5"
                  >
                    {isRtl ? 'رقم الموبايل' : 'Mobile number'}
                  </label>
                  <div dir="ltr" className="flex items-center gap-2 w-full min-w-0">
                    <div className="h-[52px] px-3.5 rounded-[14px] bg-[#F0F2F7] border border-[#C9CEDB] text-[15px] sm:text-[16px] font-semibold text-[#0A1230] flex items-center gap-1.5 shrink-0">
                      <span className="text-[#5F6582] text-[14px]">EG</span>
                      <span>+20</span>
                    </div>
                    <input
                      id="coach-reg-phone"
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
              </>
            ) : (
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
                  <div className="p-3.5 rounded-[16px] bg-[#0A1230] text-white text-xs flex items-center justify-between gap-2">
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
                      id={`coach-reg-otp-input-${idx}`}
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
                      {isRtl
                        ? `تقدر تعيد إرسال الكود بعد ${timerSeconds} ث`
                        : `You can resend the code in ${timerSeconds}s`}
                    </span>
                  )}
                </div>

                <button
                  type="button"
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
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 2: Coach Profile & License (Pure #FFFFFF Canvas, Fixed Header, Matching Student Setup)
  // ═══════════════════════════════════════════════════════════════════════
  if (stage === 'profile') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="coach-onboarding-profile"
        className="h-[100dvh] w-full bg-white flex flex-col yd-push overflow-hidden"
      >
        <header className="sticky top-0 z-20 bg-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-3 max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            onClick={() => {
              if (initialStep === 2 && onCancel) {
                onCancel();
              } else {
                setStage('register');
              }
            }}
            aria-label={isRtl ? 'رجوع' : 'Back'}
            className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press"
          >
            <ArrowLeft className="w-[22px] h-[22px] yd-flip" />
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            aria-label={isRtl ? 'تغيير اللغة' : 'Switch language'}
            className="h-10 px-3.5 rounded-full border border-[#E4E7EF] bg-[#F6F7FA] hover:bg-[#EBF0FF] text-[#0A1230] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer yd-press shrink-0"
          >
            <Globe className="w-4 h-4 text-[#0044FC]" />
            <span>{language === 'en' ? 'عربي' : 'English'}</span>
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-1 pb-6 space-y-5 max-w-lg mx-auto w-full">
          <div className="space-y-1.5">
            <h1 className="text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
              {isRtl ? 'بيانات الكابتن والرخصة' : 'Your coach profile'}
            </h1>
            <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
              {isRtl
                ? 'أدخل بياناتك الرسمية ورخصة القيادة لمطابقتك مع المتدربين بثقة.'
                : 'Share your license details so learners can book with verified trust.'}
            </p>
          </div>

          {step2Error && (
            <div
              role="alert"
              className="p-3.5 rounded-[14px] bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-[13px] font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{step2Error}</span>
            </div>
          )}

          {/* Gender chips matching Student Setup */}
          <div className="space-y-2">
            <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
              {isRtl ? 'النوع' : 'Gender'}
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'male' as const, en: 'Male coach', ar: 'مدرب (ذكر)' },
                { id: 'female' as const, en: 'Female coach', ar: 'مدربة (أنثى)' },
              ].map((g) => {
                const active = gender === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGender(g.id)}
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
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="coach-national-id"
                className="text-[14px] leading-[20px] font-bold text-[#0A1230]"
              >
                {isRtl ? 'الرقم القومي المصري' : 'Egyptian National ID'}
              </label>
              <span className="text-[12px] font-mono tabular-nums font-bold text-[#5F6582]">
                {nationalId.length}/14
              </span>
            </div>
            <input
              id="coach-national-id"
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={14}
              value={nationalId}
              onChange={(e) => {
                setNationalId(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 14));
                if (step2Error) setStep2Error(null);
              }}
              placeholder="28503140101923"
              className={`${fieldInputClass} font-mono tabular-nums`}
            />
            {nidPreview?.valid && (
              <p className="text-[12px] font-semibold text-[#0B7A4B]">
                {isRtl
                  ? `✓ تم التحقق من الرقم القومي · ${nidPreview.governorateAr} · السن ${nidPreview.age} سنة`
                  : `✓ Verified National ID · ${nidPreview.governorateEn} · Age ${nidPreview.age}`}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coach-license-number"
              className="text-[14px] leading-[20px] font-bold text-[#0A1230] block"
            >
              {isRtl ? 'رقم رخصة القيادة' : 'Driving license number'}
            </label>
            <input
              id="coach-license-number"
              type="text"
              dir="ltr"
              maxLength={20}
              value={licenseNumber}
              onChange={(e) => {
                setLicenseNumber(toAsciiDigits(e.target.value));
                if (step2Error) setStep2Error(null);
              }}
              placeholder="EGY-DL-881290"
              className={`${fieldInputClass} font-mono tabular-nums`}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coach-experience-years"
              className="text-[14px] leading-[20px] font-bold text-[#0A1230] block"
            >
              {isRtl ? 'سنوات الخبرة في التدريب' : 'Years of coaching experience'}
            </label>
            <input
              id="coach-experience-years"
              type="number"
              min="1"
              max="50"
              inputMode="numeric"
              value={experienceYears}
              onChange={(e) => {
                setExperienceYears(toAsciiDigits(e.target.value));
                if (step2Error) setStep2Error(null);
              }}
              className={`${fieldInputClass} font-mono tabular-nums`}
            />
          </div>
        </div>

        <footer className="px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            data-testid="coach-profile-continue-btn"
            onClick={validateProfileStage}
            className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
          >
            <span>{isRtl ? 'متابعة' : 'Continue'}</span>
          </button>
        </footer>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 3: Vehicle, Areas & Schedule (Pure #FFFFFF Canvas, Matching Student Setup)
  // ═══════════════════════════════════════════════════════════════════════
  if (stage === 'vehicle') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="coach-onboarding-vehicle"
        className="h-[100dvh] w-full bg-white flex flex-col yd-push overflow-hidden"
      >
        <header className="sticky top-0 z-20 bg-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-3 max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            onClick={() => setStage('profile')}
            aria-label={isRtl ? 'رجوع' : 'Back'}
            className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press"
          >
            <ArrowLeft className="w-[22px] h-[22px] yd-flip" />
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            aria-label={isRtl ? 'تغيير اللغة' : 'Switch language'}
            className="h-10 px-3.5 rounded-full border border-[#E4E7EF] bg-[#F6F7FA] hover:bg-[#EBF0FF] text-[#0A1230] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer yd-press shrink-0"
          >
            <Globe className="w-4 h-4 text-[#0044FC]" />
            <span>{language === 'en' ? 'عربي' : 'English'}</span>
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-1 pb-6 space-y-5 max-w-lg mx-auto w-full">
          <div className="space-y-1.5">
            <h1 className="text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
              {isRtl ? 'إعدادات السيارة والمناطق' : 'Your vehicle & schedule'}
            </h1>
            <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
              {isRtl
                ? 'حدد سيارة التدريب والمناطق والمواعيد المناسبة لك.'
                : 'Set your training car, coverage areas, and available shifts.'}
            </p>
          </div>

          {step3Error && (
            <div
              role="alert"
              className="p-3.5 rounded-[14px] bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-[13px] font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{step3Error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="coach-vehicle-model"
                className="text-[14px] leading-[20px] font-bold text-[#0A1230] block"
              >
                {isRtl ? 'موديل السيارة' : 'Vehicle model'}
              </label>
              <input
                id="coach-vehicle-model"
                type="text"
                value={vehicleModel}
                onChange={(e) => {
                  setVehicleModel(e.target.value);
                  if (step3Error) setStep3Error(null);
                }}
                placeholder="Hyundai Elantra CN7"
                className={fieldInputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="coach-vehicle-year"
                className="text-[14px] leading-[20px] font-bold text-[#0A1230] block"
              >
                {isRtl ? 'سنة الصنع' : 'Year'}
              </label>
              <input
                id="coach-vehicle-year"
                type="text"
                inputMode="numeric"
                dir="ltr"
                maxLength={4}
                value={vehicleYear}
                onChange={(e) => {
                  setVehicleYear(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 4));
                  if (step3Error) setStep3Error(null);
                }}
                placeholder="2023"
                className={`${fieldInputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          {/* Full-width distinctive Transmission selector matching Student Setup */}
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
                  descEn: 'Smooth city driving — ideal for most learners',
                  descAr: 'قيادة سلسة ومريحة — مناسبة لمعظم المتدربين',
                  Icon: Gauge,
                },
                {
                  id: 'manual' as const,
                  en: 'Manual',
                  ar: 'مانيوال',
                  descEn: 'Full clutch & gear control — qualifies for all licenses',
                  descAr: 'تحكم كامل بالفتيس والدبرياج — تؤهل لكل الرخص',
                  Icon: Settings2,
                },
              ].map((tr) => {
                const active = transmission === tr.id;
                const Icon = tr.Icon;
                return (
                  <button
                    key={tr.id}
                    type="button"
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
                        active
                          ? 'bg-white text-[#0044FC] border border-[#0044FC]/25'
                          : 'bg-white text-[#3D4466] border border-[#E4E7EF]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span
                        className={`text-[16px] leading-[22px] font-extrabold ${
                          active ? 'text-[#0044FC]' : 'text-[#0A1230]'
                        }`}
                      >
                        {isRtl ? tr.ar : tr.en}
                      </span>
                      <span
                        className={`text-[12px] leading-[17px] font-medium ${
                          active ? 'text-[#0044FC]/85' : 'text-[#5F6582]'
                        }`}
                      >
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

          {/* Multi-selection Coverage Areas Dropdown matching Student Setup */}
          <div className="space-y-2">
            <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
              {isRtl ? 'مناطق التدريب' : 'Coverage areas'}
            </span>
            <div ref={zoneDropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={isZoneDropdownOpen}
                onClick={() => setIsZoneDropdownOpen((prev) => !prev)}
                className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-[16px] border bg-white text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isZoneDropdownOpen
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
                      <span>
                        {isRtl ? 'اختر منطقة أو أكثر للتدريب' : 'Select one or more training areas'}
                      </span>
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
                              toggleArea(areaEn);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation();
                                e.preventDefault();
                                toggleArea(areaEn);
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
                    isZoneDropdownOpen ? 'rotate-180 text-[#0044FC]' : ''
                  }`}
                />
              </button>

              {isZoneDropdownOpen && (
                <div className="mt-2 p-2 rounded-[16px] bg-white border border-[#C9CEDB] shadow-[0_14px_32px_-12px_rgba(10,18,48,0.22)] space-y-1 max-h-60 overflow-y-auto z-30">
                  {CANONICAL_EGYPT_REGIONS.map((reg) => {
                    const active = selectedAreas.includes(reg.en);
                    return (
                      <button
                        key={reg.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          toggleArea(reg.en);
                          setIsZoneDropdownOpen(false);
                        }}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-[12px] border text-[13px] font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                            : 'bg-transparent border-transparent text-[#0A1230] hover:bg-[#F6F7FA]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin
                            className={`w-4 h-4 ${active ? 'text-[#0044FC]' : 'text-[#5F6582]'}`}
                          />
                          <span>{isRtl ? reg.ar : reg.en}</span>
                        </span>
                        <span
                          className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#0044FC] border-[#0044FC] text-white'
                              : 'bg-white border-[#C9CEDB]'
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
          </div>

          {/* Shift Windows */}
          <div className="space-y-2">
            <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
              {isRtl ? 'فترات التدريب المتاحة' : 'Working shifts'}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {SHIFT_DEFINITIONS.map((sh) => {
                const active = selectedShifts.includes(sh.id);
                const Icon = sh.id === 'morning' ? Sun : sh.id === 'evening' ? Sunset : Moon;
                return (
                  <button
                    key={sh.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleShift(sh.id)}
                    className={`min-h-[68px] p-3 rounded-[16px] border text-start flex flex-col justify-between transition-colors cursor-pointer yd-press ${
                      active
                        ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                        : 'bg-white border-[#C9CEDB] text-[#0A1230] hover:border-[#0044FC]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[13px] font-bold">
                        {isRtl ? sh.shortLabelAr : sh.shortLabelEn}
                      </span>
                      <Icon className="w-4 h-4 shrink-0" />
                    </div>
                    <span dir="ltr" className="font-mono tabular-nums text-[11px] font-semibold">
                      {isRtl ? sh.rangeAr : sh.rangeEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Available Days */}
          <div className="space-y-2">
            <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
              {isRtl ? 'أيام العمل الأسبوعية' : 'Available days'}
            </span>
            <div className="flex flex-wrap gap-2">
              {ORDERED_WEEK_DAYS.map((d) => {
                const active = selectedWorkingDays.includes(d.dayEn);
                return (
                  <button
                    key={d.dayEn}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleWorkingDay(d.dayEn)}
                    className={`h-10 px-3.5 rounded-[20px] border text-[13px] font-bold transition-colors cursor-pointer yd-press ${
                      active
                        ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                        : 'bg-white border-[#C9CEDB] text-[#0A1230] hover:border-[#0044FC]/50'
                    }`}
                  >
                    {isRtl ? d.dayAr : d.dayEn.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pickup Points & Location */}
          <LocationPointsEditor
            compact
            title={
              isRtl
                ? 'موقعك ونقاط التجمع للمتدربين'
                : 'Map location & student pickup points'
            }
            entityName={fullName.trim() || (isRtl ? 'كابتن مدرب' : 'Coach Location')}
            locationArea={selectedAreas[0] || CANONICAL_EGYPT_REGIONS[0].en}
            address={address}
            coordinates={coordinates}
            points={points}
            onChangeAddress={(addr) => setAddress(addr)}
            onChangeCoordinates={setCoordinates}
            onChangePoints={setPoints}
            isRtl={isRtl}
          />
        </div>

        <footer className="px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            data-testid="coach-vehicle-continue-btn"
            onClick={validateVehicleStage}
            className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
          >
            <span>{isRtl ? 'متابعة' : 'Continue'}</span>
          </button>
        </footer>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 4: Final Review (Pure #FFFFFF Canvas, Matching Student Setup)
  // ═══════════════════════════════════════════════════════════════════════
  if (stage === 'review') {
    const areasDisplay = selectedAreas
      .map((a) => {
        const reg = CANONICAL_EGYPT_REGIONS.find((r) => r.en === a);
        return reg ? (isRtl ? reg.ar : reg.en) : a;
      })
      .join(' · ');

    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="coach-onboarding-review"
        className="h-[100dvh] w-full bg-white flex flex-col yd-push overflow-hidden"
      >
        <header className="sticky top-0 z-20 bg-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-3 max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            onClick={() => setStage('vehicle')}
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
              {isRtl ? 'مراجعة بياناتك' : 'Review your profile'}
            </h1>
            <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
              {isRtl
                ? 'تأكد من صحة بياناتك قبل إرسال طلب الانضمام كمدرب في دريفو.'
                : 'Confirm your details before submitting your Drevo Coach application.'}
            </p>
          </div>

          <div className="rounded-[20px] border border-[#E4E7EF] bg-[#F6F7FA] p-4 divide-y divide-[#E4E7EF] text-[14px]">
            <div className="pb-3 flex items-center justify-between gap-3">
              <span className="text-[#5F6582] font-medium">{isRtl ? 'الاسم' : 'Name'}</span>
              <span className="font-bold text-[#0A1230] text-end">{fullName}</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-[#5F6582] font-medium">
                {isRtl ? 'رقم الموبايل' : 'Mobile'}
              </span>
              <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0A1230]">
                {normalizedPhoneDisplay}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-[#5F6582] font-medium">
                {isRtl ? 'الرقم القومي' : 'National ID'}
              </span>
              <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0A1230]">
                {nationalId}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-[#5F6582] font-medium">
                {isRtl ? 'رخصة القيادة' : 'License #'}
              </span>
              <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0A1230]">
                {licenseNumber}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-[#5F6582] font-medium">{isRtl ? 'السيارة' : 'Vehicle'}</span>
              <span className="font-bold text-[#0A1230] text-end">
                {vehicleModel} ({vehicleYear}) ·{' '}
                {transmission === 'automatic'
                  ? isRtl
                    ? 'أوتوماتيك'
                    : 'Automatic'
                  : isRtl
                  ? 'مانيوال'
                  : 'Manual'}
              </span>
            </div>
            <div className="pt-3 flex items-start justify-between gap-3">
              <span className="text-[#5F6582] font-medium shrink-0">
                {isRtl ? 'مناطق العمل' : 'Areas'}
              </span>
              <span className="font-bold text-[#0044FC] text-end">{areasDisplay}</span>
            </div>
          </div>
          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-[14px] bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-[13px] font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}
        </div>

        <footer className="px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full shrink-0">
          <button
            type="button"
            data-testid="coach-submit-application-btn"
            disabled={isSubmitting}
            onClick={handleFinishOnboarding}
            className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-55 text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
          >
            <span>
              {isSubmitting
                ? isRtl
                  ? 'جارٍ إرسال الطلب...'
                  : 'Submitting...'
                : isRtl
                ? 'إرسال طلب الانضمام'
                : 'Submit application'}
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STAGE 5: Ready Screen (Matching Student scr.ready)
  // ═══════════════════════════════════════════════════════════════════════
  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      data-testid="coach-onboarding-ready"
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
            ? 'تم تسجيل طلبك بنجاح. يمكنك الآن استعراض لوحة الكابتن ومتابعة طلبات التدريب في مناطقك.'
            : 'Your coach profile has been submitted. Open your dashboard to manage availability and requests.'}
        </p>
      </div>

      <div className="px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col gap-3 shrink-0">
        <button
          type="button"
          data-testid="coach-onboarding-go-dashboard-btn"
          onClick={onComplete}
          className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] cursor-pointer yd-press text-center leading-snug break-words"
        >
          <span>{isRtl ? 'اذهب للوحة المدرب' : 'Go to Coach Dashboard'}</span>
        </button>
      </div>
    </div>
  );
};
