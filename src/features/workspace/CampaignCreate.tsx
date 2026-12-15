import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from '../../components/Toast';
import { catalogueApi, type Offering } from '../../lib/api/catalogue';
import { libraryApi } from '../../lib/api/library';
import {
  createCampaign,
  waitOrContinueInBackground,
  type CampaignGoal,
} from '../../lib/api/quickCreate';
import { notify } from '../../components/Toast';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { CountryPickerField } from '../../components/CountryPickerSheet';
import { DatePickerField } from '../../components/DatePickerField';
import { formatAmountInput, stripAmount } from '../../lib/amount';
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import { colors } from '../../theme';
import { pickSetupImage } from '../onboarding/media';
import type { LocalMedia } from '../onboarding/model';
import { Sheet } from '../onboarding/ui';

/*
 * Create campaign, following the web wizard (CampaignCreationWizard): Creative & goal, Audience, Budget & schedule, Review.
 * Saves a campaign plan through the quick-create API. Nothing is launched or charged until it is approved.
 */

const STEPS = [
  'Creative & goal',
  'Audience',
  'Budget & schedule',
  'Review',
] as const;
const INTRO = [
  'Choose one of your products or saved posts, then review the advertising creative and goal.',
  'Choose the places where this ad may be shown.',
  'Set your total budget and when the campaign runs.',
  'Check everything before you save the campaign for review.',
];
const PROVIDERS = ['Meta (Instagram & Facebook)', 'X'] as const;
const GOALS = [
  {
    id: 'traffic',
    title: 'More website visits',
    text: 'Send people to your website or product page.',
  },
  {
    id: 'engagement',
    title: 'More WhatsApp messages',
    text: 'Use the verified WhatsApp number linked to your Page.',
  },
  {
    id: 'awareness',
    title: 'More reach',
    text: 'Show your ad to more people.',
  },
  {
    id: 'sales',
    title: 'More website orders',
    text: 'Requires a connected pixel and purchase event.',
  },
  {
    id: 'leads',
    title: 'More website signups',
    text: 'Requires a connected pixel and lead event.',
  },
] as const;
const PLACEMENTS = [
  'Instagram feed',
  'Instagram stories',
  'Facebook feed',
  'Facebook stories',
];

