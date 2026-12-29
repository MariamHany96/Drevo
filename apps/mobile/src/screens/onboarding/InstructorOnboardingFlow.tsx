import { Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Chip, Divider, ErrorState, LocationPointsEditor, TextInput } from '../../components';
import { CANONICAL_EGYPT_REGIONS } from '../../core/booking/areaMatcher';
import { ORDERED_WEEK_DAYS } from '../../core/booking/shiftSchedule';
import { colors } from '../../core/utils/designTokens';
import { translate, type TextKey } from '../../helpers/translate';
import { useDirection } from '../../hooks/useDirection';
import { AreaPicker } from './components/AreaPicker';
import { ShiftChoice, TransmissionChoice } from './components/ChoiceCards';
import { PhoneStep } from './components/PhoneStep';
import { ReadyScreen } from './components/ReadyScreen';
import { StepScreen, StepSection } from './components/StepScreen';
import { useCoachFlow, type CoachFlowProps } from './hooks/useCoachFlow';

type Flow = ReturnType<typeof useCoachFlow>;
const FIELD = { look: 'coach', labelSize: 'bodyLarge' } as const;
const WEEKDAY_LABELS: Record<string, TextKey> = {
  Saturday: 'common.ui_weekday_saturday',
  Sunday: 'common.ui_weekday_sunday',
  Monday: 'common.ui_weekday_monday',
  Tuesday: 'common.ui_weekday_tuesday',
  Wednesday: 'common.ui_weekday_wednesday',
  Thursday: 'common.ui_weekday_thursday',
  Friday: 'common.ui_weekday_friday',
};

function ProfileStep({ flow: { profile } }: { flow: Flow }) {
  const { row } = useDirection();
  return (
    <StepScreen title={translate('register.profileTitle')} text={translate('register.profileText')} onBack={profile.back} withLanguage actionText={translate('register.continue')} onAction={profile.finish} testId="coach-onboarding-profile" actionTestId="coach-profile-continue-btn">
      {profile.error ? <ErrorState look="line" message={profile.error} /> : null}
      <StepSection title={translate('register.gender')}>
        <View style={[row, styles.chips]}>
          <Chip size="large" text={translate('register.maleCoach')} selected={profile.gender === 'male'} onPress={() => profile.changeGender('male')} />
          <Chip size="large" text={translate('register.femaleCoach')} selected={profile.gender === 'female'} onPress={() => profile.changeGender('female')} />
        </View>
      </StepSection>
      <TextInput {...FIELD} label={translate('register.nationalId')} labelEnd={<>{profile.nationalId.length}/14</>} value={profile.nationalId} onChange={profile.changeNationalId} digitsOnly maxLength={14} direction="ltr" keyboard="number" placeholder="28503140101923" success={profile.idText} />
      <TextInput {...FIELD} label={translate('register.licence')} value={profile.licence} onChange={profile.changeLicence} maxLength={20} direction="ltr" placeholder="EGY-DL-881290" />
      <TextInput {...FIELD} label={translate('register.experienceYears')} value={profile.years} onChange={profile.changeYears} range={{ min: 1, max: 50 }} keyboard="number" placeholder="5" />
    </StepScreen>
  );
}

function VehicleStep({ flow: { vehicle, person, isRtl } }: { flow: Flow }) {
  const { row } = useDirection();
  return (
    <StepScreen title={translate('register.vehicleTitle')} text={translate('register.vehicleText')} onBack={vehicle.back} withLanguage actionText={translate('register.continue')} onAction={vehicle.finish} testId="coach-onboarding-vehicle" actionTestId="coach-vehicle-continue-btn">
      {vehicle.error ? <ErrorState look="line" message={vehicle.error} /> : null}
      <View style={[row, { gap: 10 }]}>
        <View style={{ flex: 2 }}><TextInput {...FIELD} label={translate('register.vehicleModel')} value={vehicle.carModel} onChange={vehicle.changeCarModel} placeholder="Hyundai Elantra CN7" /></View>
        <View style={{ flex: 1 }}><TextInput {...FIELD} label={translate('register.vehicleYear')} value={vehicle.carYear} onChange={vehicle.changeCarYear} digitsOnly maxLength={4} direction="ltr" keyboard="number" placeholder="2023" /></View>
      </View>
      <StepSection title={translate('register.transmission')} note={translate('register.keyPreference')} gap={10}>
        <TransmissionChoice value={vehicle.transmission} onChange={vehicle.changeTransmission} texts={{ automatic: translate('register.automaticForCoach'), manual: translate('register.manualForCoach') }} />
      </StepSection>
      <StepSection title={translate('register.coverageAreas')}><AreaPicker chosen={vehicle.areas} onToggle={vehicle.toggleArea} error={vehicle.areaError} /></StepSection>
      <StepSection title={translate('register.shifts')}><ShiftChoice chosen={vehicle.shifts} onToggle={vehicle.toggleShift} /></StepSection>
      <StepSection title={translate('register.days')}>
        <View style={[row, styles.chips]}>
          {ORDERED_WEEK_DAYS.map((d) => <Chip key={d.dayEn} size="medium" text={translate(WEEKDAY_LABELS[d.dayEn])} selected={vehicle.days.includes(d.dayEn)} onPress={() => vehicle.toggleDay(d.dayEn)} />)}
        </View>
      </StepSection>
      <LocationPointsEditor
        compact isRtl={isRtl} title={translate('register.location')} entityName={person.fullName.trim() || translate('register.coachLocation')} locationArea={vehicle.areas[0] || CANONICAL_EGYPT_REGIONS[0].en}
        address={vehicle.address} coordinates={vehicle.coordinates} points={vehicle.points} onChangeAddress={vehicle.changeAddress} onChangeCoordinates={vehicle.changeCoordinates} onChangePoints={vehicle.changePoints}
      />
    </StepScreen>
  );
}

