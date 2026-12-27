import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '../booking/areaMatcher';
import { ORDERED_WEEK_DAYS, buildAvailableSlotsFromWorkingHours, buildWorkingHoursFromDayShifts } from '../booking/shiftSchedule';
import type { CenterPoint, Coordinates, CoursePackage, Gender, Instructor, ShiftId, TransmissionType } from '../types';
import { translate } from '../utils/translate';
import {
  normalizeEgyptianMobile, toAsciiDigits, validateEgyptCoordinates, validateEgyptianLicenseNumber, validateEgyptianNationalId, validateEgyptianPersonName,
  validateExperienceYears, validateGenderValue, validateSafeText, validateTransmissionValue, validateVehicleModel, validateVehicleYear,
} from '../validation/egyptianValidation';
import { usePhoneRegistration } from './usePhoneRegistration';
import { knownAreas, toggle } from './useStudentRegistration';

const SESSION_MINUTES = 120;
const COACH_AGE = { minAge: 21, maxAge: 70 };
/** Used when no package is on sale yet. */
const USUAL_RATE_EGP = 320;
type Stage = 'phone' | 'profile' | 'vehicle' | 'review' | 'ready';
const STAGE_OF_STEP: Record<1 | 2 | 3 | 4, Stage> = { 1: 'phone', 2: 'profile', 3: 'vehicle', 4: 'review' };

interface Options {
  isRtl: boolean;
  initialName: string;
  /** Already verified, when the person comes from the student registration. */
  initialPhone: string;
  initialStep: 1 | 2 | 3 | 4;
  packages: CoursePackage[];
  /** The middle of an area on the map. */
  centreOf: (area: string) => { lat: number; lng: number };
  onCodeAccepted: () => void;
  onSubmitted: (coach: Instructor) => void;
  onCancel?: () => void;
}