export function CampaignCreate({
  onClose,
  onDone,
  businessId,
}: {
  businessId?: string | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [step, setStep] = useState(0);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveStage, setSaveStage] = useState('Saving campaign…');
  const [canBackground, setCanBackground] = useState(false);
  const detachRef = useRef(false);
  useEffect(() => {
    if (!businessId) return;
    catalogueApi
      .list(businessId)
      .then(r => setOfferings(r.items))
      .catch(() => undefined);
  }, [businessId]);
  const SOURCES = [
    ...offerings.map(o => o.name),
    'General business promotion',
  ];
  async function submit() {
    if (!businessId || saving) return;
    detachRef.current = false;
    setSaving(true);
    setCanBackground(false);
    setSaveStage(media ? 'Uploading media…' : 'Submitting campaign…');
    try {
      const offering = offerings.find(o => o.name === source);
      const asset_ids: string[] = [];
      if (media) {
        const up = await libraryApi.upload(businessId, {
          uri: media.uri,
          name: media.name,
          type: media.type,
        });
        asset_ids.push(up.id);
      }
      setSaveStage('Submitting campaign…');
      const goalMap: Record<string, CampaignGoal> = {
        traffic: 'website_views',
        engagement: 'messages',
        awareness: 'awareness',
        sales: 'sales',
        leads: 'signups',
      };
      const days =
        from && to
          ? Math.min(
              90,
              Math.max(
                1,
                Math.round((Date.parse(to) - Date.parse(from)) / 86400000),
              ),
            )
          : 7;
      const countryCodes = Array.from(
        new Set(
          country
            .split(',')
            .map(c => c.trim().toUpperCase())
            .filter(c => /^[A-Z]{2}$/.test(c)),
        ),
      );
      const selectedPlacements = [
        placements.some(p => p.startsWith('Instagram')) ? 'instagram' : null,
        placements.some(p => p.startsWith('Facebook')) ? 'facebook' : null,
      ].filter((p): p is 'instagram' | 'facebook' => p !== null);
      const parsedStart = from ? Date.parse(`${from}T09:00:00Z`) : NaN;
      const minFutureStart = Date.now() + 35 * 60_000;
      const startsAt = Number.isFinite(parsedStart)
        ? new Date(Math.max(parsedStart, minFutureStart)).toISOString()
        : undefined;
      const isMessages = goal === 'engagement';
      const accepted = await createCampaign(businessId, {
        name: name.trim(),
        concept: copy.trim() || headline.trim() || name.trim(),
        goal: goalMap[goal] ?? 'awareness',
        budget_amount_minor: Math.max(
          100,
          Math.round(Number(stripAmount(budget)) * 100),
        ),
        days_running: days,
        placements:
          selectedPlacements.length > 0
            ? selectedPlacements
            : ['facebook', 'instagram'],
        destination_url: !isMessages ? website.trim() || undefined : undefined,
        whatsapp_phone: isMessages ? phone.trim() || undefined : undefined,
        offering_id: offering?.id,
        asset_ids,
        audience: {
          countries: countryCodes.length > 0 ? countryCodes.slice(0, 5) : ['NG'],
          location_scope: city.trim() ? 'local' : 'country',
          location_query: city.trim(),
          age_min: Number(ageMin) || 18,
          age_max: Number(ageMax) || 65,
          audience_notes: '',
        },
        starts_at: startsAt,
      });
      setSaveStage('Building your campaign…');
      setCanBackground(true);
      const result = await waitOrContinueInBackground(
        businessId,
        accepted.run_id,
        {
          shouldDetach: () => detachRef.current,
          onDone: () => {
            toast.success(
              'Campaign ready!',
              `"${name.trim()}" is saved and ready to review.`,
            );
            onDone();
          },
          onError: msg => {
            toast.error('Campaign creation failed', msg);
          },
        },
      );
      if (result.background) {
        toast.info(
          'Creating in the background',
          'You can keep using JUJO — we’ll let you know as soon as your campaign is ready.',
        );
        onDone();
      } else {
        toast.success(
          'Campaign saved',
          'Review it before anything is launched.',
        );
        onDone();
      }
    } catch (e) {
      toast.error(
        'Could not save the campaign',
        e instanceof Error ? e.message : undefined,
      );
    } finally {
      setSaving(false);
      setCanBackground(false);
    }
  }
  const [source, setSource] = useState('');
  const [provider, setProvider] = useState<(typeof PROVIDERS)[number]>(
    PROVIDERS[0],
  );
  const [name, setName] = useState('');
  const [goal, setGoal] = useState<(typeof GOALS)[number]['id']>('traffic');
  const [placements, setPlacements] = useState<string[]>([
    'Instagram feed',
    'Facebook feed',
  ]);
  const [website, setWebsite] = useState('');
  const [phone, setPhone] = useState('');
  const [copy, setCopy] = useState('');
  const [headline, setHeadline] = useState('');
  const [media, setMedia] = useState<LocalMedia | null>(null);
  const [country, setCountry] = useState('NG');
  const [city, setCity] = useState('');
  const [ageMin, setAgeMin] = useState('18');
  const [ageMax, setAgeMax] = useState('65');
  const [budget, setBudget] = useState('');
  const [daily, setDaily] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [ordinary, setOrdinary] = useState(false);
  const [pick, setPick] = useState<'source' | 'provider' | null>(null);
  const [launch, setLaunch] = useState(false);
  const [error, setError] = useState('');

  const isX = provider === 'X';
  const date = /^\d{4}-\d{2}-\d{2}$/;

  function problem(): string {
    if (step === 0) {
      if (!source) return 'Choose what you want to promote.';
      if (name.trim().length < 3) return 'Give the campaign a name.';
      if (!isX && placements.length === 0)
        return 'Choose at least one placement.';
      if (!isX && goal === 'engagement' && !phone.trim())
        return 'Enter the WhatsApp number linked to your Page.';
      if (
        !isX &&
        goal !== 'engagement' &&
        !/^https?:\/\/\S+\.\S+/.test(website.trim())
      )
        return 'Enter the website or product page link, starting with https://.';
      if (copy.trim().length < 10) return 'Add the ad copy people will read.';
    }
    if (step === 1) {
      if (!/^[A-Za-z]{2}(\s*,\s*[A-Za-z]{2})*$/.test(country.trim()))
        return 'Select at least one target country.';
      const lo = Number(ageMin);
      const hi = Number(ageMax);
      if (!(lo >= 18 && hi <= 65 && lo <= hi))
        return 'Ages must be between 18 and 65, with the minimum not above the maximum.';
    }
    if (step === 2) {
      if (!(Number(budget) > 0)) return 'Enter a total budget above zero.';
      if (isX && !(Number(daily) > 0))
        return 'Enter a daily budget above zero.';
      if (!date.test(from) || !date.test(to))
        return 'Enter both dates as YYYY-MM-DD.';
      if (to < from) return 'The end date must be after the start date.';
    }
    if (step === 3 && !(reviewed && ordinary))
      return 'Confirm both statements to continue.';
    return '';
  }
  function next() {
    const message = problem();
    setError(message);
    if (message) return;
    if (step < 3) setStep(step + 1);
    else setLaunch(true);
  }

  const goalTitle = GOALS.find(g => g.id === goal)?.title;
  const summary: Array<[string, string]> = [
    ['Campaign', name || '—'],
    ['Promoting', source || '—'],
    ['Where', isX ? 'X' : `Meta · ${placements.join(', ')}`],
    ['Goal', isX ? 'More reach' : goalTitle ?? '—'],
    [
      'Audience',
      `${country.toUpperCase()}${
        city ? `, ${city}` : ''
      } · ages ${ageMin}–${ageMax}`,
    ],
    ['Budget', budget ? `₦${Number(budget).toLocaleString('en-NG')}` : '—'],
    ['Schedule', from && to ? `${from} to ${to}` : '—'],
  ];

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.safe}>
      <View style={s.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => (step ? setStep(step - 1) : onClose())}
          hitSlop={10}
        >
          <Icon name="arrowLeft" size={24} color={colors.forest} />
        </Pressable>
        <Text style={s.topTitle}>Create campaign</Text>
        <View style={s.topSpace} />
      </View>
      <View style={s.steps}>
        {STEPS.map((label, i) => (
          <View key={label} style={[s.bar, i <= step && s.barOn]} />
        ))}
      </View>
      <KeyboardFormScroll
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.stepNo}>Step {step + 1} of 4</Text>
        <Text style={s.h1}>{STEPS[step]}</Text>
        <Text style={s.copy}>{INTRO[step]}</Text>

        {step === 0 && (
          <>
            <Field label="What do you want to promote?">
              <Select
                value={source}
                placeholder="Choose a product or saved post"
                onPress={() => setPick('source')}
              />
            </Field>
            <Field label="Where should it run?">
              <Select value={provider} onPress={() => setPick('provider')} />
            </Field>
            <Field label="Campaign name">
              <TextInput
                value={name}
                onChangeText={setName}
                maxLength={180}
                placeholder="e.g. December collection"
                placeholderTextColor={colors.muted}
                style={s.input}
              />
            </Field>
            {!isX && (
              <>
                <Text style={s.label}>What should this ad do?</Text>
                {GOALS.map(g => (
                  <Pressable
                    key={g.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: goal === g.id }}
                    onPress={() => setGoal(g.id)}
                    style={[s.choice, goal === g.id && s.choiceOn]}
                  >
                    <View style={[s.radio, goal === g.id && s.radioOn]} />
                    <View style={s.flex}>
                      <Text style={s.choiceTitle}>{g.title}</Text>
                      <Text style={s.help}>{g.text}</Text>
                    </View>
                  </Pressable>
                ))}
                <Text style={s.label}>Placements</Text>
                <View style={s.chips}>
                  {PLACEMENTS.map(p => (
                    <Pressable
                      key={p}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: placements.includes(p) }}
                      onPress={() =>
                        setPlacements(old =>
                          old.includes(p)
                            ? old.filter(x => x !== p)
                            : [...old, p],
                        )
                      }
                      style={[s.pill, placements.includes(p) && s.pillOn]}
                    >
                      <Text
                        style={[
                          s.pillText,
                          placements.includes(p) && s.pillTextOn,
                        ]}
                      >
                        {p}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {goal === 'engagement' ? (
                  <Field label="Page-linked WhatsApp number">
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                      placeholder="+234 XXX XXXX XXX"
                      placeholderTextColor={colors.muted}
                      style={s.input}
                    />
                  </Field>
                ) : (
                  <Field label="Website or product page">
                    <TextInput
                      value={website}
                      onChangeText={setWebsite}
                      autoCapitalize="none"
                      keyboardType="url"
                      placeholder="https://"
                      placeholderTextColor={colors.muted}
                      style={s.input}
                    />
                  </Field>
                )}
              </>
            )}
            <Field label="Ad copy">
              <TextInput
                value={copy}
                onChangeText={setCopy}
                maxLength={2200}
                multiline
                placeholder="What should people read?"
                placeholderTextColor={colors.muted}
                style={[s.input, s.area]}
              />
            </Field>
            <Field label="Headline (optional)">
              <TextInput
                value={headline}
                onChangeText={setHeadline}
                maxLength={255}
                placeholder="A short headline"
                placeholderTextColor={colors.muted}
                style={s.input}
              />
            </Field>
            <Field label="Campaign image">
              {media ? (
                <View style={s.mediaRow}>
                  <Image source={{ uri: media.uri }} style={s.thumb} />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setMedia(null)}
                  >
                    <Text style={s.link}>Remove</Text>
                  </Pressable>
                </View>
              ) : (
                <Button
                  variant="outline"
                  label="Choose image"
                  icon="upload"
                  onPress={() => {
                    void pickSetupImage()
                      .then(file => file && setMedia(file))
                      .catch(() => notify('Could not open photos'));
                  }}
                />
              )}
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={s.h2}>Where are your customers?</Text>
            <Field label="Countries">
              <CountryPickerField
                multi
                max={5}
                value={country}
                onChange={setCountry}
                placeholder="Select target countries"
              />
              <Text style={s.help}>
                Select up to 5 target countries for your campaign.
              </Text>
            </Field>
            <Field label="City (optional)">
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="e.g. Lagos"
                placeholderTextColor={colors.muted}
                style={s.input}
              />
              <Text style={s.help}>
                Without a city, the ad covers the whole selected country.
              </Text>
            </Field>
            <View style={s.pair}>
              <View style={s.flex}>
                <Field label="Minimum age">
                  <TextInput
                    value={ageMin}
                    onChangeText={setAgeMin}
                    keyboardType="number-pad"
                    maxLength={2}
                    style={s.input}
                  />
                </Field>
              </View>
              <View style={s.flex}>
                <Field label="Maximum age">
                  <TextInput
                    value={ageMax}
                    onChangeText={setAgeMax}
                    keyboardType="number-pad"
                    maxLength={2}
                    style={s.input}
                  />
                </Field>
              </View>
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Field label="Total budget cap (₦)">
              <TextInput
                value={formatAmountInput(budget)}
                onChangeText={v =>
                  setBudget(stripAmount(v).replace(/[^\d.]/g, ''))
                }
                keyboardType="decimal-pad"
                placeholder="e.g. 50,000"
                placeholderTextColor={colors.muted}
                style={s.input}
              />
              <Text style={s.help}>
                A lifetime budget is the total, not a daily spend promise.
              </Text>
            </Field>
            {isX && (
              <Field label="Daily budget cap (₦)">
                <TextInput
                  value={formatAmountInput(daily)}
                  onChangeText={v =>
                    setDaily(stripAmount(v).replace(/[^\d.]/g, ''))
                  }
                  keyboardType="decimal-pad"
                  style={s.input}
                />
              </Field>
            )}
            <Text style={s.h2}>Schedule</Text>
            <View style={s.pair}>
              <View style={s.flex}>
                <Field label="Starts">
                  <DatePickerField
                    title="Start date"
                    value={from}
                    onChange={setFrom}
                    placeholder="Select start date"
                  />
                </Field>
              </View>
              <View style={s.flex}>
                <Field label="Ends">
                  <DatePickerField
                    title="End date"
                    value={to}
                    onChange={setTo}
                    placeholder="Select end date"
                  />
                </Field>
              </View>
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <View style={s.card}>
              <Text style={s.cardTitle}>Campaign summary</Text>
              {summary.map(([k, v]) => (
                <View key={k} style={s.kv}>
                  <Text style={s.help}>{k}</Text>
                  <Text style={s.kvValue}>{v}</Text>
                </View>
              ))}
            </View>
            <Check
              on={reviewed}
              onPress={() => setReviewed(x => !x)}
              text="I have reviewed the creative and its claims, the audience and the budget."
            />
            <Check
              on={ordinary}
              onPress={() => setOrdinary(x => !x)}
              text="This campaign is not about housing, employment, credit or social issues."
            />
          </>
        )}
        {!!error && (
          <Text style={s.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
      </KeyboardFormScroll>

      <View style={s.footer}>
        {step > 0 && (
          <View style={s.flex}>
            <Button
              variant="outline"
              label="Back"
              onPress={() => {
                setError('');
                setStep(step - 1);
              }}
            />
          </View>
        )}
        <View style={s.flex}>
          <Button
            label={
              saving
                ? saveStage
                : step === 3
                ? 'Review and launch'
                : 'Continue'
            }
            disabled={saving}
            icon="arrow"
            onPress={next}
          />
        </View>
      </View>
      {saving && canBackground && (
        <View style={s.bgBanner}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Image
              source={require('../../assets/motions/jujo-bus-sending.gif')}
              style={{ width: 52, height: 52 }}
              resizeMode="contain"
            />
            <Text style={[s.bgBannerText, { flex: 1 }]}>
              Taking a moment to build your campaign. You can keep using JUJO
              while this finishes.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              detachRef.current = true;
            }}
            style={s.bgBannerBtn}
          >
            <Text style={s.bgBannerBtnText}>Continue in background</Text>
          </Pressable>
        </View>
      )}

      <Sheet
        visible={pick !== null}
        onClose={() => setPick(null)}
        title={pick === 'source' ? 'What to promote' : 'Where it runs'}
      >
        {(pick === 'source' ? SOURCES : [...PROVIDERS]).map(o => (
          <Pressable
            key={o}
            accessibilityRole="button"
            onPress={() => {
              if (pick === 'source') setSource(o);
              else setProvider(o as (typeof PROVIDERS)[number]);
              setPick(null);
            }}
            style={s.option}
          >
            <Text style={s.optionText}>{o}</Text>
          </Pressable>
        ))}
      </Sheet>

      <Sheet
        visible={launch}
        onClose={() => setLaunch(false)}
        title="Launch this campaign?"
      >
        <Text style={s.copy}>
          Your campaign goes to the business owner for review first. Nothing is
          created or charged until it is approved.
        </Text>
        <Button
          label="Save for review"
          disabled={saving}
          onPress={() => {
            setLaunch(false);
            void submit();
          }}
        />
        <Button
          variant="outline"
          label="Keep editing"
          onPress={() => setLaunch(false)}
        />
      </Sheet>
    </SafeAreaView>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      {children}
    </View>
  );
}
function Select({
  value,
  placeholder,
  onPress,
}: {
  value: string;
  placeholder?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[s.input, s.selectRow]}
    >
      <Text style={value ? s.inputText : s.placeholder} numberOfLines={1}>
        {value || placeholder}
      </Text>
      <Icon name="down" size={16} color={colors.forest} />
    </Pressable>
  );
}
function Check({
  on,
  onPress,
  text,
}: {
  on: boolean;
  onPress: () => void;
  text: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={s.check}
    >
      <View style={[s.box, on && s.boxOn]}>
        {on && <Icon name="check" size={14} color={colors.white} />}
      </View>
      <Text style={s.checkText}>{text}</Text>
    </Pressable>
  );
}

