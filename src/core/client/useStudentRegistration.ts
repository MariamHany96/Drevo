import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '../booking/areaMatcher';
import { BEGINNER_GOALS, BEGINNER_GOALS_AR, SOME_PRACTICE_GOALS, SOME_PRACTICE_GOALS_AR } from '../data/learningGoals';
import type { Gender, TransmissionType } from '../types';
import { translate } from '../utils/translate';
import { normalizeEgyptianMobile, validateEgyptianPersonName, validateGenderValue, validateTransmissionValue } from '../validation/egyptianValidation';
import { usePhoneRegistration } from './usePhoneRegistration';

export const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
export const knownAreas = (areas: string[]) => areas.filter((a) => CANONICAL_EGYPT_REGIONS.some((r) => r.en === a));

interface Options {
  isRtl: boolean;
  /** A short vibration, after the code was right. */
  onCodeAccepted: () => void;
  /** The person chose to be a coach: the coach registration goes on from here. */
  onBecomeCoach?: (person: { fullName: string; phone: string }) => void;
  /** Puts the saved account into the app. */
  onSaved: (student: any, gender: Gender) => Promise<void>;
}

/** Student registration: phone and code, driving preferences, and saving the account. */
export function useStudentRegistration({ isRtl, onCodeAccepted, onBecomeCoach, onSaved }: Options) {
  const [accountType, setAccountType] = useState<'student' | 'coach'>('student');
  const [stage, setStage] = useState<'phone' | 'setup' | 'ready'>('phone');
  const [gender, setGender] = useState<Gender | ''>('');
  const [experience, setExperience] = useState<'beginner' | 'some_practice'>('beginner');
  const [transmission, setTransmission] = useState<TransmissionType>('automatic');
  const [areas, setAreas] = useState<string[]>([CANONICAL_EGYPT_REGIONS[0].en]);
  const [genderError, setGenderError] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const person = usePhoneRegistration({
    isRtl, role: accountType,
    onVerified: ({ fullName, phone }) => {
      onCodeAccepted();
      if (accountType === 'coach' && onBecomeCoach) onBecomeCoach({ fullName: fullName.trim(), phone });
      else setStage('setup');
    },
  });
  const words = (checked: { errorEn?: string; errorAr?: string }) => (isRtl ? checked.errorAr : checked.errorEn) ?? null;

  const finishSetup = () => {
    setGenderError(null);
    setAreaError(null);
    if (!validateGenderValue(gender, true).valid) { setGenderError(translate('register.chooseGender')); return; }
    const gears = validateTransmissionValue(transmission, false);
    if (!gears.valid) { setGenderError(words(gears)); return; }
    if (!knownAreas(areas).length) { setAreaError(translate('register.chooseArea')); return; }
    setSaveError(null);
    setStage('ready');
  };

  const saveAccount = async () => {
    setSaveError(null);
    const name = validateEgyptianPersonName(person.fullName, 'student');
    if (!name.valid) { setSaveError(words(name)); return; }
    const phone = normalizeEgyptianMobile(person.phone);
    if (!phone.valid) { setSaveError(words(phone)); return; }
    setIsSaving(true);
    try {
      const savedGender: Gender = gender === 'female' ? 'female' : 'male';
      const chosen = areas.length > 0 ? areas : [CANONICAL_EGYPT_REGIONS[0].en];
      const label = resolveAreaBilingualLabels(chosen.join(', '));
      const isBeginner = experience === 'beginner';
      const student = {
        id: `std-${Date.now()}`,
        name: name.value,
        phone: phone.e164,
        gender: savedGender,
        area: label.en,
        areaAr: label.ar,
        areas: chosen.map((a) => resolveAreaBilingualLabels(a).en),
        areasAr: chosen.map((a) => resolveAreaBilingualLabels(a).ar),
        transmission,
        goals: isBeginner ? BEGINNER_GOALS : SOME_PRACTICE_GOALS,
        goalsAr: isBeginner ? BEGINNER_GOALS_AR : SOME_PRACTICE_GOALS_AR,
        idVerified: true,
        onboarded: true,
        completedHours: 0,
        totalRequiredHours: 20,
      };
      const res = await ApiService.saveStudentWithResult(student);
      if (!res.success) { setSaveError((isRtl && res.errorAr) || res.error || translate('register.saveFailed')); return; }
      await onSaved({ ...student, ...(res.student || {}) }, savedGender);
    } finally {
      setIsSaving(false);
    }
  };

  return {
    stage, person, accountType, gender, experience, transmission, areas, genderError, areaError, isSaving, saveError, finishSetup, saveAccount,
    firstName: person.fullName.trim().split(/\s+/)[0] || translate('register.learner'),
    changeAccountType: (next: 'student' | 'coach') => { setAccountType(next); person.clearDetailsError(); },
    changeGender: (next: Gender) => { setGender(next); setGenderError(null); },
    changeExperience: setExperience,
    changeTransmission: setTransmission,
    toggleArea: (area: string) => { setAreas((list) => toggle(list, area)); setAreaError(null); },
    backToCode: () => setStage('phone'),
  };
}
export type StudentRegistration = ReturnType<typeof useStudentRegistration>;