/** Coach registration: phone and code, licence, car and schedule, and sending the application. */
export function useCoachRegistration({ isRtl, initialName, initialPhone, initialStep, packages, centreOf, onCodeAccepted, onSubmitted, onCancel }: Options) {
  const [stage, setStage] = useState<Stage>(STAGE_OF_STEP[initialStep]);
  const [verifiedPhone, setVerifiedPhone] = useState(initialPhone);
  const person = usePhoneRegistration({
    isRtl, role: 'coach', initialName, initialPhone,
    onVerified: ({ phone }) => { onCodeAccepted(); setVerifiedPhone(phone); person.editDetails(); setStage('profile'); },
  });

  const [gender, setGender] = useState<Gender>('male');
  const [nationalId, setNationalId] = useState('');
  const [licence, setLicence] = useState('');
  const [years, setYears] = useState('5');
  const [profileError, setProfileError] = useState<string | null>(null);

  const [carModel, setCarModel] = useState('Hyundai Elantra CN7');
  const [carYear, setCarYear] = useState('2023');
  const [transmission, setTransmission] = useState<TransmissionType>('automatic');
  const [areas, setAreas] = useState<string[]>([CANONICAL_EGYPT_REGIONS[0].en, CANONICAL_EGYPT_REGIONS[1].en]);
  const [shifts, setShifts] = useState<ShiftId[]>(['morning', 'evening']);
  const [days, setDays] = useState<string[]>(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']);
  const [address, setAddress] = useState('');
  const [coordinates, setCoordinates] = useState<Coordinates>(() => centreOf(CANONICAL_EGYPT_REGIONS[0].en));
  const [points, setPoints] = useState<CenterPoint[]>([]);
  const [vehicleError, setVehicleError] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const words = (checked: { errorEn?: string; errorAr?: string }) => (isRtl ? checked.errorAr : checked.errorEn) ?? null;
  const cheapest = packages.filter((p) => p.active !== false).sort((a, b) => a.priceEgp - b.priceEgp)[0];
  const hourlyRateEgp = cheapest && cheapest.hours > 0 ? Math.round(cheapest.priceEgp / cheapest.hours) : USUAL_RATE_EGP;
  const shownPhone = normalizeEgyptianMobile(verifiedPhone || person.phone);
  const idCheck = nationalId.length === 14 ? validateEgyptianNationalId(nationalId) : null;

  const finishProfile = () => {
    setProfileError(null);
    const chosenGender = validateGenderValue(gender, true);
    if (!chosenGender.valid) { setProfileError(words(chosenGender)); return; }
    const id = validateEgyptianNationalId(nationalId, COACH_AGE);
    if (!id.valid) { setProfileError(words(id)); return; }
    const licenceNumber = validateEgyptianLicenseNumber(licence);
    if (!licenceNumber.valid) { setProfileError(words(licenceNumber)); return; }
    const experience = validateExperienceYears(years, id.age);
    if (!experience.valid) { setProfileError(words(experience)); return; }
    setNationalId(id.value);
    setLicence(licenceNumber.value);
    setYears(String(experience.value));
    setStage('vehicle');
  };

  const finishVehicle = () => {
    setVehicleError(null);
    setAreaError(null);
    const model = validateVehicleModel(carModel);
    if (!model.valid) { setVehicleError(words(model)); return; }
    const year = validateVehicleYear(carYear);
    if (!year.valid) { setVehicleError(words(year)); return; }
    const gears = validateTransmissionValue(transmission, false);
    if (!gears.valid) { setVehicleError(words(gears)); return; }
    if (!knownAreas(areas).length) { setAreaError(translate('register.chooseZone')); return; }
    if (!days.length || !shifts.length) { setVehicleError(translate('register.chooseDayAndShift')); return; }
    if (address.trim()) {
      const place = validateSafeText(address, { labelEn: 'Address', labelAr: 'العنوان', maxLen: 200 });
      if (!place.valid) { setVehicleError(words(place)); return; }
      setAddress(place.value);
    }
    const spot = validateEgyptCoordinates(coordinates.lat, coordinates.lng);
    if (!spot.valid) { setVehicleError(words(spot)); return; }
    setCarModel(model.value);
    setCarYear(String(year.value));
    setSubmitError(null);
    setStage('review');
  };

  const submit = async () => {
    setSubmitError(null);
    const name = validateEgyptianPersonName(person.fullName, 'coach');
    if (!name.valid) { setSubmitError(words(name)); return; }
    const phone = normalizeEgyptianMobile(verifiedPhone || person.phone);
    if (!phone.valid) { setSubmitError(words(phone)); return; }
    const id = validateEgyptianNationalId(nationalId, COACH_AGE);
    if (!id.valid) { setSubmitError(words(id)); return; }
    const licenceNumber = validateEgyptianLicenseNumber(licence);
    if (!licenceNumber.valid) { setSubmitError(words(licenceNumber)); return; }
    setIsSubmitting(true);
    try {
      const coachId = `inst-${Date.now()}`;
      const workingHours = buildWorkingHoursFromDayShifts(ORDERED_WEEK_DAYS.map((d) => ({ dayEn: d.dayEn, dayAr: d.dayAr, enabled: days.includes(d.dayEn), shifts })));
      const area = resolveAreaBilingualLabels(areas[0] || CANONICAL_EGYPT_REGIONS[0].en);
      const photos: string[] = []; // The coach adds photos and videos later, in the Media tab.
      const videos: Instructor['videoReels'] = [];
      const coach: Instructor = {
        id: coachId,
        name: name.value,
        nameAr: name.value,
        phone: phone.e164,
        status: 'pending',
        transmission,
        vehicleModel: carModel.trim(),
        vehicleYear: Number(toAsciiDigits(carYear)) || 2023,
        rating: 0,
        reviewsCount: 0,
        hourlyRateEgp,
        locationArea: area.en,
        locationAreaAr: area.ar,
        address: address.trim() || area.en,
        addressAr: address.trim() || area.ar,
        coordinates,
        points,
        gender,
        experienceYears: Number(toAsciiDigits(years)) || 3,
        bio: translate('register.coachBio'),
        bioAr: translate('register.coachBio'),
        avatar: photos[0],
        verified: true,
        nationalIdNumber: id.value,
        licenseNumber: licenceNumber.value,
        rokhsaExpiry: '2028-12-31',
        criminalRecordChecked: true,
        completedLessons: 0,
        passRate: 0,
        cancellationRate: 0,
        penaltyFinesTotalEgp: 0,
        rejectionCount30Days: 0,
        videoReels: videos,
        galleryPhotos: photos,
        imageUrls: photos,
        videoLinks: videos.map((r) => r.videoUrl || r.thumbnail),
        workingHours,
        availableSlots: buildAvailableSlotsFromWorkingHours(coachId, workingHours, 10, SESSION_MINUTES),
        badges: ['Verified', 'Pro Instructor'],
        ...({ coverageZones: areas } as object),
      };
      const res = await ApiService.createInstructorWithResult(coach);
      if (!res.success) { setSubmitError((isRtl && res.errorAr) || res.error || translate('register.submitFailed')); return; }
      onSubmitted(res.instructor ? { ...coach, ...res.instructor } : coach);
      setStage('ready');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    stage, person, isSubmitting, submitError, submit,
    firstName: person.fullName.trim().split(/\s+/)[0] || translate('register.coachShort'),
    phoneText: shownPhone.valid ? shownPhone.e164 : verifiedPhone || person.phoneText,
    profile: {
      gender, nationalId, licence, years, error: profileError, finish: finishProfile,
      /** Where the ID was issued and how old the person is, once all 14 digits make sense. */
      idText: idCheck?.valid ? translate('register.nationalIdOk', { place: (isRtl ? idCheck.governorateAr : idCheck.governorateEn) ?? '', age: idCheck.age ?? '' }) : null,
      changeGender: setGender,
      changeNationalId: (value: string) => { setNationalId(value); setProfileError(null); },
      changeLicence: (value: string) => { setLicence(toAsciiDigits(value)); setProfileError(null); },
      changeYears: (value: string) => { setYears(toAsciiDigits(value)); setProfileError(null); },
      back: () => { if (initialStep === 2 && onCancel) onCancel(); else setStage('phone'); },
    },
    vehicle: {
      carModel, carYear, transmission, areas, shifts, days, address, coordinates, points, error: vehicleError, areaError, finish: finishVehicle,
      changeCarModel: (value: string) => { setCarModel(value); setVehicleError(null); },
      changeCarYear: (value: string) => { setCarYear(value); setVehicleError(null); },
      changeTransmission: setTransmission,
      toggleArea: (area: string) => { setAreas((list) => toggle(list, area)); setAreaError(null); setVehicleError(null); },
      toggleShift: (shift: ShiftId) => setShifts((list) => toggle(list, shift)),
      toggleDay: (day: string) => setDays((list) => toggle(list, day)),
      changeAddress: setAddress, changeCoordinates: setCoordinates, changePoints: setPoints,
      back: () => setStage('profile'),
    },
    backToVehicle: () => setStage('vehicle'),
  };
}
export type CoachRegistration = ReturnType<typeof useCoachRegistration>;
