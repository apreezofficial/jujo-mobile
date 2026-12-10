import { useCallback, useEffect, useState, useRef } from 'react';
import { Alert, BackHandler, Keyboard } from 'react-native';
import { BusinessStep } from './BusinessStep';
import { CatalogueStep } from './CatalogueStep';
import { AudienceStep } from './AudienceStep';
import { RegisteredDetailsStep, RegistrationStep } from './RegistrationStep';
import { initialDraft, type SetupDraft, type SetupStep } from './model';
import { blankGuidance, type GuidanceDraft } from './guidance';
import { RegistrationHelpScreen } from './RegistrationHelpScreen';
import { ReviewStep } from './ReviewStep';
import { SetupOverlay } from './SetupOverlay';
import { SetupLayout } from './ui';

export function OnboardingFlow({
  onBackToPlans,
  onExit,
  ownerName = '',
  ownerEmail = '',
  ownerPhone = '',
}: {
  onBackToPlans: () => void;
  onExit: () => void;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
}) {
  const [step, setStep] = useState<SetupStep>('business');
  const [draft, setDraft] = useState<SetupDraft>(() => ({
    ...initialDraft,
    products: [],
    customers: [],
    goals: [],
    brandColors: [...initialDraft.brandColors],
  }));
  const [helpOpen, setHelpOpen] = useState(false);
  const [guidance, setGuidance] = useState<GuidanceDraft>(() => ({
    ...blankGuidance,
    owner: ownerName,
    email: ownerEmail,
    phone: ownerPhone,
  }));
  const [guidanceSaved, setGuidanceSaved] = useState(false);
  const [settingUp, setSettingUp] = useState(false);
  const setupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (setupTimer.current) {
        clearTimeout(setupTimer.current);
      }
    },
    [],
  );
  function completeSetup() {
    if (settingUp) {
      return;
    }
    Keyboard.dismiss();
    setSettingUp(true);
    setupTimer.current = setTimeout(() => {
      setSettingUp(false);
      setupTimer.current = null;
      Alert.alert(
        'Setup preview complete',
        'Your business details are ready in this preview. Creating the live workspace will be connected when the account service and next screen are available.',
      );
    }, 1800);
  }
  const [errors, setErrors] = useState<Record<string, string>>({});
  function update<K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: '' }));
  }
  function go(destination: SetupStep) {
    Keyboard.dismiss();
    setErrors({});
    setStep(destination);
  }
  const back = useCallback(() => {
    Keyboard.dismiss();
    if (settingUp) {
      return;
    }
    if (helpOpen) {
      setHelpOpen(false);
      return;
    }
    setErrors({});
    if (step === 'business') {
      onBackToPlans();
      return;
    }
    setStep(
      step === 'review'
        ? draft.registration === 'registered'
          ? 'registered'
          : 'registration'
        : step === 'registered'
        ? 'registration'
        : step === 'registration'
        ? 'audience'
        : step === 'audience'
        ? 'catalogue'
        : 'business',
    );
  }, [step, onBackToPlans, helpOpen, settingUp, draft.registration]);
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => handler.remove();
  }, [back]);
  function pendingSocials() {
    Keyboard.dismiss();
    Alert.alert(
      'Socials screen pending',
      'The social-connection design is not included yet. Your setup draft stays here. You can preview the supplied registration screens next.',
      [
        { text: 'Stay here', style: 'cancel' },
        { text: 'Preview registration', onPress: () => go('registration') },
      ],
    );
  }
  function next() {
    if (step === 'business') {
      const issues: Record<string, string> = {};
      if (!draft.businessName.trim()) {
        issues.businessName = 'Enter your business name.';
      }
      if (!draft.category) {
        issues.category = 'Select your business category.';
      }
      setErrors(issues);
      if (Object.keys(issues).length) {
        return;
      }
      go('catalogue');
    } else if (step === 'catalogue') {
      go('audience');
    } else if (step === 'audience') {
      pendingSocials();
    } else if (step === 'review') {
      completeSetup();
    } else {
      go('review');
    }
  }
  function registrationContinue() {
    if (draft.registration === 'registered') {
      go('registered');
    } else {
      setHelpOpen(true);
    }
  }
  if (helpOpen) {
    return (
      <RegistrationHelpScreen
        draft={guidance}
        onChange={value => {
          setGuidance(value);
          setGuidanceSaved(false);
        }}
        onClose={() => setHelpOpen(false)}
        onSave={() => {
          setGuidanceSaved(true);
          setHelpOpen(false);
          go('review');
        }}
      />
    );
  }
  const reviewOwner = guidance.owner.trim() || ownerName;
  const firstName = reviewOwner.trim().split(/\s+/)[0];
  return (
    <>
      <SetupLayout
        step={step}
        description={
          step === 'review' && firstName
            ? `Take one last look, ${firstName}. You can edit any of these details in your workspace later.`
            : undefined
        }
        onBack={back}
        onNext={next}
        onHelp={() =>
          Alert.alert(
            'Setup help',
            'Your entries are local drafts in this preview. You can go back to edit them. File selection does not upload your files, and registration details are not submitted.',
          )
        }
        onExit={() =>
          Alert.alert(
            'Exit setup?',
            'Leave the setup preview and return to login?',
            [
              { text: 'Stay here', style: 'cancel' },
              { text: 'Exit setup', onPress: onExit },
            ],
          )
        }
      >
        {step === 'business' && (
          <BusinessStep draft={draft} update={update} errors={errors} />
        )}
        {step === 'catalogue' && (
          <CatalogueStep
            draft={draft}
            update={update}
            onSkip={() => go('audience')}
          />
        )}
        {step === 'audience' && (
          <AudienceStep draft={draft} update={update} onSkip={pendingSocials} />
        )}
        {step === 'registration' && (
          <RegistrationStep
            draft={draft}
            update={update}
            onContinue={registrationContinue}
          />
        )}
        {step === 'registered' && (
          <RegisteredDetailsStep draft={draft} update={update} />
        )}
        {step === 'review' && (
          <ReviewStep
            draft={draft}
            owner={reviewOwner}
            email={guidance.email || ownerEmail}
            phone={guidance.phone || ownerPhone}
            guidance={guidance}
            guidanceSaved={guidanceSaved}
            onEdit={go}
            onComplete={completeSetup}
          />
        )}
      </SetupLayout>
      <SetupOverlay visible={settingUp} />
    </>
  );
}