function ReviewStep({ flow }: { flow: Flow }) {
  const { profile, vehicle, isRtl } = flow;
  const { row } = useDirection();
  const nameOf = (area: string) => { const region = CANONICAL_EGYPT_REGIONS.find((r) => r.en === area); return region ? (isRtl ? region.ar : region.en) : area; };
  const rows: Array<{ title: string; value: ReactNode; isLong?: boolean }> = [
    { title: translate('register.name'), value: flow.person.fullName },
    { title: translate('register.mobile'), value: flow.phoneText },
    { title: translate('register.nationalIdShort'), value: profile.nationalId },
    { title: translate('register.licenceShort'), value: profile.licence },
    { title: translate('register.vehicle'), value: <>{vehicle.carModel} ({vehicle.carYear}) ·{' '}{translate(vehicle.transmission === 'automatic' ? 'register.automatic' : 'register.manual')}</> },
    { title: translate('register.areas'), value: vehicle.areas.map(nameOf).join(' · '), isLong: true },
  ];
  return (
    <StepScreen title={translate('register.reviewTitle')} text={translate('register.reviewText')} onBack={flow.backToVehicle} actionText={translate(flow.isSubmitting ? 'register.submitting' : 'register.submit')} onAction={flow.submit} isBusy={flow.isSubmitting} testId="coach-onboarding-review" actionTestId="coach-submit-application-btn">
      <View style={styles.summary}>
        {rows.map((r, i) => (
          <Fragment key={r.title}>
            {i > 0 ? <Divider /> : null}
            <View style={[row, { alignItems: 'center', justifyContent: 'space-between', gap: 12 }]}>
              <AppText text={r.title} size="bodyLarge" color="inkMuted" />
              <View style={r.isLong && { flex: 1 }}><AppText text={r.value} size="bodyLarge" weight="bold" color={r.isLong ? 'cobalt' : 'ink'} align={r.isLong ? 'end' : undefined} direction={r.isLong ? 'language' : 'content'} /></View>
            </View>
          </Fragment>
        ))}
      </View>
      {flow.submitError ? <ErrorState look="line" message={flow.submitError} /> : null}
    </StepScreen>
  );
}

/** Coach registration: phone and code, licence, car and schedule, review, ready. */
export const InstructorOnboardingFlow = (props: CoachFlowProps) => {
  const flow = useCoachFlow(props);
  if (flow.stage === 'phone') return <PhoneStep flow="coach" person={flow.person} phoneText={flow.phoneText} title={translate('register.coachTitle')} nameExample={translate('register.coachNameExample')} onBack={props.onCancel} />;
  if (flow.stage === 'profile') return <ProfileStep flow={flow} />;
  if (flow.stage === 'vehicle') return <VehicleStep flow={flow} />;
  if (flow.stage === 'review') return <ReviewStep flow={flow} />;
  return <ReadyScreen title={translate('register.readyTitle', { name: flow.firstName })} text={translate('register.coachReady')} actionText={translate('register.goToDashboard')} onAction={props.onComplete} testId="coach-onboarding-ready" actionTestId="coach-onboarding-go-dashboard-btn" />;
};

const styles = StyleSheet.create({
  chips: { flexWrap: 'wrap', gap: 8 },
  summary: { borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas, padding: 16, gap: 12 },
});
