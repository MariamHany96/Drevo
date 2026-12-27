import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { CANONICAL_EGYPT_REGIONS, doesAreaMatch, resolveAreaBilingualLabels } from '../booking/areaMatcher';
import type { Gender, StudentProfile, TransmissionType } from '../types';
import { translate } from '../utils/translate';
import { normalizeEgyptianMobile, validateEgyptianPersonName, validateGenderValue, validateTransmissionValue } from '../validation/egyptianValidation';

interface Options {
  isRtl: boolean;
  student: StudentProfile;
  /** Puts the saved profile into the app. The window closes after `keep`, and `done` runs last. */
  keep: (student: StudentProfile, gender: Gender) => Promise<void>;
  done: () => void;
}
const isChosen = (region: { en: string; ar: string }, area: string) => doesAreaMatch([region.en, region.ar], [area]);

/** The window where a student changes their details. */
export function useProfileEditor({ isRtl, student, keep, done }: Options) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(student.name);
  const [phone, setPhone] = useState(student.phone);
  const [gender, setGender] = useState<Gender | ''>(student.gender || '');
  const [area, setArea] = useState(student.area);
  const [transmission, setTransmission] = useState<TransmissionType>(student.transmission);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = () => {
    setName(student.name);
    setPhone(student.phone);
    setGender(student.gender || '');
    setArea(student.area);
    setTransmission(student.transmission);
    setError(null);
    setIsOpen(true);
  };
  /** The last area cannot be taken away. */
  const toggleArea = (wanted: string) => {
    const chosen = CANONICAL_EGYPT_REGIONS.filter((r) => isChosen(r, area)).map((r) => r.en);
    const next = !chosen.includes(wanted) ? [...chosen, wanted] : chosen.length > 1 ? chosen.filter((a) => a !== wanted) : chosen;
    setArea(next.join(', '));
  };
  const refuse = (checked: { errorEn?: string; errorAr?: string }) => setError((isRtl ? checked.errorAr : checked.errorEn) ?? null);

  const save = async () => {
    setError(null);
    const nameCheck = validateEgyptianPersonName(name, 'student');
    if (!nameCheck.valid) return refuse(nameCheck);
    const phoneCheck = normalizeEgyptianMobile(phone);
    if (!phoneCheck.valid) return refuse(phoneCheck);
    const genderCheck = validateGenderValue(gender || student.gender || '', true);
    if (!genderCheck.valid) return refuse(genderCheck);
    const gearCheck = validateTransmissionValue(transmission, false);
    if (!gearCheck.valid) return refuse(gearCheck);

    setIsSaving(true);
    try {
      const wanted = area || CANONICAL_EGYPT_REGIONS[0].en;
      const label = resolveAreaBilingualLabels(wanted);
      const areas = wanted.split(/[,،]+/).map((a) => a.trim()).filter(Boolean).map((a) => resolveAreaBilingualLabels(a));
      const savedGender: Gender = genderCheck.value === 'female' ? 'female' : 'male';
      const next = {
        ...student,
        id: student.id || '',
        name: nameCheck.value,
        phone: phoneCheck.e164,
        gender: savedGender,
        area: label.en,
        areaAr: label.ar,
        areas: areas.map((a) => a.en),
        areasAr: areas.map((a) => a.ar),
        transmission: gearCheck.value as TransmissionType,
        onboarded: true,
      };
      const res = await ApiService.saveStudentWithResult(next);
      if (!res.success) { setError((isRtl && res.errorAr) || res.error || translate('profile.saveFailed')); return; }
      await keep({ ...next, ...(res.student || {}) }, savedGender);
      setIsOpen(false);
      done();
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isOpen, name, phone, gender, transmission, isSaving, error, open, save, toggleArea,
    areas: CANONICAL_EGYPT_REGIONS.map((r) => ({ key: r.key, value: r.en, text: isRtl ? r.ar : r.en, isChosen: isChosen(r, area) })),
    changeName: setName,
    changePhone: setPhone,
    changeGender: setGender,
    changeTransmission: setTransmission,
    close: () => setIsOpen(false),
  };
}
export type ProfileEditor = ReturnType<typeof useProfileEditor>;
