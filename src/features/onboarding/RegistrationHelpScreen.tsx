import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import { notify } from '../../components/Toast';
import { useState, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { PhoneField } from '../../components/PhoneField';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import {
  guidanceErrors,
  localGovernments,
  nigeriaStates,
  type GuidanceDraft,
} from './guidance';
import {
  CheckOption,
  CircleButton,
  SectionCard,
  SelectField,
  setupStyles as u,
} from './ui';

export function RegistrationHelpScreen({
  draft,
  onChange,
  onClose,
  onSave,
}: {
  draft: GuidanceDraft;
  onChange: (draft: GuidanceDraft) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const currentDraft = useRef(draft);
  currentDraft.current = draft;
  function update<K extends keyof GuidanceDraft>(
    key: K,
    value: GuidanceDraft[K],
  ) {
    const nextDraft = {
      ...currentDraft.current,
      [key]: value,
      ...(key === 'state' ? { lga: '' } : {}),
    };
    currentDraft.current = nextDraft;
    onChange(nextDraft);
    setErrors(previous => ({ ...previous, [key]: '' }));
  }
  function save() {
    const issues = guidanceErrors(draft);
    setErrors(issues);
    if (!Object.keys(issues).length) {
      onSave();
    }
  }
  async function portal() {
    try {
      await Linking.openURL('https://icrp.cac.gov.ng/');
    } catch {
      notify(
        'Could not open CAC portal',
        'Please visit https://icrp.cac.gov.ng in your browser.',
      );
    }
  }
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
      <View style={s.header}>
        <CircleButton
          label="Back to registration"
          icon="back"
          onPress={onClose}
        />
        <Text style={s.headerTitle}>Registration help</Text>
      </View>
      <KeyboardAvoidingView
        style={u.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <KeyboardFormScroll
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={s.eyebrow}>LET’S GET YOU SET UP</Text>
          <Text accessibilityRole="header" style={s.title}>
            A little guidance for your next chapter.
          </Text>
          <Text style={s.description}>
            Register my business · Prepare your details for an optional request
            for guidance.
          </Text>
          <SectionCard
            title="Business name preference"
            subtitle="Tell us your preferred names. Availability must be checked through CAC."
          >
            <FormField
              compact
              label="First choice"
              placeholder="Enter your first choice"
              value={draft.first}
              onChangeText={v => update('first', v)}
              error={errors.first}
              maxLength={160}
              autoCapitalize="words"
            />
            <FormField
              compact
              label="Alternative name"
              placeholder="Enter an alternative name"
              value={draft.alternative}
              onChangeText={v => update('alternative', v)}
              maxLength={160}
              autoCapitalize="words"
            />
            <Text style={u.body}>
              These names are preferences, not reservations or approvals.
            </Text>
          </SectionCard>
          <SectionCard title="About the business">
            <SelectField
              label="Business type"
              placeholder="~Select business type~"
              options={[
                'Business name',
                'Limited company',
                'Limited partnership',
                'Limited liability partnership',
              ]}
              value={draft.type}
              onChange={v => update('type', v)}
              error={errors.type}
            />
            <FormField
              compact
              label="Main business activity"
              placeholder="Describe what your business does"
              multiline
              textAlignVertical="top"
              style={s.activity}
              value={draft.activity}
              onChangeText={v => update('activity', v)}
              maxLength={500}
              error={errors.activity}
            />
            <FormField
              compact
              label="Business address"
              placeholder="Enter street address"
              value={draft.address}
              onChangeText={v => update('address', v)}
              maxLength={240}
              error={errors.address}
              autoCapitalize="words"
            />
            <View style={s.hint}>
              <Icon name="info" size={13} color="#89919C" />
              <Text style={[u.hint, u.flex]}>
                Add your full street address before making an official
                application.
              </Text>
            </View>
            <View style={u.twoColumns}>
              <View style={u.flex}>
                <SelectField
                  label="State"
                  placeholder="~Select state~"
                  options={nigeriaStates}
                  value={draft.state}
                  onChange={v => update('state', v)}
                  error={errors.state}
                />
              </View>
              <View style={u.flex}>
                <SelectField
                  label="Local government"
                  placeholder={
                    draft.state ? '~Select local govt~' : '~Select state first~'
                  }
                  options={localGovernments(draft.state)}
                  value={draft.lga}
                  onChange={v => update('lga', v)}
                  error={errors.lga}
                />
              </View>
            </View>
          </SectionCard>
          <SectionCard title="Owner details">
            <FormField
              compact
              label="Owner full name"
              placeholder="Enter full name"
              value={draft.owner}
              onChangeText={v => update('owner', v)}
              maxLength={160}
              autoCapitalize="words"
              error={errors.owner}
            />
            <FormField
              compact
              label="Contact email"
              placeholder="Enter email address"
              value={draft.email}
              onChangeText={v => update('email', v)}
              keyboardType="email-address"
              autoComplete="email"
              error={errors.email}
            />
            <PhoneField
              label="Phone number"
              compact
              value={draft.phone}
              country={draft.country}
              onChange={v => update('phone', v)}
              onCountryChange={v => update('country', v)}
              error={errors.phone}
            />
          </SectionCard>
          <SectionCard>
            <CheckOption
              label="I confirm these details belong to my business and I’m authorised to submit them for review."
              checked={draft.consent}
              onPress={() => update('consent', !draft.consent)}
            />
            {errors.consent && (
              <Text accessibilityRole="alert" style={u.error}>
                {errors.consent}
              </Text>
            )}
            <Text style={u.hint}>
              Your owner details are private and won’t appear on your business
              page. Do not share identity documents in public messages.
            </Text>
          </SectionCard>
          <SectionCard title="What to have ready">
            <Badge>Document checklist · Private</Badge>
            <View style={s.list}>
              {[
                'Preferred business names',
                'Owner’s legal name and contact',
                'Full business and owner address',
                'Valid identity document, if required',
                'Details of your business activity',
              ].map(item => (
                <View key={item} style={s.checkRow}>
                  <View style={s.check}>
                    <Icon name="check" size={10} color={colors.primary} />
                  </View>
                  <Text style={s.checkText}>{item}</Text>
                </View>
              ))}
            </View>
            <Text style={u.hint}>
              The exact documents depend on the business type. Check current
              requirements on CAC’s official portal. No documents are uploaded
              here.
            </Text>
          </SectionCard>
          <SectionCard title="Prefer to do it yourself?">
            <Badge>Official portal handoff</Badge>
            <Text style={u.body}>
              Continue on the official CAC portal to check names, review
              requirements and make your application yourself.
            </Text>
            <Button
              label="Continue on CAC portal"
              leadingIcon="external"
              size="compact"
              onPress={portal}
            />
          </SectionCard>
          <View style={s.notice}>
            <Icon name="info" size={16} color={colors.ink} />
            <View style={u.flex}>
              <Text style={s.noticeTitle}>
                No approval or timeline promised
              </Text>
              <Text style={u.hint}>
                Only CAC can determine an application’s outcome. Saving this
                form is not registration, verification or a payment.
              </Text>
            </View>
          </View>
        </KeyboardFormScroll>
        <SafeAreaView edges={['bottom']} style={s.footer}>
          <View style={s.close}>
            <Button
              label="Close"
              leadingIcon="closeCircle"
              size="compact"
              variant="outline"
              onPress={onClose}
            />
          </View>
          <View style={u.flex}>
            <Button
              label="Save guidance request"
              icon="arrow"
              size="compact"
              onPress={save}
            />
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Badge({ children }: { children: string }) {
  return (
    <View style={s.badge}>
      <Text style={s.badgeText}>{children}</Text>
    </View>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: {
    padding: 16,
    minHeight: 58,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '600', color: colors.ink },
  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 16,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  eyebrow: { fontSize: 12, fontWeight: '600', color: colors.primary },
  title: {
    fontSize: 24,
    lineHeight: 31,
    letterSpacing: -0.5,
    fontWeight: '600',
    color: colors.forest,
    marginTop: -6,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: '#71857B',
    marginTop: -6,
    marginBottom: 4,
  },
  activity: { height: 110 },
  hint: { flexDirection: 'row', gap: 6, marginTop: -10 },
  footer: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: 16,
    flexDirection: 'row',
    gap: 10,
  },
  close: { width: 92 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.mint,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  badgeText: { color: colors.primary, fontSize: 11 },
  list: { gap: 8 },
  checkRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  check: {
    height: 13,
    width: 13,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { fontSize: 12, color: colors.ink, flex: 1 },
  notice: {
    backgroundColor: '#E3EFE6',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    gap: 8,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: 3,
  },
});
