import { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, Keyboard } from 'react-native';
import { BusinessStep } from './BusinessStep';
import { CatalogueStep } from './CatalogueStep';
import { AudienceStep } from './AudienceStep';
import { RegisteredDetailsStep, RegistrationStep } from './RegistrationStep';
import { initialDraft, type SetupDraft, type SetupStep } from './model';
import { SetupLayout } from './ui';

export function OnboardingFlow({
  onBackToPlans,
  onExit,
}: {
  onBackToPlans: () => void;
  onExit: () => void;
}) {
  const [step, setStep] = useState<SetupStep>('business');
  const [draft, setDraft] = useState<SetupDraft>(() => ({
    ...initialDraft,
    products: [],
    customers: [],
    goals: [],
    brandColors: [...initialDraft.brandColors],
  }));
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
    setErrors({});
    if (step === 'business') {
      onBackToPlans();
      return;
    }
    setStep(
      step === 'registered'
        ? 'registration'
        : step === 'registration'
        ? 'audience'
        : step === 'audience'
        ? 'catalogue'
        : 'business',
    );
  }, [step, onBackToPlans]);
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
    } else {
      Alert.alert(
        'Review screen pending',
        'Your details remain a draft. The final review design will be added next.',
      );
    }
  }
  function registrationContinue() {
    if (draft.registration === 'registered') {
      go('registered');
    } else {
      Alert.alert(
        'Registration help pending',
        'The “Not yet registered” design has not been supplied yet. You can keep this choice and continue when that screen is ready.',
      );
    }
  }
  return (
    <SetupLayout
      step={step}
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
    </SetupLayout>
  );
}
