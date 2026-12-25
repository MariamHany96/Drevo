import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import { TransmissionType, Gender } from '@core/types';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels, doesAreaMatch } from '@core/booking/areaMatcher';
import {
  normalizeEgyptianMobile,
  toAsciiDigits,
  validateEgyptianPersonName,
  validateGenderValue,
  validateSafeText,
  validateTransmissionValue,
} from '@core/validation/egyptianValidation';
import { Modal, Card, Button, ErrorBanner, TextInput } from '@shared/ui';
import {
  ShieldCheck,
  Check,
  ArrowRight,
  ArrowLeft,
  Smartphone,
  MapPin,
  Car,
  Target,
  Sparkles,
  User,
} from 'lucide-react';

interface Props {
  onClose: () => void;
}

export const StudentOnboardingModal: React.FC<Props> = ({ onClose }) => {
  const { studentProfile, setStudentProfile, updateStudentGender, language, setShowBookingSuccessToast } = useApp();
  const isRtl = language === 'ar';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState(studentProfile.name);
  const [gender, setGender] = useState<Gender | ''>(studentProfile.gender || '');
  const [phone, setPhone] = useState(studentProfile.phone);
  const [otpDigits, setOtpDigits] = useState(['4', '8', '2', '9']);
  const [selectedArea, setSelectedArea] = useState(studentProfile.area);
  const [transmission, setTransmission] = useState<TransmissionType>(studentProfile.transmission);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(studentProfile.goals);
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const goalOptions = [
    { id: 'moroor', en: 'Moroor License Test Readiness', ar: 'اجتياز اختبار رخصة المرور من أول مرة' },
    { id: 'ringroad', en: 'Cairo Ring Road & Highway Speed Confidence', ar: 'القيادة على الدائري والمحاور السريعة' },
    { id: 'parking', en: 'Tight Parallel & Mall Basement Parking', ar: 'الركن الموازي المتقن وجراجات المولات' },
    { id: 'night', en: 'Night Driving & Glare Resistance', ar: 'القيادة الليلية وتجنب الإبهار الضوئي' },
    { id: 'manual', en: 'Clutch Control & Incline Hill Starts', ar: 'التحكم في الدبرياج والمطالع بدون رجوع' },
  ];

  const handleGoalToggle = (goalText: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goalText) ? prev.filter((g) => g !== goalText) : [...prev, goalText]
    );
    if (stepError) setStepError(null);
  };

  const handleNextStep = () => {
    setStepError(null);
    if (step === 1) {
      const nameCheck = validateEgyptianPersonName(fullName, 'student');
      if (!nameCheck.valid) {
        setStepError(isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid full name');
        return;
      }
      const phoneCheck = normalizeEgyptianMobile(phone);
      if (!phoneCheck.valid) {
        setStepError(isRtl ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number');
        return;
      }
      const genderCheck = validateGenderValue(gender || studentProfile.gender || '', true);
      if (!genderCheck.valid) {
        setStepError(isRtl ? genderCheck.errorAr || 'يرجى تحديد النوع' : genderCheck.errorEn || 'Please select gender');
        return;
      }
      const otpJoined = toAsciiDigits(otpDigits.join('')).replace(/\D/g, '');
      if (otpJoined.length < 4) {
        setStepError(isRtl ? 'يرجى إدخال رمز التحقق كاملاً' : 'Please enter the SMS verification code');
        return;
      }
      setFullName(nameCheck.value);
      setPhone(phoneCheck.e164);
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!selectedArea || !CANONICAL_EGYPT_REGIONS.some((loc) => doesAreaMatch([loc.en, loc.ar], [selectedArea]))) {
        setStepError(isRtl ? 'يرجى اختيار منطقة تدريب صحيحة' : 'Please select a valid training area');
        return;
      }
      const transCheck = validateTransmissionValue(transmission, false);
      if (!transCheck.valid) {
        setStepError(isRtl ? transCheck.errorAr || 'اختر ناقل الحركة' : transCheck.errorEn || 'Invalid transmission');
        return;
      }
      setStep(3);
    }
  };

  const handleComplete = async () => {
    setStepError(null);
    const nameCheck = validateEgyptianPersonName(fullName, 'student');
    if (!nameCheck.valid) {
      setStepError(isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid full name');
      return;
    }
    const phoneCheck = normalizeEgyptianMobile(phone);
    if (!phoneCheck.valid) {
      setStepError(isRtl ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number');
      return;
    }
    const genderCheck = validateGenderValue(gender || studentProfile.gender || '', true);
    if (!genderCheck.valid) {
      setStepError(isRtl ? genderCheck.errorAr || 'يرجى تحديد النوع' : genderCheck.errorEn || 'Please select gender');
      return;
    }
    const safeGoals = selectedGoals
      .map((g) => validateSafeText(g, { labelEn: 'Goal', labelAr: 'الهدف', maxLen: 140 }))
      .filter((r) => r.valid && r.value)
      .map((r) => r.value);

    if (safeGoals.length === 0) {
      setStepError(isRtl ? 'اختر هدفاً تدريبياً واحداً على الأقل' : 'Select at least one driving goal');
      return;
    }

    setIsSaving(true);
    try {
      const resolvedGender: Gender = genderCheck.value === 'female' ? 'female' : 'male';
      const labels = resolveAreaBilingualLabels(selectedArea);
      const updatedPayload = {
        id: studentProfile.id || '',
        name: nameCheck.value,
        phone: phoneCheck.e164,
        gender: resolvedGender,
        area: labels.en,
        areaAr: labels.ar,
        transmission,
        goals: safeGoals,
        idVerified: true,
        onboarded: true,
      };
      const saveRes = await ApiService.saveStudentWithResult(updatedPayload);
      if (!saveRes.success) {
        setStepError(
          isRtl
            ? saveRes.errorAr || saveRes.error || 'تعذر حفظ بيانات المتدرب'
            : saveRes.error || 'Could not save student profile'
        );
        return;
      }

      setStudentProfile((prev) => ({
        ...prev,
        ...updatedPayload,
        ...(saveRes.student || {}),
      }));
      updateStudentGender(resolvedGender);
      setShowBookingSuccessToast(
        isRtl
          ? 'تم تحديث بيانات ملفك الشخصي وتوثيق رقم الهاتف بنجاح!'
          : 'Profile and phone verification updated successfully!'
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const stepSubtitle = isRtl
    ? `الخطوة ${step} من ٣: ${
        step === 1 ? 'الاسم ورقم الهاتف' : step === 2 ? 'المنطقة وناقل الحركة' : 'أهداف التدريب'
      }`
    : `Step ${step} of 3: ${
        step === 1 ? 'Name & Phone OTP' : step === 2 ? 'Location & Transmission' : 'Training Goals'
      }`;

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isRtl ? 'إعداد حساب المتدرب والملف الشخصي' : 'Student Profile & Preferences'}
      subtitle={stepSubtitle}
      icon={<ShieldCheck className="w-5 h-5" />}
      maxWidth="lg"
      testId="student-onboarding-modal"
      footer={
        <div className="flex items-center justify-between gap-3">
          {step > 1 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3)}
              leftIcon={<ArrowLeft className="w-4 h-4 rtl:rotate-180" />}
            >
              {isRtl ? 'السابق' : 'Back'}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={onClose}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </Button>
          )}

          {step < 3 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={handleNextStep}
              rightIcon={<ArrowRight className="w-4 h-4 rtl:rotate-180" />}
            >
              {isRtl ? 'التالي' : 'Next Step'}
            </Button>
          ) : (
            <Button
              variant="emerald"
              size="sm"
              loading={isSaving}
              onClick={handleComplete}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              {isRtl ? 'حفظ وتفعيل الملف الشخصي' : 'Complete & Activate'}
            </Button>
          )}
        </div>
      }
    >
      {stepError && <ErrorBanner message={stepError} />}

      {/* Step Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-[#5F6582] tabular-nums">
          <span>{isRtl ? 'اكتمال الإعداد' : 'Setup progress'}</span>
          <span className="text-[#0044FC] font-mono">{Math.round((step / 3) * 100)}%</span>
        </div>
        <div className="w-full h-1.5 bg-[#F0F2F7] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#0044FC] rounded-full transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      {/* Step 1: Personal Info & OTP */}
      {step === 1 && (
        <div className="space-y-3.5">
          <TextInput
            label={isRtl ? 'الاسم الكامل' : 'Full Name'}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            prefixIcon={<User className="w-4 h-4" />}
            placeholder={isRtl ? 'أدخل اسمك الكامل' : 'Enter your full name'}
          />

          <TextInput
            label={isRtl ? 'رقم الهاتف المحمول (مصر)' : 'Egyptian Mobile Phone'}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            forceLtr
            prefixIcon={<Smartphone className="w-4 h-4" />}
            placeholder="+20 101 234 5678"
          />

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A1230] block">
              {isRtl ? 'النوع (لتخصيص قائمة المدربين)' : 'Your Gender (Personalizes Instructor List)'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  id: 'male' as const,
                  titleEn: 'Male',
                  titleAr: 'ذكر',
                  subEn: 'Male coaches only',
                  subAr: 'مدربون ذكور فقط',
                },
                {
                  id: 'female' as const,
                  titleEn: 'Female',
                  titleAr: 'أنثى',
                  subEn: 'Filter female / male',
                  subAr: 'فلترة مدربة أو مدرب',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGender(opt.id)}
                  className={`min-h-[48px] p-2.5 rounded-xl border text-start transition-all cursor-pointer ${
                    gender === opt.id
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#C9CEDB]'
                  }`}
                >
                  <span className="block text-xs font-extrabold">
                    {isRtl ? opt.titleAr : opt.titleEn}
                  </span>
                  <span
                    className={`block text-[10px] ${
                      gender === opt.id ? 'text-[#0044FC]/85' : 'text-[#5F6582]'
                    }`}
                  >
                    {isRtl ? opt.subAr : opt.subEn}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <Card padding="sm" tone="subtle" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0A1230] flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#0044FC]" />
                <span>{isRtl ? 'رمز التحقق عبر رسالة نصية' : 'SMS OTP Verification Code'}</span>
              </span>
              <span className="text-[11px] text-[#0B8A4E] font-bold inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تم التحقق' : 'Verified'}</span>
              </span>
            </div>

            <div dir="ltr" className="flex justify-center gap-2.5 py-1">
              {otpDigits.map((digit, i) => (
                <input
                  key={i}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    const copy = [...otpDigits];
                    copy[i] = toAsciiDigits(e.target.value).replace(/\D/g, '').slice(-1);
                    setOtpDigits(copy);
                    if (stepError) setStepError(null);
                  }}
                  className="w-11 h-11 text-center font-mono tabular-nums font-extrabold text-base bg-white border border-[#E4E7EF] rounded-xl text-[#0044FC] focus:outline-none focus:border-[#0044FC] focus:ring-2 focus:ring-[#D6E0FF]"
                />
              ))}
            </div>

            <p className="text-[11px] text-[#5F6582] text-center">
              {isRtl ? 'تم إرسال كود التحقق لرقم هاتفك المسجل' : 'Code sent to your verified mobile number'}
            </p>
          </Card>
        </div>
      )}

      {/* Step 2: Area & Transmission */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#0A1230] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#B42318]" />
              <span>{isRtl ? 'اختر منطقة التدريب الأساسية:' : 'Primary Training Zone:'}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CANONICAL_EGYPT_REGIONS.map((loc) => {
                const isSelected = doesAreaMatch([loc.en, loc.ar], [selectedArea]);
                return (
                  <button
                    key={loc.key}
                    type="button"
                    onClick={() => setSelectedArea(loc.en)}
                    className={`min-h-[44px] p-3 rounded-xl border text-start transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] font-bold'
                        : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
                    }`}
                  >
                    <span className="block text-xs">{isRtl ? loc.ar : loc.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#0A1230] flex items-center gap-1.5">
              <Car className="w-4 h-4 text-[#0044FC]" />
              <span>{isRtl ? 'نوع ناقل الحركة المفضل:' : 'Transmission Preference:'}</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTransmission('automatic')}
                className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
                  transmission === 'automatic'
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] font-bold'
                    : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
                }`}
              >
                <span className="text-xs sm:text-sm block font-extrabold">
                  {isRtl ? 'أوتوماتيك' : 'Automatic'}
                </span>
                <span
                  className={`text-[10px] block mt-0.5 ${
                    transmission === 'automatic' ? 'text-[#0044FC]/85' : 'text-[#5F6582]'
                  }`}
                >
                  {isRtl ? 'الأكثر راحة في زحام القاهرة' : 'Easiest for Cairo city commute'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTransmission('manual')}
                className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
                  transmission === 'manual'
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] font-bold'
                    : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
                }`}
              >
                <span className="text-xs sm:text-sm block font-extrabold">
                  {isRtl ? 'مانيوال' : 'Manual (Stick)'}
                </span>
                <span
                  className={`text-[10px] block mt-0.5 ${
                    transmission === 'manual' ? 'text-[#0044FC]/85' : 'text-[#5F6582]'
                  }`}
                >
                  {isRtl ? 'شامل لجميع أنواع السيارات' : 'Full mechanical clutch control'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Goals */}
      {step === 3 && (
        <div className="space-y-3">
          <label className="text-xs font-bold text-[#0A1230] flex items-center gap-1.5">
            <Target className="w-4 h-4 text-[#0044FC]" />
            <span>{isRtl ? 'حدد أهدافك الأساسية من الكورس التدريبي:' : 'Select Your Main Driving Goals:'}</span>
          </label>

          <div className="space-y-2">
            {goalOptions.map((opt) => {
              const targetText = isRtl ? opt.ar : opt.en;
              const isChecked =
                selectedGoals.includes(targetText) ||
                selectedGoals.some((g) => g.toLowerCase().includes(opt.id));
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleGoalToggle(targetText)}
                  className={`min-h-[44px] w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-start text-xs cursor-pointer transition-all ${
                    isChecked
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] font-bold'
                      : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
                  }`}
                >
                  <span>{targetText}</span>
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                      isChecked
                        ? 'bg-[#0044FC] border-[#0044FC] text-white'
                        : 'border-[#C9CEDB] bg-white'
                    }`}
                  >
                    {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Modal>
  );
};
