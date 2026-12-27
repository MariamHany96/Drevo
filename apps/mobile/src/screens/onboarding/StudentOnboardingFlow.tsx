import { View } from 'react-native';
import { AppText, Chip, ErrorText } from '../../components';
import { translate } from '../../helpers/translate';
import { useDirection } from '../../hooks/useDirection';
import { AreaPicker } from './components/AreaPicker';
import { AccountTypeChoice, ExperienceCard, TransmissionChoice } from './components/ChoiceCards';
import { PhoneStep, PhoneStepFooter } from './components/PhoneStep';
import { ReadyScreen } from './components/ReadyScreen';
import { StepScreen, StepSection } from './components/StepScreen';
import { useStudentFlow, type StudentFlowActions } from './hooks/useStudentFlow';

const AREA_TEST_IDS = { button: 'setup-area-dropdown-btn', menu: 'setup-area-dropdown-menu', option: 'setup-area-option' };

/** Student registration: phone and code, driving preferences, ready. */
export const StudentOnboardingFlow = (props: StudentFlowActions) => {
  const flow = useStudentFlow(props);
  const { row } = useDirection();

  if (flow.stage === 'phone') return (
    <PhoneStep
      flow="student" person={flow.person} phoneText={flow.person.phoneText} title={translate('register.studentTitle')}
      nameExample={translate(flow.accountType === 'coach' ? 'register.coachNameExample' : 'register.studentNameExample')}
      onBack={props.onCancel}
      before={<AccountTypeChoice value={flow.accountType} onChange={flow.chooseAccountType} />}
      after={<View style={{ paddingTop: 2 }}><AppText text={translate('register.terms')} size="label" color="inkMuted" align="center" /></View>}
      footer={<PhoneStepFooter onSignIn={flow.openSignIn} onGuest={props.onContinueAsGuest} />}
    />
  );

  if (flow.stage === 'setup') return (
    <StepScreen title={translate('register.setupTitle')} text={translate('register.setupText')} onBack={flow.backToCode} actionText={translate('register.continue')} onAction={flow.finishSetup} testId="student-onboarding-setup" actionTestId="setup-continue-btn">
      <StepSection title={translate('register.gender')}>
        <View style={[row, { flexWrap: 'wrap', gap: 8 }]}>
          {(['female', 'male'] as const).map((g) => <Chip key={g} size="large" text={translate(`register.${g}`)} selected={flow.gender === g} onPress={() => flow.changeGender(g)} testId={`setup-gender-${g}`} />)}
        </View>
        {flow.genderError ? <ErrorText text={flow.genderError} /> : null}
        <AppText text={translate('register.genderHint')} color="inkMuted" />
      </StepSection>

      <StepSection title={translate('register.experience')}>
        <ExperienceCard title={translate('register.beginner')} text={translate('register.beginnerText')} isChosen={flow.experience === 'beginner'} onPress={() => flow.changeExperience('beginner')} />
        <ExperienceCard title={translate('register.somePractice')} text={translate('register.somePracticeText')} isChosen={flow.experience === 'some_practice'} onPress={() => flow.changeExperience('some_practice')} />
      </StepSection>

      <StepSection title={translate('register.transmission')} note={translate('register.keyPreference')} gap={10}>
        <TransmissionChoice value={flow.transmission} onChange={flow.changeTransmission} texts={{ automatic: translate('register.automaticForStudent'), manual: translate('register.manualForStudent') }} testId="setup-transmission" isRaised />
      </StepSection>

      <StepSection title={translate('register.trainingAreas')}>
        <AreaPicker chosen={flow.areas} onToggle={flow.toggleArea} error={flow.areaError} testIds={AREA_TEST_IDS} />
        <AppText text={translate('register.areasHint')} color="inkMuted" />
      </StepSection>
    </StepScreen>
  );

  return (
    <ReadyScreen
      title={translate('register.readyTitle', { name: flow.firstName })} text={translate('register.studentReady')}
      actionText={translate(flow.isSaving ? 'register.savingAccount' : 'register.goHome')} onAction={flow.saveAccount} isBusy={flow.isSaving} error={flow.saveError}
      testId="student-onboarding-ready" actionTestId="onboarding-go-home-btn"
    />
  );
};
