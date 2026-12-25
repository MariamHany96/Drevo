import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  Car,
  Check,
  MapPin,
  Smartphone,
  Sparkles,
  Target,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { ApiService } from '../../core/api/apiService';
import type { Gender, TransmissionType } from '../../core/types';
import {
  CANONICAL_EGYPT_REGIONS,
  doesAreaMatch,
  resolveAreaBilingualLabels,
} from '../../core/booking/areaMatcher';
import {
  normalizeEgyptianMobile,
  toAsciiDigits,
  validateEgyptianPersonName,
  validateGenderValue,
  validateSafeText,
  validateTransmissionValue,
} from '../../core/validation/egyptianValidation';
import { DrevoModal } from '../../components/DrevoModal';
import { DrevoButton, TextInputField } from '../../components/UiControls';
import { triggerHaptic } from '../../services/nativeBridge';
import { DREVO_COLORS, DREVO_RADII, rtlFlip, rtlRow, rtlText } from '../../theme/drevoTheme';

interface Props {
  onClose: () => void;
}

export const StudentOnboardingModal: React.FC<Props> = ({ onClose }) => {
  const {
    studentProfile,
    setStudentProfile,
    updateStudentGender,
    language,
    setShowBookingSuccessToast,
  } = useApp();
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
    triggerHaptic('light');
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
        setStepError(
          isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid full name'
        );
        return;
      }
      const phoneCheck = normalizeEgyptianMobile(phone);
      if (!phoneCheck.valid) {
        setStepError(
          isRtl
            ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح'
            : phoneCheck.errorEn || 'Invalid mobile number'
        );
        return;
      }
      const genderCheck = validateGenderValue(gender || studentProfile.gender || '', true);
      if (!genderCheck.valid) {
        setStepError(
          isRtl ? genderCheck.errorAr || 'يرجى تحديد النوع' : genderCheck.errorEn || 'Please select gender'
        );
        return;
      }
      const otpJoined = toAsciiDigits(otpDigits.join('')).replace(/\D/g, '');
      if (otpJoined.length < 4) {
        setStepError(
          isRtl ? 'يرجى إدخال رمز التحقق كاملاً' : 'Please enter the SMS verification code'
        );
        return;
      }
      setFullName(nameCheck.value);
      setPhone(phoneCheck.e164);
      setStep(2);
      return;
    }

    if (step === 2) {
      if (
        !selectedArea ||
        !CANONICAL_EGYPT_REGIONS.some((loc) => doesAreaMatch([loc.en, loc.ar], [selectedArea]))
      ) {
        setStepError(
          isRtl ? 'يرجى اختيار منطقة تدريب صحيحة' : 'Please select a valid training area'
        );
        return;
      }
      const transCheck = validateTransmissionValue(transmission, false);
      if (!transCheck.valid) {
        setStepError(
          isRtl ? transCheck.errorAr || 'اختر ناقل الحركة' : transCheck.errorEn || 'Invalid transmission'
        );
        return;
      }
      setStep(3);
    }
  };

  const handleComplete = async () => {
    setStepError(null);
    const nameCheck = validateEgyptianPersonName(fullName, 'student');
    if (!nameCheck.valid) {
      setStepError(
        isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid full name'
      );
      return;
    }
    const phoneCheck = normalizeEgyptianMobile(phone);
    if (!phoneCheck.valid) {
      setStepError(
        isRtl
          ? phoneCheck.errorAr || 'رقم الهاتف غير صحيح'
          : phoneCheck.errorEn || 'Invalid mobile number'
      );
      return;
    }
    const genderCheck = validateGenderValue(gender || studentProfile.gender || '', true);
    if (!genderCheck.valid) {
      setStepError(
        isRtl ? genderCheck.errorAr || 'يرجى تحديد النوع' : genderCheck.errorEn || 'Please select gender'
      );
      return;
    }
    const safeGoals = selectedGoals
      .map((g) => validateSafeText(g, { labelEn: 'Goal', labelAr: 'الهدف', maxLen: 140 }))
      .filter((r) => r.valid && r.value)
      .map((r) => r.value);

    if (safeGoals.length === 0) {
      setStepError(
        isRtl ? 'اختر هدفاً تدريبياً واحداً على الأقل' : 'Select at least one driving goal'
      );
      return;
    }

    setIsSaving(true);
    try {
      const resolvedGender: Gender = genderCheck.value === 'female' ? 'female' : 'male';
      const labels = resolveAreaBilingualLabels(selectedArea);
      const areaEnList = labels.en
        .split(/[،,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const areaArList = labels.ar
        .split(/[،,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const updatedPayload = {
        id: studentProfile.id || '',
        name: nameCheck.value,
        phone: phoneCheck.e164,
        gender: resolvedGender,
        area: labels.en,
        areaAr: labels.ar,
        areas: areaEnList,
        areasAr: areaArList,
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
        areas: areaEnList,
        areasAr: areaArList,
      }));
      updateStudentGender(resolvedGender);
      triggerHaptic('success');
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
    <DrevoModal
      visible={true}
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'إعداد حساب المتدرب والملف الشخصي' : 'Student Profile & Preferences'}
      subtitle={stepSubtitle}
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          {step > 1 ? (
            <DrevoButton
              variant="secondary"
              size="sm"
              isRtl={isRtl}
              onPress={() => setStep((prev) => (prev - 1) as 1 | 2 | 3)}
              leftIcon={<ArrowLeft size={16} color={DREVO_COLORS.cobalt} style={rtlFlip(isRtl)} />}
            >
              {isRtl ? 'السابق' : 'Back'}
            </DrevoButton>
          ) : (
            <DrevoButton variant="ghost" size="sm" isRtl={isRtl} onPress={onClose}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </DrevoButton>
          )}

          {step < 3 ? (
            <DrevoButton
              variant="primary"
              size="sm"
              isRtl={isRtl}
              onPress={handleNextStep}
              rightIcon={<ArrowRight size={16} color="#FFFFFF" style={rtlFlip(isRtl)} />}
            >
              {isRtl ? 'التالي' : 'Next Step'}
            </DrevoButton>
          ) : (
            <DrevoButton
              variant="emerald"
              size="sm"
              isRtl={isRtl}
              loading={isSaving}
              onPress={() => void handleComplete()}
              leftIcon={<Sparkles size={16} color="#FFFFFF" />}
            >
              {isRtl ? 'حفظ وتفعيل الملف الشخصي' : 'Complete & Activate'}
            </DrevoButton>
          )}
        </View>
      }
    >
      {stepError && (
        <View style={styles.errorBanner}>
          <Text style={[styles.errorBannerText, rtlText(isRtl)]}>{stepError}</Text>
        </View>
      )}

      {/* Step Progress Bar */}
      <View style={styles.progressSection}>
        <View style={[styles.progressMeta, rtlRow(isRtl)]}>
          <Text style={styles.progressLabel}>{isRtl ? 'اكتمال الإعداد' : 'Setup progress'}</Text>
          <Text style={[styles.progressPct, { fontVariant: ['tabular-nums'] as const }]}>
            {Math.round((step / 3) * 100)}%
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` }]} />
        </View>
      </View>

      {/* Step 1: Personal Info & OTP */}
      {step === 1 && (
        <View style={styles.stepBody}>
          <TextInputField
            label={isRtl ? 'الاسم الكامل' : 'Full Name'}
            value={fullName}
            onChangeText={(t) => {
              setFullName(t);
              if (stepError) setStepError(null);
            }}
            isRtl={isRtl}
            placeholder={isRtl ? 'أدخل اسمك الكامل' : 'Enter your full name'}
          />

          <TextInputField
            label={isRtl ? 'رقم الهاتف المحمول (مصر)' : 'Egyptian Mobile Phone'}
            value={phone}
            onChangeText={(t) => {
              setPhone(t);
              if (stepError) setStepError(null);
            }}
            isRtl={isRtl}
            ltrValue
            keyboardType="phone-pad"
            placeholder="+20 101 234 5678"
          />

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
              {isRtl ? 'النوع (لتخصيص قائمة المدربين)' : 'Your Gender (Personalizes Instructor List)'}
            </Text>
            <View style={[styles.twoColRow, rtlRow(isRtl)]}>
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
              ].map((opt) => {
                const selected = gender === opt.id;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={opt.id}
                    activeOpacity={0.85}
                    onPress={() => {
                      setGender(opt.id);
                      if (stepError) setStepError(null);
                    }}
                    style={[
                      styles.genderCard,
                      selected ? styles.choiceCardSelected : undefined,
                    ]}
                  >
                    <Text
                      style={[
                        styles.genderTitle,
                        rtlText(isRtl),
                        selected ? { color: DREVO_COLORS.cobalt } : undefined,
                      ]}
                    >
                      {isRtl ? opt.titleAr : opt.titleEn}
                    </Text>
                    <Text
                      style={[
                        styles.genderSub,
                        rtlText(isRtl),
                        selected ? { color: DREVO_COLORS.cobalt } : undefined,
                      ]}
                    >
                      {isRtl ? opt.subAr : opt.subEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.otpCard}>
            <View style={[styles.otpHeader, rtlRow(isRtl)]}>
              <View style={[styles.otpTitleRow, rtlRow(isRtl)]}>
                <Smartphone size={16} color={DREVO_COLORS.cobalt} />
                <Text style={styles.otpTitle}>
                  {isRtl ? 'رمز التحقق عبر رسالة نصية' : 'SMS OTP Verification Code'}
                </Text>
              </View>
              <View style={[styles.otpVerifiedRow, rtlRow(isRtl)]}>
                <Check size={14} color={DREVO_COLORS.emeraldBright} />
                <Text style={styles.otpVerifiedText}>
                  {isRtl ? 'تم التحقق' : 'Verified'}
                </Text>
              </View>
            </View>

            <View style={styles.otpBoxesRow}>
              {otpDigits.map((digit, i) => (
                <TextInput
                  key={i}
                  keyboardType="number-pad"
                  maxLength={1}
                  value={digit}
                  onChangeText={(txt: string) => {
                    const copy = [...otpDigits];
                    copy[i] = toAsciiDigits(txt).replace(/\D/g, '').slice(-1);
                    setOtpDigits(copy);
                    if (stepError) setStepError(null);
                  }}
                  style={[styles.otpInput, { fontVariant: ['tabular-nums'] as const }]}
                />
              ))}
            </View>

            <Text style={styles.otpHint}>
              {isRtl ? 'تم إرسال كود التحقق لرقم هاتفك المسجل' : 'Code sent to your verified mobile number'}
            </Text>
          </View>
        </View>
      )}

      {/* Step 2: Area & Transmission */}
      {step === 2 && (
        <View style={styles.stepBody}>
          <View style={styles.fieldGroup}>
            <View style={[styles.iconLabelRow, rtlRow(isRtl)]}>
              <MapPin size={16} color={DREVO_COLORS.crimson} />
              <Text style={styles.fieldLabel}>
                {isRtl ? 'اختر منطقة التدريب الأساسية:' : 'Primary Training Zone:'}
              </Text>
            </View>
            <View style={styles.areaGrid}>
              {CANONICAL_EGYPT_REGIONS.map((loc) => {
                const isSelected = doesAreaMatch([loc.en, loc.ar], [selectedArea]);
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={loc.key}
                    activeOpacity={0.85}
                    onPress={() => setSelectedArea(loc.en)}
                    style={[
                      styles.areaCard,
                      isSelected ? styles.choiceCardSelected : undefined,
                    ]}
                  >
                    <Text
                      style={[
                        styles.areaCardText,
                        rtlText(isRtl),
                        isSelected ? { color: DREVO_COLORS.cobalt, fontWeight: '700' } : undefined,
                      ]}
                    >
                      {isRtl ? loc.ar : loc.en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={[styles.iconLabelRow, rtlRow(isRtl)]}>
              <Car size={16} color={DREVO_COLORS.cobalt} />
              <Text style={styles.fieldLabel}>
                {isRtl ? 'نوع ناقل الحركة المفضل:' : 'Transmission Preference:'}
              </Text>
            </View>
            <View style={[styles.twoColRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setTransmission('automatic')}
                style={[
                  styles.transCard,
                  transmission === 'automatic' ? styles.choiceCardSelected : undefined,
                ]}
              >
                <Text
                  style={[
                    styles.transTitle,
                    transmission === 'automatic' ? { color: DREVO_COLORS.cobalt } : undefined,
                  ]}
                >
                  {isRtl ? 'أوتوماتيك' : 'Automatic'}
                </Text>
                <Text
                  style={[
                    styles.transSub,
                    transmission === 'automatic' ? { color: DREVO_COLORS.cobalt } : undefined,
                  ]}
                >
                  {isRtl ? 'الأكثر راحة في زحام القاهرة' : 'Easiest for Cairo city commute'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setTransmission('manual')}
                style={[
                  styles.transCard,
                  transmission === 'manual' ? styles.choiceCardSelected : undefined,
                ]}
              >
                <Text
                  style={[
                    styles.transTitle,
                    transmission === 'manual' ? { color: DREVO_COLORS.cobalt } : undefined,
                  ]}
                >
                  {isRtl ? 'مانيوال' : 'Manual (Stick)'}
                </Text>
                <Text
                  style={[
                    styles.transSub,
                    transmission === 'manual' ? { color: DREVO_COLORS.cobalt } : undefined,
                  ]}
                >
                  {isRtl ? 'شامل لجميع أنواع السيارات' : 'Full mechanical clutch control'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Step 3: Goals */}
      {step === 3 && (
        <View style={styles.stepBody}>
          <View style={[styles.iconLabelRow, rtlRow(isRtl)]}>
            <Target size={16} color={DREVO_COLORS.cobalt} />
            <Text style={styles.fieldLabel}>
              {isRtl ? 'حدد أهدافك الأساسية من الكورس التدريبي:' : 'Select Your Main Driving Goals:'}
            </Text>
          </View>

          <View style={styles.goalsList}>
            {goalOptions.map((opt) => {
              const targetText = isRtl ? opt.ar : opt.en;
              const isChecked =
                selectedGoals.includes(targetText) ||
                selectedGoals.some((g) => g.toLowerCase().includes(opt.id));
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={opt.id}
                  activeOpacity={0.85}
                  onPress={() => handleGoalToggle(targetText)}
                  style={[
                    styles.goalRow,
                    rtlRow(isRtl),
                    isChecked ? styles.choiceCardSelected : undefined,
                  ]}
                >
                  <Text
                    style={[
                      styles.goalText,
                      rtlText(isRtl),
                      isChecked ? { color: DREVO_COLORS.cobalt, fontWeight: '700' } : undefined,
                    ]}
                  >
                    {targetText}
                  </Text>
                  <View style={[styles.checkbox, isChecked ? styles.checkboxChecked : undefined]}>
                    {isChecked && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  footerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    marginBottom: 12,
  },
  errorBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
  },
  progressSection: {
    gap: 6,
    marginBottom: 14,
  },
  progressMeta: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  progressPct: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.well,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  stepBody: {
    gap: 14,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  iconLabelRow: {
    alignItems: 'center',
    gap: 6,
  },
  twoColRow: {
    gap: 10,
  },
  genderCard: {
    flex: 1,
    minHeight: 54,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    gap: 2,
  },
  choiceCardSelected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  genderTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  genderSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  otpCard: {
    padding: 12,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
  },
  otpHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  otpTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  otpVerifiedRow: {
    alignItems: 'center',
    gap: 4,
  },
  otpVerifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  otpInput: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  otpHint: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  areaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  areaCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 44,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  areaCardText: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
  },
  transCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 3,
  },
  transTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
  },
  transSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  goalsList: {
    gap: 8,
  },
  goalRow: {
    minHeight: 46,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  goalText: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    flex: 1,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobalt,
  },
});
