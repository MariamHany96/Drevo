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
} from 'lucide-react-native';
import { CobaltWaveHeader, getTopSafeOffset } from '../../components/CobaltWaveHeader';
import { DrevoLogo } from '../../components/DrevoLogo';
import { LocationPointsEditor } from '../../components/LocationPointsEditor';
import { useApp } from '../../context/MobileAppContext';
import { ApiService } from '../../core/api/apiService';
import {
  CANONICAL_EGYPT_REGIONS,
  resolveAreaBilingualLabels,
} from '../../core/booking/areaMatcher';
import {
  ORDERED_WEEK_DAYS,
  SHIFT_DEFINITIONS,
  buildAvailableSlotsFromWorkingHours,
  buildWorkingHoursFromDayShifts,
} from '../../core/booking/shiftSchedule';
import type {
  CenterPoint,
  Coordinates,
  Gender,
  Instructor,
  ShiftId,
  TransmissionType,
} from '../../core/types';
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
} from '../../core/validation/egyptianValidation';
import { triggerHaptic } from '../../services/nativeBridge';
import { resolveHubCoordinatesForArea } from '../../services/studentLocation';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface InstructorOnboardingFlowProps {
  onComplete: () => void;
  onCancel?: () => void;
  initialFullName?: string;
  initialVerifiedPhone?: string;
  initialStep?: 1 | 2 | 3 | 4;
}