const green = '#3A7A43';
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  flex: { flex: 1 },
  top: {
    height: 52,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topTitle: { fontSize: 16, fontWeight: '600', color: colors.forest },
  topSpace: { width: 24 },
  bgBanner: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#EAF4EC',
    borderWidth: 1,
    borderColor: '#C5E1CC',
    gap: 8,
  },
  bgBannerText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.forest,
  },
  bgBannerBtn: {
    alignSelf: 'flex-start',
    backgroundColor: green,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  bgBannerBtnText: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '700',
  },
  steps: { flexDirection: 'row', gap: 4, paddingHorizontal: 20 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#E1E8E2' },
  barOn: { backgroundColor: green },
  content: { padding: 20, gap: 14 },
  stepNo: { fontSize: 11, color: green, fontWeight: '600' },
  h1: { fontSize: 26, fontWeight: '700', color: colors.forest },
  h2: { fontSize: 18, fontWeight: '700', color: colors.forest },
  copy: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.forest },
  help: { fontSize: 11, lineHeight: 16, color: colors.workspaceMuted },
  input: {
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    color: colors.forest,
    fontSize: 14,
    justifyContent: 'center',
  },
  area: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inputText: { flex: 1, fontSize: 14, color: colors.forest },
  placeholder: { flex: 1, fontSize: 14, color: colors.muted },
  choice: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    backgroundColor: colors.white,
  },
  choiceOn: { borderColor: green, backgroundColor: '#EAF2EC' },
  choiceTitle: { fontSize: 14, fontWeight: '600', color: colors.forest },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#9FB2A5',
    marginTop: 1,
  },
  radioOn: { borderColor: green, borderWidth: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    backgroundColor: colors.white,
  },
  pillOn: { backgroundColor: green, borderColor: green },
  pillText: { fontSize: 12, color: colors.forest },
  pillTextOn: { color: colors.white },
  mediaRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 86, height: 66, borderRadius: 8 },
  link: { color: green, fontSize: 14, fontWeight: '600' },
  pair: { flexDirection: 'row', gap: 10 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.forest },
  kv: {
    gap: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2EF',
    paddingBottom: 8,
  },
  kvValue: { fontSize: 14, fontWeight: '600', color: colors.forest },
  check: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  checkText: { flex: 1, fontSize: 12, lineHeight: 17, color: colors.forest },
  box: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: green },
  error: { fontSize: 13, color: colors.error },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E8EEE9',
    backgroundColor: colors.workspaceCanvas,
  },
  option: { paddingVertical: 14 },
  optionText: { fontSize: 16, color: colors.forest },
});
