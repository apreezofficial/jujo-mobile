import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import { registrationReady, type SetupDraft } from './model';
import { CheckOption, SectionCard, SelectField, setupStyles as u } from './ui';

const registrationHint =
  'Look for a CAC certificate with your registered business name and BN or RC number. A Jujo account or social media page is not CAC registration. You can skip and check later.';
export function RegistrationStep({
  draft,
  update,
  onContinue,
}: {
  draft: SetupDraft;
  update: <K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) => void;
  onContinue: () => void;
}) {
  const choices = [
    {
      value: 'registered',
      label: 'Already registered',
      hint: 'I have a CAC certificate and a BN or RC number. Continue to Jujo’s CAC verification.',
    },
    {
      value: 'not_registered',
      label: 'Not yet registered',
      hint: 'Explore optional guidance for registering a business, or carry on without it.',
    },
  ] as const;
  return (
    <SectionCard title="Is your business registered?">
      {choices.map(choice => (
        <Pressable
          key={choice.value}
          accessibilityRole="radio"
          accessibilityLabel={choice.label}
          accessibilityState={{ selected: draft.registration === choice.value }}
          onPress={() => update('registration', choice.value)}
          style={[s.choice, draft.registration === choice.value && s.selected]}
        >
          <View
            style={[s.radio, draft.registration === choice.value && s.radioOn]}
          >
            {draft.registration === choice.value && <View style={s.radioDot} />}
          </View>
          <View style={u.flex}>
            <Text style={s.choiceTitle}>{choice.label}</Text>
            <Text style={u.body}>{choice.hint}</Text>
          </View>
        </Pressable>
      ))}
      <View style={u.note}>
        <Icon name="info" color={colors.ink} size={17} />
        <View style={u.flex}>
          <Text style={u.text}>Not sure where to start?</Text>
          <Text style={u.hint}>{registrationHint}</Text>
        </View>
      </View>
      <Button
        label="Continue"
        size="compact"
        icon="arrow"
        onPress={onContinue}
        style={localStyles.layout0}
      />
    </SectionCard>
  );
}
export function RegisteredDetailsStep({
  draft,
  update,
}: {
  draft: SetupDraft;
  update: <K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) => void;
}) {
  return (
    <>
      <SectionCard title="Already registered? Let’s check your details">
        <Text style={u.body}>
          Share your existing CAC registration for a Jujo business verification
          review. This step is optional.
        </Text>
        <FormField
          compact
          label="Registered business name"
          placeholder="Enter registered business name"
          value={draft.registeredName}
          onChangeText={value => update('registeredName', value)}
          autoCapitalize="words"
          maxLength={160}
        />
        <Hint>Use the exact name shown on your CAC certificate.</Hint>
        <SelectField
          label="Registration type"
          placeholder="~Select registration type~"
          value={draft.registrationType}
          options={['BN · Business name', 'RC · Registered company']}
          onChange={value => update('registrationType', value)}
        />
        <Hint>
          Choose BN for a business name or RC for a registered company.
        </Hint>
        <FormField
          compact
          label="Bn / Rc number"
          placeholder="Enter your number as shown on the certificate"
          value={draft.registrationNumber}
          onChangeText={value => update('registrationNumber', value)}
          autoCapitalize="characters"
          maxLength={20}
        />
        <Text style={u.body}>
          Private document. Only authorised reviewers can access submitted
          files. It is never shown in your catalog or on your public business
          page.
        </Text>
        <CheckOption
          label="I confirm these details belong to my business and I’m authorised to submit them for review."
          checked={draft.consent}
          onPress={() => update('consent', !draft.consent)}
        />
        <Button
          label="Submit for review"
          leadingIcon="send"
          size="compact"
          disabled={!registrationReady(draft)}
          onPress={() =>
            Alert.alert(
              'Submission pending',
              'Your details remain a draft in this preview. The review service is not connected, so nothing has been submitted.',
            )
          }
          style={localStyles.layout1}
        />
      </SectionCard>
      <SectionCard title="What happens next?">
        <Timeline
          title="Now · Not submitted"
          description="Your details remain a draft until you submit them."
          active
        />
        <Timeline
          title="After submission · Pending review"
          description="Jujo reviews your submitted details. If anything is missing, you may be asked for a clearer document or corrections."
        />
        <Text style={u.body}>
          Submission does not mean verified. We’ll show the review outcome in
          Business profile. No approval or completion date is promised.
        </Text>
      </SectionCard>
      <SectionCard title="No CAC certificate yet?">
        <Text style={u.body}>
          Go back and choose Not yet registered to explore the proposed
          registration-help workflow. You can also skip this step and use your
          workspace.
        </Text>
      </SectionCard>
    </>
  );
}
function Hint({ children }: { children: string }) {
  return (
    <View style={[u.row, localStyles.hintRow]}>
      <Icon name="info" color="#89919C" size={13} />
      <Text style={[u.hint, u.flex, { color: colors.muted }]}>{children}</Text>
    </View>
  );
}
function Timeline({
  title,
  description,
  active = false,
}: {
  title: string;
  description: string;
  active?: boolean;
}) {
  return (
    <View style={[u.row, localStyles.timelineRow]}>
      <View style={[s.dot, active && s.activeDot]} />
      <View style={u.flex}>
        <Text style={s.timelineTitle}>{title}</Text>
        <Text style={u.body}>{description}</Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  choice: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  selected: {
    backgroundColor: '#EBF8EC',
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  radio: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD1D9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  radioDot: {
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
  choiceTitle: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: colors.ink,
  },
  dot: {
    height: 10,
    width: 10,
    borderRadius: 5,
    marginTop: 4,
    backgroundColor: '#CDD2D9',
  },
  activeDot: { backgroundColor: colors.primary },
  timelineTitle: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
    color: colors.ink,
  },
});

const localStyles = StyleSheet.create({
  hintRow: { alignItems: 'flex-start', gap: 6, marginTop: -10 },
  timelineRow: { alignItems: 'flex-start', gap: 10 },
  layout0: { minHeight: 54 },
  layout1: { minHeight: 54 },
});