type CoachStage = 'register' | 'otp' | 'profile' | 'vehicle' | 'review' | 'ready';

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
  const otpInputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  // Step 2: Profile & Credentials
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
  const [address, setAddress] = useState('');
  const [coordinates, setCoordinates] = useState<Coordinates>(() =>
    resolveHubCoordinatesForArea(CANONICAL_EGYPT_REGIONS[0].en)
  );
  const [points, setPoints] = useState<CenterPoint[]>([]);
  const [step3Error, setStep3Error] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
          ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح'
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
      setOtpError(
        e?.message || (isRtl ? 'تعذر التحقق من الرمز' : 'Verification failed')
      );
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
      setStep2Error(
        isRtl ? genderCheck.errorAr || 'يرجى اختيار النوع' : genderCheck.errorEn || 'Select gender'
      );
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
        setStep3Error(
          isRtl ? addrCheck.errorAr || 'العنوان غير صالح' : addrCheck.errorEn || 'Invalid address'
        );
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
      setSubmitError(
        isRtl ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number'
      );
      return;
    }
    const nidCheck = validateEgyptianNationalId(nationalId, { minAge: 21, maxAge: 70 });
    if (!nidCheck.valid) {
      setSubmitError(
        isRtl ? nidCheck.errorAr || 'الرقم القومي غير صحيح' : nidCheck.errorEn || 'Invalid National ID'
      );
      return;
    }
    const licenseCheck = validateEgyptianLicenseNumber(licenseNumber);
    if (!licenseCheck.valid) {
      setSubmitError(
        isRtl ? licenseCheck.errorAr || 'رقم الرخصة غير صحيح' : licenseCheck.errorEn || 'Invalid license number'
      );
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
  const topOffset = getTopSafeOffset() + 10;

  // STAGE 1 & OTP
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
                      ? 'انضم كمدرب دريفو'
                      : 'Join as a Drevo Coach'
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
                      placeholder={isRtl ? 'مثال: كابتن كريم منصور' : 'e.g. Capt. Karim Mansour'}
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
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // STAGE 2: Coach Profile & License
  if (stage === 'profile') {
    return (
      <KeyboardAvoidingView
        style={styles.whiteRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.whiteHeader, rtlRow(isRtl), { paddingTop: topOffset }]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => {
              if (initialStep === 2 && onCancel) {
                onCancel();
              } else {
                setStage('register');
              }
            }}
            style={styles.whiteBackBtn}
          >
            <ArrowLeft size={22} color={DREVO_COLORS.ink} style={rtlFlip(isRtl)} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            style={[styles.whiteLangBtn, rtlRow(isRtl)]}
          >
            <Globe size={16} color={DREVO_COLORS.cobalt} />
            <Text style={styles.whiteLangText}>
              {language === 'en' ? 'عربي' : 'English'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.setupScrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ gap: 6 }}>
            <Text style={[styles.setupTitle, rtlText(isRtl)]}>
              {isRtl ? 'بيانات الكابتن والرخصة' : 'Your coach profile'}
            </Text>
            <Text style={[styles.setupSub, rtlText(isRtl)]}>
              {isRtl
                ? 'أدخل بياناتك الرسمية ورخصة القيادة لمطابقتك مع المتدربين بثقة.'
                : 'Share your license details so learners can book with verified trust.'}
            </Text>
          </View>

          {step2Error ? (
            <View style={[styles.errBanner, rtlRow(isRtl)]}>
              <AlertCircle size={16} color={DREVO_COLORS.crimson} />
              <Text style={[styles.errBannerText, rtlText(isRtl)]}>{step2Error}</Text>
            </View>
          ) : null}

          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'النوع' : 'Gender'}
            </Text>
            <View style={[styles.chipRow, rtlRow(isRtl)]}>
              {[
                { id: 'male' as const, en: 'Male coach', ar: 'مدرب (ذكر)' },
                { id: 'female' as const, en: 'Female coach', ar: 'مدربة (أنثى)' },
              ].map((g) => {
                const active = gender === g.id;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={g.id}
                    activeOpacity={0.82}
                    onPress={() => setGender(g.id)}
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
          </View>

          <View style={{ gap: 6 }}>
            <View style={[styles.transHeaderRow, rtlRow(isRtl)]}>
              <Text style={styles.sectionLabel}>
                {isRtl ? 'الرقم القومي المصري' : 'Egyptian National ID'}
              </Text>
              <Text style={styles.counterLabel}>{nationalId.length}/14</Text>
            </View>
            <TextInput
              value={nationalId}
              onChangeText={(txt: string) => {
                setNationalId(toAsciiDigits(txt).replace(/\D/g, '').slice(0, 14));
                if (step2Error) setStep2Error(null);
              }}
              keyboardType="number-pad"
              maxLength={14}
              placeholder="28503140101923"
              placeholderTextColor="#5F658299"
              style={[styles.textInput, { textAlign: 'left' }]}
            />
            {nidPreview?.valid ? (
              <Text style={[styles.nidVerifiedText, rtlText(isRtl)]}>
                {isRtl
                  ? `✓ تم التحقق من الرقم القومي · ${nidPreview.governorateAr} · السن ${nidPreview.age} سنة`
                  : `✓ Verified National ID · ${nidPreview.governorateEn} · Age ${nidPreview.age}`}
              </Text>
            ) : null}
          </View>

          <View style={{ gap: 6 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'رقم رخصة القيادة' : 'Driving license number'}
            </Text>
            <TextInput
              value={licenseNumber}
              onChangeText={(txt: string) => {
                setLicenseNumber(toAsciiDigits(txt));
                if (step2Error) setStep2Error(null);
              }}
              maxLength={20}
              placeholder="EGY-DL-881290"
              placeholderTextColor="#5F658299"
              style={[styles.textInput, { textAlign: 'left' }]}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'سنوات الخبرة في التدريب' : 'Years of coaching experience'}
            </Text>
            <TextInput
              value={experienceYears}
              onChangeText={(txt: string) => {
                setExperienceYears(toAsciiDigits(txt).replace(/\D/g, '').slice(0, 2));
                if (step2Error) setStep2Error(null);
              }}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="5"
              placeholderTextColor="#5F658299"
              style={[styles.textInput, { textAlign: 'left' }]}
            />
          </View>
        </ScrollView>

        <View style={styles.whiteFooter}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={validateProfileStage}
            style={[styles.primaryBtn, DREVO_SHADOWS.button]}
          >
            <Text style={styles.primaryBtnText}>{isRtl ? 'متابعة' : 'Continue'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // STAGE 3: Vehicle, Areas, Working Shifts, Days & Map Points
  if (stage === 'vehicle') {
    return (
      <KeyboardAvoidingView
        style={styles.whiteRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.whiteHeader, rtlRow(isRtl), { paddingTop: topOffset }]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => setStage('profile')}
            style={styles.whiteBackBtn}
          >
            <ArrowLeft size={22} color={DREVO_COLORS.ink} style={rtlFlip(isRtl)} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            style={[styles.whiteLangBtn, rtlRow(isRtl)]}
          >
            <Globe size={16} color={DREVO_COLORS.cobalt} />
            <Text style={styles.whiteLangText}>
              {language === 'en' ? 'عربي' : 'English'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.setupScrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ gap: 6 }}>
            <Text style={[styles.setupTitle, rtlText(isRtl)]}>
              {isRtl ? 'إعدادات السيارة والمناطق' : 'Your vehicle & schedule'}
            </Text>
            <Text style={[styles.setupSub, rtlText(isRtl)]}>
              {isRtl
                ? 'حدد سيارة التدريب والمناطق والمواعيد المناسبة لك.'
                : 'Set your training car, coverage areas, and available shifts.'}
            </Text>
          </View>

          {step3Error ? (
            <View style={[styles.errBanner, rtlRow(isRtl)]}>
              <AlertCircle size={16} color={DREVO_COLORS.crimson} />
              <Text style={[styles.errBannerText, rtlText(isRtl)]}>{step3Error}</Text>
            </View>
          ) : null}

          <View style={[styles.vehicleRow, rtlRow(isRtl)]}>
            <View style={{ flex: 2, gap: 6 }}>
              <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
                {isRtl ? 'موديل السيارة' : 'Vehicle model'}
              </Text>
              <TextInput
                value={vehicleModel}
                onChangeText={(txt: string) => {
                  setVehicleModel(txt);
                  if (step3Error) setStep3Error(null);
                }}
                placeholder="Hyundai Elantra CN7"
                placeholderTextColor="#5F658299"
                style={[styles.textInput, rtlText(isRtl)]}
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
                {isRtl ? 'سنة الصنع' : 'Year'}
              </Text>
              <TextInput
                value={vehicleYear}
                onChangeText={(txt: string) => {
                  setVehicleYear(toAsciiDigits(txt).replace(/\D/g, '').slice(0, 4));
                  if (step3Error) setStep3Error(null);
                }}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="2023"
                placeholderTextColor="#5F658299"
                style={[styles.textInput, { textAlign: 'left' }]}
              />
            </View>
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
                descEn: 'Smooth city driving — ideal for most learners',
                descAr: 'قيادة سلسة ومريحة — مناسبة لمعظم المتدربين',
              },
              {
                id: 'manual' as const,
                en: 'Manual',
                ar: 'مانيوال',
                descEn: 'Full clutch & gear control — qualifies for all licenses',
                descAr: 'تحكم كامل بالفتيس والدبرياج — تؤهل لكل الرخص',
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
                  ]}
                >
                  <View style={styles.transIconBox}>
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

          {/* Coverage Areas Dropdown */}
          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'مناطق التدريب' : 'Coverage areas'}
            </Text>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setIsZoneDropdownOpen((prev) => !prev)}
              style={[
                styles.dropdownTrigger,
                rtlRow(isRtl),
                isZoneDropdownOpen && { borderColor: DREVO_COLORS.cobalt },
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
                          onPress={() => toggleArea(areaEn)}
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
                color={isZoneDropdownOpen ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
              />
            </TouchableOpacity>

            {isZoneDropdownOpen && (
              <View style={[styles.dropdownMenu, DREVO_SHADOWS.card]}>
                {CANONICAL_EGYPT_REGIONS.map((reg) => {
                  const active = selectedAreas.includes(reg.en);
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={reg.key}
                      activeOpacity={0.8}
                      onPress={() => {
                        toggleArea(reg.en);
                        setIsZoneDropdownOpen(false);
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
          </View>

          {/* Shift Windows */}
          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'فترات التدريب المتاحة' : 'Working shifts'}
            </Text>
            <View style={[styles.shiftsGrid, rtlRow(isRtl)]}>
              {SHIFT_DEFINITIONS.map((sh) => {
                const active = selectedShifts.includes(sh.id);
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={sh.id}
                    activeOpacity={0.82}
                    onPress={() => toggleShift(sh.id)}
                    style={[
                      styles.shiftCard,
                      active ? styles.shiftCardActive : styles.shiftCardIdle,
                    ]}
                  >
                    <View style={[styles.shiftTopRow, rtlRow(isRtl)]}>
                      <Text
                        style={[
                          styles.shiftLabel,
                          active && { color: DREVO_COLORS.cobalt },
                        ]}
                      >
                        {isRtl ? sh.shortLabelAr : sh.shortLabelEn}
                      </Text>
                      {sh.id === 'morning' ? (
                        <Sun
                          size={16}
                          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.ink}
                        />
                      ) : sh.id === 'evening' ? (
                        <Sunset
                          size={16}
                          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.ink}
                        />
                      ) : (
                        <Moon
                          size={16}
                          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.ink}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.shiftRange,
                        active && { color: DREVO_COLORS.cobalt },
                      ]}
                    >
                      {isRtl ? sh.rangeAr : sh.rangeEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Available Days */}
          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl ? 'أيام العمل الأسبوعية' : 'Available days'}
            </Text>
            <View style={[styles.daysRow, rtlRow(isRtl)]}>
              {ORDERED_WEEK_DAYS.map((d) => {
                const active = selectedWorkingDays.includes(d.dayEn);
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={d.dayEn}
                    activeOpacity={0.8}
                    onPress={() => toggleWorkingDay(d.dayEn)}
                    style={[
                      styles.dayChip,
                      active ? styles.dayChipActive : styles.dayChipIdle,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayChipText,
                        active && { color: DREVO_COLORS.cobalt },
                      ]}
                    >
                      {isRtl ? d.dayAr : d.dayEn.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Map Location & Student Pickup Points */}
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
        </ScrollView>

        <View style={styles.whiteFooter}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={validateVehicleStage}
            style={[styles.primaryBtn, DREVO_SHADOWS.button]}
          >
            <Text style={styles.primaryBtnText}>{isRtl ? 'متابعة' : 'Continue'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // STAGE 4: Final Review
  if (stage === 'review') {
    const areasDisplay = selectedAreas
      .map((a) => {
        const reg = CANONICAL_EGYPT_REGIONS.find((r) => r.en === a);
        return reg ? (isRtl ? reg.ar : reg.en) : a;
      })
      .join(' · ');

    return (
      <View style={styles.whiteRoot}>
        <View style={[styles.whiteHeader, rtlRow(isRtl), { paddingTop: topOffset }]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => setStage('vehicle')}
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
              {isRtl ? 'مراجعة بياناتك' : 'Review your profile'}
            </Text>
            <Text style={[styles.setupSub, rtlText(isRtl)]}>
              {isRtl
                ? 'تأكد من صحة بياناتك قبل إرسال طلب الانضمام كمدرب في دريفو.'
                : 'Confirm your details before submitting your Drevo Coach application.'}
            </Text>
          </View>

          <View style={styles.reviewCard}>
            <View style={[styles.reviewRow, rtlRow(isRtl)]}>
              <Text style={styles.reviewKey}>{isRtl ? 'الاسم' : 'Name'}</Text>
              <Text style={styles.reviewVal}>{fullName}</Text>
            </View>
            <View style={styles.reviewDivider} />
            <View style={[styles.reviewRow, rtlRow(isRtl)]}>
              <Text style={styles.reviewKey}>{isRtl ? 'رقم الموبايل' : 'Mobile'}</Text>
              <Text style={styles.reviewVal}>{normalizedPhoneDisplay}</Text>
            </View>
            <View style={styles.reviewDivider} />
            <View style={[styles.reviewRow, rtlRow(isRtl)]}>
              <Text style={styles.reviewKey}>{isRtl ? 'الرقم القومي' : 'National ID'}</Text>
              <Text style={styles.reviewVal}>{nationalId}</Text>
            </View>
            <View style={styles.reviewDivider} />
            <View style={[styles.reviewRow, rtlRow(isRtl)]}>
              <Text style={styles.reviewKey}>{isRtl ? 'رخصة القيادة' : 'License #'}</Text>
              <Text style={styles.reviewVal}>{licenseNumber}</Text>
            </View>
            <View style={styles.reviewDivider} />
            <View style={[styles.reviewRow, rtlRow(isRtl)]}>
              <Text style={styles.reviewKey}>{isRtl ? 'السيارة' : 'Vehicle'}</Text>
              <Text style={styles.reviewVal}>
                {vehicleModel} ({vehicleYear}) ·{' '}
                {transmission === 'automatic'
                  ? isRtl
                    ? 'أوتوماتيك'
                    : 'Automatic'
                  : isRtl
                  ? 'مانيوال'
                  : 'Manual'}
              </Text>
            </View>
            <View style={styles.reviewDivider} />
            <View style={[styles.reviewRow, rtlRow(isRtl)]}>
              <Text style={styles.reviewKey}>{isRtl ? 'مناطق العمل' : 'Areas'}</Text>
              <Text style={[styles.reviewVal, { color: DREVO_COLORS.cobalt, flex: 1, textAlign: isRtl ? 'left' : 'right' }]}>
                {areasDisplay}
              </Text>
            </View>
          </View>

          {submitError ? (
            <View style={[styles.errBanner, rtlRow(isRtl)]}>
              <AlertCircle size={16} color={DREVO_COLORS.crimson} />
              <Text style={[styles.errBannerText, rtlText(isRtl)]}>{submitError}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.whiteFooter}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            disabled={isSubmitting}
            onPress={handleFinishOnboarding}
            style={[
              styles.primaryBtn,
              DREVO_SHADOWS.button,
              isSubmitting && { opacity: 0.55 },
            ]}
          >
            <Text style={styles.primaryBtnText}>
              {isSubmitting
                ? isRtl
                  ? 'جارٍ إرسال الطلب...'
                  : 'Submitting...'
                : isRtl
                ? 'إرسال طلب الانضمام'
                : 'Submit application'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // STAGE 5: Ready Screen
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
            ? 'تم تسجيل طلبك بنجاح. يمكنك الآن استعراض لوحة الكابتن ومتابعة طلبات التدريب في مناطقك.'
            : 'Your coach profile has been submitted. Open your dashboard to manage availability and requests.'}
        </Text>
      </View>

      <View style={styles.readyFooter}>
        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.85}
          onPress={onComplete}
          style={[styles.primaryBtn, DREVO_SHADOWS.button]}
        >
          <Text style={styles.primaryBtnText}>
            {isRtl ? 'اذهب للوحة المدرب' : 'Go to Coach Dashboard'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  canvasRoot: { flex: 1, backgroundColor: DREVO_COLORS.canvas },
  authNavRow: { alignItems: 'center', gap: 12 },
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
  authLangText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  authTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#FFFFFF',
  },
  authSub: { fontSize: 15, lineHeight: 22, fontWeight: '500', color: '#DCE4FF' },
  overlapWrap: { flex: 1, marginTop: -64, paddingHorizontal: 20, zIndex: 4 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: DREVO_RADII.cardLg,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 24,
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
  errBannerText: { flex: 1, fontSize: 12, fontWeight: '600', color: DREVO_COLORS.crimson },
  fieldLabel: { fontSize: 14, fontWeight: '700', color: DREVO_COLORS.ink, marginBottom: 6 },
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
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  countryEg: { fontSize: 14, fontWeight: '600', color: DREVO_COLORS.inkMuted },
  countryCode: { fontSize: 15, fontWeight: '700', color: DREVO_COLORS.ink },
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
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  liveBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.emerald,
    alignItems: 'flex-start',
    gap: 10,
  },
  bannerTitle: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.9)' },
  sandboxBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sandboxCarrier: { fontSize: 10, color: 'rgba(255,255,255,0.65)' },
  sandboxText: { fontSize: 12, color: '#FFFFFF', marginTop: 2 },
  useCodeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.amber,
  },
  useCodeText: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.ink },
  otpErrBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F5C2BE',
  },
  otpErrText: { fontSize: 12, fontWeight: '600', color: DREVO_COLORS.crimson, textAlign: 'center' },
  otpRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 8 },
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
  resendBtn: { height: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', gap: 6 },
  resendText: { fontSize: 15, fontWeight: '700', color: DREVO_COLORS.cobalt },
  timerText: { fontSize: 13, fontWeight: '500', color: DREVO_COLORS.inkMuted },
  whiteRoot: { flex: 1, backgroundColor: '#FFFFFF' },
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
  whiteLangBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    gap: 6,
  },
  whiteLangText: { fontSize: 13, fontWeight: '700', color: DREVO_COLORS.ink },
  setupScrollContent: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24, gap: 20 },
  setupTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: DREVO_COLORS.ink,
  },
  setupSub: { fontSize: 15, lineHeight: 22, fontWeight: '500', color: DREVO_COLORS.inkSecondary },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: DREVO_COLORS.ink },
  counterLabel: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  nidVerifiedText: { fontSize: 12, fontWeight: '600', color: DREVO_COLORS.emerald },
  chipRow: { flexWrap: 'wrap', gap: 8 },
  genderChip: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderChipActive: { backgroundColor: '#DBEAFE', borderColor: DREVO_COLORS.cobalt },
  genderChipIdle: { backgroundColor: '#FFFFFF', borderColor: DREVO_COLORS.borderStrong },
  genderChipText: { fontSize: 14, fontWeight: '700', color: DREVO_COLORS.ink },
  vehicleRow: { gap: 10 },
  transHeaderRow: { alignItems: 'center', justifyContent: 'space-between' },
  keyPrefTag: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.cobalt },
  transCard: {
    minHeight: 72,
    padding: 16,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    gap: 14,
  },
  transCardActive: { backgroundColor: '#DBEAFE', borderColor: DREVO_COLORS.cobalt },
  transCardIdle: { backgroundColor: '#F8FAFC', borderColor: '#D8DEEA' },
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
  transTitle: { fontSize: 16, fontWeight: '800', color: DREVO_COLORS.ink },
  transDesc: { fontSize: 12, fontWeight: '500', color: DREVO_COLORS.inkMuted, lineHeight: 17 },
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
  selectedTagsWrap: { flex: 1, flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  placeholderRow: { alignItems: 'center', gap: 6 },
  placeholderText: { fontSize: 14, fontWeight: '500', color: DREVO_COLORS.inkMuted },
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
  areaTagText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.cobalt },
  areaTagClose: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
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
  dropdownItemActive: { backgroundColor: '#DBEAFE', borderColor: DREVO_COLORS.cobalt },
  dropdownItemLeft: { alignItems: 'center', gap: 8 },
  dropdownItemText: { fontSize: 13, fontWeight: '700', color: DREVO_COLORS.ink },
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
  inlineErr: { fontSize: 13, fontWeight: '600', color: DREVO_COLORS.crimson },
  shiftsGrid: { gap: 8 },
  shiftCard: {
    flex: 1,
    minHeight: 68,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  shiftCardActive: { backgroundColor: '#DBEAFE', borderColor: DREVO_COLORS.cobalt },
  shiftCardIdle: { backgroundColor: '#FFFFFF', borderColor: DREVO_COLORS.borderStrong },
  shiftTopRow: { alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  shiftLabel: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.ink },
  shiftRange: { fontSize: 10, fontWeight: '600', color: DREVO_COLORS.inkMuted },
  daysRow: { flexWrap: 'wrap', gap: 8 },
  dayChip: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipActive: { backgroundColor: '#DBEAFE', borderColor: DREVO_COLORS.cobalt },
  dayChipIdle: { backgroundColor: '#FFFFFF', borderColor: DREVO_COLORS.borderStrong },
  dayChipText: { fontSize: 13, fontWeight: '700', color: DREVO_COLORS.ink },
  reviewCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    padding: 16,
    gap: 12,
  },
  reviewRow: { alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  reviewDivider: { height: 1, backgroundColor: DREVO_COLORS.border },
  reviewKey: { fontSize: 14, fontWeight: '500', color: DREVO_COLORS.inkMuted },
  reviewVal: { fontSize: 14, fontWeight: '700', color: DREVO_COLORS.ink },
  whiteFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  readyRoot: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'space-between' },
  readyCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 16 },
  readyCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyTitle: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: DREVO_COLORS.ink, textAlign: 'center' },
  readySub: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    maxWidth: 310,
  },
  readyFooter: { paddingHorizontal: 24, paddingBottom: 32, gap: 12 },
});
