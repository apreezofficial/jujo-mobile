import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import {
  ColorPalettePicker,
  colorNameFor,
} from '../../components/ColorPalettePicker';
import { DatePickerField } from '../../components/DatePickerField';
import { notify, toast } from '../../components/Toast';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import { authApi } from '../../lib/api/auth';
import {
  brandValuesFromProfile,
  loadBrand,
  saveBrand,
} from '../../lib/api/brand';
import { saveBusinessProfile } from '../../lib/api/onboarding';
import {
  connectionsApi,
  type MetaConnection,
  type XConnection,
} from '../../lib/api/connections';
import {
  inviteMember,
  teamApi,
  type TeamInvitation,
  type TeamMember,
} from '../../lib/api/team';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { colors as c } from '../../theme';
import { Icon } from '../../components/Icon';
import { Sheet } from '../onboarding/ui';
import {
  WorkspaceHeader,
  BottomNavigation,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';
import { pickSetupImage } from '../onboarding/media';

const store = createAsyncStorage('jujoWorkspace');
export type WorkspacePage =
  | 'Business settings'
  | 'Business profile'
  | 'Customers'
  | 'Support'
  | 'Business verification'
  | 'Team management'
  | 'Account center'
  | 'Business registration (CAC)';
const preview = () => notify('Coming soon', 'This will be available shortly.');
function Copy({ children }: { children: ReactNode }) {
  return <Text style={s.copy}>{children}</Text>;
}
function Head({
  title,
  intro,
  eyebrow,
}: {
  title: string;
  intro?: string;
  eyebrow?: string;
}) {
  return (
    <View style={s.block}>
      {eyebrow && <Text style={s.green}>{eyebrow}</Text>}
      <Text style={s.title}>{title}</Text>
      {intro && <Copy>{intro}</Copy>}
    </View>
  );
}
function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      {title && <Text style={s.heading}>{title}</Text>}
      {children}
    </View>
  );
}
function Button({
  label,
  onPress,
  outline = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  outline?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[s.button, outline && s.outline, disabled && { opacity: 0.45 }]}
    >
      <Text style={outline ? s.green : s.white}>{label}</Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  change,
  multiline,
  placeholder,
  secret,
  locked,
}: {
  label: string;
  value?: string;
  change?: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
  secret?: boolean;
  locked?: boolean;
}) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        placeholder={placeholder ?? label}
        placeholderTextColor={c.muted}
        editable={!locked}
        secureTextEntry={secret}
        multiline={multiline}
        style={[s.input, multiline && s.area]}
      />
    </View>
  );
}
function Chips({
  options,
  value,
  select,
}: {
  options: readonly string[];
  value: string;
  select: (value: string) => void;
}) {
  return (
    <View style={s.chips}>
      {options.map(option => (
        <Pressable
          key={option}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === option }}
          onPress={() => select(option)}
          style={[s.chip, value === option && s.selected]}
        >
          <Text style={value === option ? s.white : s.label}>{option}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function Select({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value?: string;
  options: string[];
  change: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        style={[s.input, s.row]}
        onPress={() => setOpen(true)}
      >
        <Text style={s.label}>{value || 'Select ' + label.toLowerCase()}</Text>
        <Icon name="down" size={15} />
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        {options.map(option => (
          <Pressable
            key={option}
            style={s.line}
            onPress={() => {
              change(option);
              setOpen(false);
            }}
          >
            <Text style={s.label}>{option}</Text>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}
function useFields(initial: Record<string, string> = {}) {
  const [values, setValues] = useState(initial);
  function set(key: string, value: string) {
    setValues(old => ({ ...old, [key]: value }));
  }
  function field(label: string, multiline = false) {
    return (
      <Field
        key={label}
        label={label}
        value={values[label] ?? ''}
        change={v => set(label, v)}
        multiline={multiline}
      />
    );
  }
  return { values, set, setValues, field };
}
const steps = ['Business', 'Proprietor', 'Documents', 'Review'];
const states = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];
const categories = [
  'Fashion and beauty',
  'Food and drinks',
  'Home and living',
  'Technology',
  'Professional services',
  'Other',
];
function Registration({ close }: { close: () => void }) {
  const [step, setStep] = useState(0);
  const business = useFields(),
    proprietor = useFields();
  const [documents, setDocuments] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [complete, setComplete] = useState(false);
  useEffect(() => {
    let active = true;
    void store
      .getItem('cac-preview-step')
      .then(value => {
        if (active && value && /^[0-3]$/.test(value)) setStep(Number(value));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  function address(fields: ReturnType<typeof useFields>, title: string) {
    return (
      <>
        <Text style={s.heading}>{title}</Text>
        {fields.field('Office / Street number')}
        {fields.field('Street')}
        <View style={s.pair}>
          {fields.field('City / Town')}
          {fields.field('LGA (Optional)')}
        </View>
        <View style={s.pair}>
          <Select
            label="State"
            value={fields.values.State}
            options={states}
            change={v => fields.set('State', v)}
          />
          {fields.field('Postal code (Optional)')}
        </View>
      </>
    );
  }
  return (
    <Frame
      title="Business registration"
      close={close}
      footer={
        <View style={s.footer}>
          <Copy>Save your draft progress to continue later</Copy>
          <View style={s.chips}>
            {step > 0 && (
              <Button
                outline
                label="‹ Back"
                onPress={() => setStep(step - 1)}
              />
            )}
            <Button
              outline
              label="Save as draft"
              onPress={() => {
                void store
                  .setItem('cac-preview-step', String(step))
                  .then(() =>
                    notify(
                      'Progress saved',
                      'Pick up where you left off any time.',
                    ),
                  )
                  .catch(() => notify('Could not save your progress'));
              }}
            />
            {step < 3 && (
              <Button label="Continue →" onPress={() => setStep(step + 1)} />
            )}
          </View>
        </View>
      }
    >
      <KeyboardFormScroll
        key={step}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 && (
          <Head
            title="Business registration"
            eyebrow="BUSINESS / WORKSPACE"
            intro="Register your business name with CAC in a few steps."
          />
        )}
        <View style={s.stepper}>
          <View style={s.stepperHead}>
            <Text style={s.stepperLabel}>STEP {step + 1} OF 4</Text>
            <Text style={s.stepperName}>
              {
                [
                  'Business information',
                  'Proprietor',
                  'Documents',
                  'Review and submit',
                ][step]
              }
            </Text>
          </View>
          <View style={s.stepperBars}>
            {steps.map((label, i) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{
                  selected: i === step,
                  disabled: i > step,
                }}
                disabled={i > step}
                onPress={() => setStep(i)}
                hitSlop={6}
                style={[s.stepperBar, i <= step && s.stepperBarOn]}
              />
            ))}
          </View>
        </View>
        <View style={s.privateBanner}>
          <Text style={s.privateTitle}>Your information is private</Text>
          <Copy>
            Your identity details and documents are submitted securely and are
            not added to your public media library.
          </Copy>
        </View>
        <Card>
          <Text style={s.heading}>
            {
              [
                'Business information',
                'Proprietor',
                'Documents',
                'Review and submit',
              ][step]
            }
          </Text>
          {step === 0 && (
            <>
              <Copy>
                Choose the business name you want to register and where the
                business operates.
              </Copy>
              {business.field('First proposed name')}
              {business.field('Alternative name (Optional)')}
              <Select
                label="Business category"
                options={categories}
                value={business.values['Business category']}
                change={v => business.set('Business category', v)}
              />
              {business.field('Business email')}
              {business.field('Phone')}
              {address(business, 'Business address')}
            </>
          )}
          {step === 1 && (
            <>
              <Copy>
                Enter the proprietor’s details exactly as they appear on the NIN
                slip.
              </Copy>
              <View style={s.pair}>
                {proprietor.field('First name')}
                {proprietor.field('Last name')}
              </View>
              {proprietor.field('Other name')}
              <View style={s.pair}>
                <Select
                  label="Gender"
                  options={['Female', 'Male', 'Prefer not to say']}
                  value={proprietor.values.Gender}
                  change={v => proprietor.set('Gender', v)}
                />
                <View style={s.field}>
                  <Text style={s.label}>Date of birth</Text>
                  <DatePickerField
                    title="Date of birth"
                    value={proprietor.values['Date of birth'] ?? ''}
                    onChange={v => proprietor.set('Date of birth', v)}
                    placeholder="Select date of birth"
                    showQuickOffsets={false}
                  />
                </View>
              </View>
              <Select
                label="Nationality"
                value={proprietor.values.Nationality ?? 'Nigerian'}
                options={['Nigerian']}
                change={v => proprietor.set('Nationality', v)}
              />
              <Field
                label="National identification number (NIN)"
                value={proprietor.values.NIN}
                change={v =>
                  proprietor.set('NIN', v.replace(/\D/g, '').slice(0, 11))
                }
                placeholder="11-digit NIN"
                secret
              />
              {proprietor.field('Email')}
              {proprietor.field('Phone')}
              {address(proprietor, 'Proprietor residential address')}
            </>
          )}
          {step === 2 && (
            <>
              <Copy>
                Upload clear files. The server checks file contents before
                sending them securely.
              </Copy>
              {[
                'NIN slip',
                'Passport photograph',
                'Signature',
                'Supporting document (Optional)',
              ].map(label => (
                <View key={label} style={s.block}>
                  <Text style={s.label}>{label}</Text>
                  <Pressable
                    style={s.upload}
                    onPress={() =>
                      setDocuments(old =>
                        old.includes(label)
                          ? old.filter(x => x !== label)
                          : [...old, label],
                      )
                    }
                  >
                    <Text style={s.green}>
                      {documents.includes(label)
                        ? '✓ Attached · Remove'
                        : '↑ Tap to upload'}
                    </Text>
                    <Copy>Attachment added</Copy>
                  </Pressable>
                </View>
              ))}
            </>
          )}
          {step === 3 && (
            <>
              {[
                ['Proposed name', business.values['First proposed name']],
                ['Business category', business.values['Business category']],
                ['Email', business.values['Business email']],
                ['Phone', business.values.Phone],
                [
                  'Proprietor',
                  [
                    proprietor.values['First name'],
                    proprietor.values['Last name'],
                  ]
                    .filter(Boolean)
                    .join(' '),
                ],
                [
                  'NIN',
                  proprietor.values.NIN
                    ? '•••••••' + proprietor.values.NIN.slice(-4)
                    : '',
                ],
                ['Documents', documents.join(', ')],
              ].map(([label, value]) => (
                <View key={label} style={s.block}>
                  <Copy>{label}</Copy>
                  <Text style={s.label}>{value || '—'}</Text>
                </View>
              ))}
            </>
          )}
        </Card>
        {step === 3 && (
          <Card title="Registration fee">
            <Copy>Illustrative preview fees</Copy>
            <View style={s.row}>
              <Copy>FastCAC registration charge</Copy>
              <Text>₦35,000</Text>
            </View>
            <View style={s.row}>
              <Copy>Jujo service charge</Copy>
              <Text>₦5,000</Text>
            </View>
            <View style={[s.row, s.line]}>
              <Text style={s.heading}>Total</Text>
              <Text style={s.heading}>₦40,000</Text>
            </View>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
              onPress={() => setConsent(!consent)}
            >
              <Text style={s.label}>
                {consent ? '☑' : '☐'} I have reviewed these details and fees.
              </Text>
            </Pressable>
            <Button
              label="Confirm payment"
              disabled={!consent}
              onPress={() => setComplete(true)}
            />
            {complete && (
              <Copy>
                Thanks. We’ll confirm your payment and registration shortly.
              </Copy>
            )}
          </Card>
        )}
      </KeyboardFormScroll>
    </Frame>
  );
}
function Frame({
  title,
  close,
  footer,
  children,
}: {
  title: string;
  close: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={s.number}
          onPress={close}
        >
          <Icon name="back" size={18} />
        </Pressable>
        <Text style={s.heading}>{title}</Text>
      </View>
      <View style={s.fill}>{children}</View>
      {footer}
    </SafeAreaView>
  );
}
const brandTemplates = [
  [
    'Precision Barber',
    'Hair grooming',
    'A precise, confident direction for a barber service.',
  ],
  [
    'Adire Atelier',
    'Fashion and beauty',
    'A warm editorial direction for hand-dyed fabrics.',
  ],
  ['Fresh Oven', 'Food and drinks', 'An inviting direction for fresh baking.'],
  [
    'Bright Home',
    'Home appliances',
    'A clean direction for everyday essentials.',
  ],
];
const contentTemplates = [
  [
    'Product Spotlight Single Image',
    'Product spotlight',
    'Present one product with a clear benefit and a simple next step.',
  ],
  [
    'Product Spotlight Carousel',
    'Product spotlight',
    'Show the features or benefits of a product across several frames.',
  ],
  ['Service Showcase', 'Services', 'Show what customers get and how to book.'],
];
export function GrowWorkspace({
  name,
  initialPage = 'Brand workboard',
  initialTab = 'My brand',
  focusBrandVoice = false,
  onBusiness,
  onTab,
  onStudio,
  brand,
  setBrand,
  businessId,
}: {
  businessId?: string | null;
  name: string;
  initialPage?: 'Brand workboard' | 'Connected socials';
  initialTab?: 'My brand' | 'Content templates';
  focusBrandVoice?: boolean;
  onBusiness: () => void;
  onTab: (tab: WorkspaceTab) => void;
  onStudio: (brief?: string) => void;
  brand: Record<string, string>;
  setBrand: (value: Record<string, string>) => void;
}) {
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const positionedVoice = useRef(false);
  const [page, setPage] = useState<string>(initialPage);
  const [tab, setTab] = useState<string>(initialTab);
  const [template, setTemplate] = useState<string[] | null>(null);
  const [linked, setLinked] = useState<{
    meta: MetaConnection[];
    x: XConnection[];
    tiktok: boolean;
  }>({ meta: [], x: [], tiktok: false });
  const brandVersion = useRef(0);
  const [savingBrand, setSavingBrand] = useState(false);
  useEffect(() => {
    if (!businessId) return;
    loadBrand(businessId)
      .then(r => {
        brandVersion.current = r.version;
        setBrand(r.values);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);
  const loadLinks = useCallback(() => {
    if (!businessId) return;
    void Promise.allSettled([
      connectionsApi.meta(businessId),
      connectionsApi.x(businessId),
      connectionsApi.catalog(businessId),
    ]).then(([meta, x, cat]) =>
      setLinked({
        meta: meta.status === 'fulfilled' ? meta.value.connections : [],
        x: x.status === 'fulfilled' ? x.value.connections : [],
        tiktok:
          cat.status === 'fulfilled' &&
          cat.value.platforms.some(p => p.id === 'tiktok' && p.connected),
      }),
    );
  }, [businessId]);
  useEffect(() => {
    if (page === 'Connected socials') loadLinks();
  }, [page, loadLinks]);
  async function connect(provider: 'meta' | 'x' | 'tiktok') {
    if (!businessId) return;
    try {
      const { authorization_url } = await connectionsApi.authorize(
        businessId,
        provider,
      );
      if (!authorization_url.startsWith('https://'))
        throw new Error('Invalid sign-in address.');
      await InAppBrowser.open(authorization_url);
      loadLinks();
    } catch (e) {
      toast.error(
        'Could not start the connection',
        e instanceof Error ? e.message : undefined,
      );
    }
  }
  async function disconnect(provider: 'meta' | 'x' | 'tiktok', id = '') {
    if (!businessId) return;
    try {
      if (provider === 'meta')
        await connectionsApi.disconnectMeta(businessId, id);
      else if (provider === 'x')
        await connectionsApi.disconnectX(businessId, id);
      else await connectionsApi.disconnectTiktok(businessId);
      toast.success('Account disconnected');
      loadLinks();
    } catch (e) {
      toast.error(
        'Could not disconnect',
        e instanceof Error ? e.message : undefined,
      );
    }
  }
  const [brandSection, setBrandSection] = useState<
    'Identity' | 'Visual' | 'Communication' | 'Campaign'
  >(focusBrandVoice ? 'Communication' : 'Identity');
  useEffect(() => {
    if (focusBrandVoice) setBrandSection('Communication');
  }, [focusBrandVoice]);
  const set = (key: string, value: string) =>
    setBrand({ ...brand, [key]: value });
  const field = (label: string, multiline = false) => (
    <Field
      key={label}
      label={label}
      multiline={multiline}
      value={brand[label] ?? ''}
      change={v => set(label, v)}
    />
  );
  const palette = (brand.palette ?? '').split(',').filter(Boolean);
  const content = tab === 'Content templates';
  const tile = (label: string) => (
    <View style={[s.banner, content && s.notice]}>
      <Text style={content ? s.green : s.white}>BRAND DIRECTION</Text>
      <Text style={[s.heading, !content && { color: c.white }]}>{label}</Text>
      <Text style={content ? s.label : s.white}>
        Explore the creative direction
      </Text>
    </View>
  );
  return (
    <SafeAreaView style={s.safe}>
      <WorkspaceHeader name={name} onOpenBusiness={onBusiness} />
      <ScrollView
        ref={scroll}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        <Chips
          options={['Brand workboard', 'Connected socials']}
          value={page}
          select={setPage}
        />
        {page === 'Brand workboard' ? (
          <>
            <Head
              title={page}
              eyebrow="BUSINESS IDENTITY"
              intro="Give JUJO the visual direction, voice and rules that make every creative feel like your business."
            />
            <Button
              label="Create in studio"
              outline
              onPress={() => onStudio()}
            />
            <Chips
              options={[
                'My brand',
                'Jujo brand templates',
                'Content templates',
              ]}
              value={tab}
              select={setTab}
            />
            {tab === 'My brand' ? (
              <>
                <Card title="Brand preview">
                  {brand['Brand name'] ? (
                    <View
                      style={[
                        s.banner,
                        { backgroundColor: palette[0] || c.forest },
                      ]}
                    >
                      <Text
                        style={[
                          s.title,
                          {
                            color:
                              palette[0] === '#FFFFFF' ? c.forest : c.white,
                          },
                        ]}
                      >
                        {brand['Brand name']}
                      </Text>
                      <Text
                        style={{
                          color: palette[0] === '#FFFFFF' ? c.forest : c.white,
                        }}
                      >
                        {brand.Tagline}
                      </Text>
                    </View>
                  ) : (
                    <View style={s.empty}>
                      <Image
                        source={require('../../assets/empty-state.png')}
                        style={s.illustration}
                        resizeMode="contain"
                      />
                      <Text style={s.heading}>No preview available</Text>
                      <Copy>Fill brand details to preview</Copy>
                    </View>
                  )}
                </Card>
                <View style={s.notice}>
                  <Text style={s.green}>Your brand stays yours</Text>
                  <Copy>
                    Templates are starting points. You can adjust them here.
                  </Copy>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <Chips
                    options={['Identity', 'Visual', 'Communication', 'Campaign']}
                    value={brandSection}
                    select={next =>
                      setBrandSection(
                        next as
                          | 'Identity'
                          | 'Visual'
                          | 'Communication'
                          | 'Campaign',
                      )
                    }
                  />
                </ScrollView>
                {brandSection === 'Identity' && (
                  <Card title="Identity">
                    <Copy>Who are you?</Copy>
                    {field('Brand name')}
                    {field('Tagline')}
                    {field('Who you serve?', true)}
                  </Card>
                )}
                {brandSection === 'Visual' && (
                  <Card title="Visual direction">
                    <Copy>Tap to pick up to 8 brand colours</Copy>
                    <ColorPalettePicker
                      selected={palette}
                      onSelect={hex => {
                        const upper = hex.toUpperCase();
                        if (palette.some(c => c.toUpperCase() === upper)) {
                          set(
                            'palette',
                            palette
                              .filter(x => x.toUpperCase() !== upper)
                              .join(','),
                          );
                          return;
                        }
                        if (palette.length >= 8) {
                          notify('Maximum eight brand colours');
                          return;
                        }
                        set('palette', [...palette, upper].join(','));
                      }}
                    />
                    {palette.length > 0 && (
                      <View style={s.chips}>
                        {palette.map(hex => (
                          <Pressable
                            key={hex}
                            style={s.chip}
                            onPress={() =>
                              set(
                                'palette',
                                palette.filter(x => x !== hex).join(','),
                              )
                            }
                          >
                            <Text style={s.label}>
                              <Text style={{ color: hex }}>●</Text>{' '}
                              {colorNameFor(hex)} ×
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                    {['Heading', 'Labels', 'Body texts'].map(label => (
                      <Select
                        key={label}
                        label={label}
                        value={brand[label]}
                        options={['Monroe', 'Instrument Sans', 'Inter', 'System']}
                        change={v => set(label, v)}
                      />
                    ))}
                    {field('Describe your visual style', true)}
                  </Card>
                )}
                {brandSection === 'Communication' && (
                  <Card title="Communication">
                    <Copy>How do you want to sound?</Copy>
                    <Select
                      label="Voice"
                      options={['Confident', 'Warm', 'Direct', 'Playful']}
                      value={brand.Voice}
                      change={v => set('Voice', v)}
                    />
                    <Select
                      label="Language"
                      options={['English', 'Yoruba', 'Igbo', 'Hausa', 'French']}
                      value={brand.Language}
                      change={v => set('Language', v)}
                    />
                    {field('Tone', true)}
                    {field('Writing style', true)}
                  </Card>
                )}
                {brandSection === 'Campaign' && (
                  <Card title="Campaign guidance">
                    <Copy>Growth direction</Copy>
                    {field('Campaign focus', true)}
                  </Card>
                )}
                <Button
                  label={savingBrand ? 'Saving brand…' : 'Save brand'}
                  disabled={savingBrand}
                  onPress={() => {
                    if (!businessId || savingBrand) return;
                    setSavingBrand(true);
                    void (async () => {
                      try {
                        let version = brandVersion.current;
                        if (version === 0) {
                          const latest = await loadBrand(businessId);
                          version = latest.version;
                          brandVersion.current = version;
                        }
                        const saved = await saveBrand(
                          businessId,
                          version,
                          brand,
                        );
                        const parsed = brandValuesFromProfile(saved);
                        brandVersion.current = parsed.version;
                        setBrand(parsed.values);
                        toast.success(
                          'Brand saved',
                          'Your brand settings have been synced.',
                        );
                      } catch (e) {
                        toast.error(
                          'Could not save your brand',
                          e instanceof Error ? e.message : undefined,
                        );
                      } finally {
                        setSavingBrand(false);
                      }
                    })();
                  }}
                />
              </>
            ) : (
              <>
                <Text style={s.heading}>
                  {content ? 'Content layouts' : 'Explore brand styles'}
                </Text>
                <Copy>
                  {content
                    ? 'Choose a content composition style to use in Studio.'
                    : 'Pick a direction to start from. Adjust it in My brand.'}
                </Copy>
                {(content ? contentTemplates : brandTemplates).map(item => (
                  <Pressable key={item[0]} onPress={() => setTemplate(item)}>
                    <Card>
                      {tile(item[0])}
                      <Text style={s.green}>{item[1]}</Text>
                      <Copy>{item[2]}</Copy>
                    </Card>
                  </Pressable>
                ))}
              </>
            )}
          </>
        ) : (
          <>
            <Head
              title={page}
              eyebrow="CHANNEL AND PUBLISHING"
              intro="Manage the accounts JUJO can work with. Connect only pages and profiles you own or manage."
            />
            <Button label="Refresh connections" outline onPress={loadLinks} />
            <Card title="Facebook & Instagram ads">
              <Text style={s.green}>META MARKETING API</Text>
              <Copy>
                Authorize advertising access and select the Meta ad account for
                paid campaigns.
              </Copy>
              <View style={s.notice}>
                <Text style={s.green}>
                  Separate permission, same Facebook login.
                </Text>
                <Copy>
                  Advertising access is separate from publishing access.
                </Copy>
              </View>
              <Text style={s.heading}>Select an advertising account</Text>
              <Button
                label="No accessible Meta ad accounts"
                outline
                disabled
                onPress={preview}
              />
              <Button
                label="Connect selected account"
                disabled
                onPress={preview}
              />
              <Text style={s.heading}>Connected ad accounts</Text>
              <Copy>No connected accounts found</Copy>
            </Card>
            <Card title="Facebook & Instagram">
              <Copy>
                Manage publishing permissions for Facebook and Instagram.
              </Copy>
              {linked.meta.length ? (
                linked.meta.map(m => (
                  <View key={m.id} style={s.line}>
                    <Text style={s.label}>{m.page_name}</Text>
                    <Copy>
                      {m.instagram_connected
                        ? `Instagram @${m.instagram_username ?? ''}`
                        : 'Facebook only'}
                    </Copy>
                    <Button
                      outline
                      label="Disconnect"
                      onPress={() => void disconnect('meta', m.id)}
                    />
                  </View>
                ))
              ) : (
                <View style={s.line}>
                  <Copy>No connected accounts found</Copy>
                </View>
              )}
              <Button
                label="Connect account"
                onPress={() => void connect('meta')}
              />
            </Card>
            <Card title="TikTok">
              <Copy>Manage publishing permissions for TikTok.</Copy>
              <View style={s.line}>
                <Copy>
                  {linked.tiktok
                    ? 'TikTok account connected'
                    : 'No connected accounts found'}
                </Copy>
              </View>
              {linked.tiktok ? (
                <Button
                  outline
                  label="Disconnect"
                  onPress={() => void disconnect('tiktok')}
                />
              ) : (
                <Button
                  label="Connect account"
                  onPress={() => void connect('tiktok')}
                />
              )}
            </Card>
            <Card title="X">
              <Copy>Manage publishing permissions for X.</Copy>
              {linked.x.length ? (
                linked.x.map(x => (
                  <View key={x.id} style={s.line}>
                    <Text style={s.label}>{x.display_name || x.username}</Text>
                    <Button
                      outline
                      label="Disconnect"
                      onPress={() => void disconnect('x', x.id)}
                    />
                  </View>
                ))
              ) : (
                <View style={s.line}>
                  <Copy>No connected accounts found</Copy>
                </View>
              )}
              <Button
                label="Connect account"
                onPress={() => void connect('x')}
              />
            </Card>
            <Card title="Before you publish">
              <Copy>
                Social platforms set their own requirements for permissions,
                supported media and publishing access.
              </Copy>
              <Button
                label="Read publishing guidelines"
                outline
                onPress={() =>
                  notify(
                    'Publishing guidelines',
                    'Connect an account you manage and review its supported media and permissions before publishing.',
                  )
                }
              />
            </Card>
          </>
        )}
      </ScrollView>
      <BottomNavigation selected="Grow" onSelect={onTab} />
      <Sheet
        visible={!!template}
        title={template?.[0] ?? ''}
        onClose={() => setTemplate(null)}
      >
        {template && (
          <View style={s.block}>
            <Text style={s.green}>
              {content ? 'JUJO CONTENT TEMPLATE' : 'JUJO BRAND TEMPLATE'}
            </Text>
            <Copy>{template[1]}</Copy>
            {tile(template[0])}
            <Copy>{template[2]}</Copy>
            {!content && (
              <View style={s.notice}>
                <Text style={s.heading}>Template color</Text>
                <Copy>
                  Primary #1F2A24 · Background #F5F1E8 · Accent #C99A3B
                </Copy>
              </View>
            )}
            <Button
              label={content ? 'Use in Juju AI' : 'Apply to my business'}
              onPress={() => {
                if (content) onStudio(template[2]);
                else {
                  setBrand({
                    ...brand,
                    palette: '#1F2A24,#F5F1E8,#C99A3B',
                    'Describe your visual style': template[2],
                  });
                  setTab('My brand');
                }
                setTemplate(null);
              }}
            />
          </View>
        )}
      </Sheet>
    </SafeAreaView>
  );
}

const roles: Record<string, string> = {
  Administrator: 'Everything except billing, CAC and legal',
  Analyst: 'Reads analytics without changing content',
  Editor: 'Creates posts, media, products and Studio work',
  Publisher: 'Writes, schedules and publishes posts',
  Viewer: 'Can look around without making changes',
};
const preferences = [
  'New customer messages',
  'Posts waiting for approval',
  'Campaign updates',
  'Billing and credits',
  'Weekly growth tips',
];
export type WorkspaceProfile = {
  values: Record<string, string>;
  photo?: string;
};
export function SettingsWorkspace({
  page,
  initialTab = 'Profile',
  name,
  businessName,
  close,
  open,
  addBusiness,
  switchBusiness,
  profile,
  saveProfile,
  prefs,
  setPrefs,
  businessId,
}: {
  businessId?: string | null;
  page: WorkspacePage;
  initialTab?: string;
  name: string;
  businessName: string;
  close: () => void;
  open: (page: WorkspacePage) => void;
  addBusiness: () => void;
  switchBusiness: () => void;
  profile: WorkspaceProfile;
  saveProfile: (profile: WorkspaceProfile) => void;
  prefs: Record<string, boolean>;
  setPrefs: (value: Record<string, boolean>) => void;
}) {
  const [tab, setTab] = useState(initialTab);
  const [me, setMe] = useState<{
    phone: string;
    email: string;
    status: string;
  }>({ phone: '', email: '', status: '' });
  const [team, setTeam] = useState<{
    members: TeamMember[];
    invitations: TeamInvitation[];
  }>({ members: [], invitations: [] });
  useEffect(() => {
    authApi
      .me()
      .then(u =>
        setMe({
          phone: u.phone_number ?? '',
          email: u.email ?? '',
          status: String(u.status ?? 'Active'),
        }),
      )
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!businessId || page !== 'Team management') return;
    teamApi
      .get(businessId)
      .then(r => setTeam({ members: r.members, invitations: r.invitations }))
      .catch(e =>
        toast.error(
          'Could not load your team',
          e instanceof Error ? e.message : undefined,
        ),
      );
  }, [businessId, page]);
  const [invite, setInvite] = useState<'form' | 'roles' | null>(null);
  const [custom, setCustom] = useState('');
  const [role, setRole] = useState('');
  const [members, setMembers] = useState<
    { name: string; email: string; role: string }[]
  >([]);
  const [photo, setPhoto] = useState(profile.photo);
  const account = useFields({
    'Business name': businessName || name,
    ...profile.values,
  });
  const person = useFields();
  function toggle(key: string, fallback: boolean) {
    setPrefs({ ...prefs, [key]: !(prefs[key] ?? fallback) });
  }
  if (page === 'Business registration (CAC)')
    return <Registration close={close} />;
  return (
    <Frame
      title={page}
      close={close}
      footer={
        page === 'Business settings' ? (
          <View style={s.footer}>
            <Button
              label="Save changes"
              onPress={() => {
                saveProfile({ values: account.values, photo });
                if (businessId) {
                  saveBusinessProfile(businessId, account.values)
                    .then(() => toast.success('Business profile saved'))
                    .catch(e =>
                      toast.error(
                        'Could not save the profile',
                        e instanceof Error ? e.message : undefined,
                      ),
                    );
                }
              }}
            />
          </View>
        ) : undefined
      }
    >
      <KeyboardFormScroll
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {page === 'Business settings' ? (
          <>
            <Head
              title="A workspace that knows you"
              eyebrow="ACCOUNT, SECURITY AND SIGN-IN"
              intro="Keep your business details accurate so Jujo’s help stays relevant."
            />
            <Card title="Active account">
              <Copy>Switch profiles to keep each workspace separate.</Copy>
              <Button
                outline
                label="Switch or add account"
                onPress={switchBusiness}
              />
            </Card>
            <Card title="Business profile">
              <Copy>Who are you?</Copy>
              <View style={s.chips}>
                {photo ? (
                  <Image source={{ uri: photo }} style={s.avatar} />
                ) : (
                  <View style={[s.avatar, s.selected]}>
                    <Text style={s.white}>
                      {(businessName || name).slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                )}
                <Button
                  outline
                  label="Replace business photo"
                  onPress={() => {
                    void pickSetupImage()
                      .then(file => {
                        if (file) setPhoto(file.uri);
                      })
                      .catch(() => notify('Could not open photo'));
                  }}
                />
              </View>
              {account.field('Business name')}
              <Select
                label="Business category"
                options={categories}
                value={account.values['Business category']}
                change={v => account.set('Business category', v)}
              />
              {account.field('Business email')}
              {account.field('Phone')}
              {account.field('Business address')}
              {account.field('About your business', true)}
            </Card>
            <Card title="Verification">
              <Copy>Phone number and business verification</Copy>
              <Button
                outline
                label="Business registration (CAC)"
                onPress={() => open('Business registration (CAC)')}
              />
            </Card>
            <Card title="Team members">
              <Text style={s.label}>{name || 'Workspace owner'} · Owner</Text>
              <Button
                outline
                label="Add team members"
                onPress={() => open('Team management')}
              />
            </Card>
          </>
        ) : page === 'Team management' ? (
          <>
            <Head
              title={page}
              intro={`Invite people to help run ${
                businessName || 'your business'
              }, and choose what each person can do.`}
            />
            <Button
              label="+ Add team member"
              onPress={() => {
                person.setValues({});
                setRole('');
                setInvite('form');
              }}
            />
            <Card>
              <Copy>Seats used</Copy>
              <Text style={s.title}>{members.length + 1} of 15</Text>
              <View style={s.track}>
                <View
                  style={[
                    s.progress,
                    {
                      width: `${Math.min((members.length + 1) / 15, 1) * 100}%`,
                    },
                  ]}
                />
              </View>
            </Card>
            <Text style={s.heading}>People</Text>
            {team.members.length ? (
              team.members.map(m => (
                <Card key={m.user_id}>
                  <Text style={s.heading}>{m.name}</Text>
                  <Copy>
                    {m.is_owner
                      ? 'Owner'
                      : m.roles
                          .map(r => (typeof r === 'string' ? r : r.name))
                          .join(', ') || 'Member'}{' '}
                    · {m.status}
                  </Copy>
                </Card>
              ))
            ) : (
              <Card>
                <Text style={s.heading}>{name || 'Workspace owner'}</Text>
                <Copy>Owner</Copy>
              </Card>
            )}
            {team.invitations.map(i => (
              <Card key={i.id}>
                <Text style={s.heading}>{i.full_name}</Text>
                <Copy>
                  {i.email} · Invite {i.status}
                </Copy>
              </Card>
            ))}
            {members.map(member => (
              <Card key={member.email}>
                <Text style={s.heading}>{member.name}</Text>
                <Copy>
                  {member.email} · {member.role} · Draft invite
                </Copy>
                <Button
                  outline
                  label="Remove draft"
                  onPress={() =>
                    setMembers(old =>
                      old.filter(row => row.email !== member.email),
                    )
                  }
                />
              </Card>
            ))}
          </>
        ) : (
          <>
            <Head
              title="Account center"
              intro="Your details, your businesses and how Jujo keeps your account safe."
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Chips
                options={['Profile', 'Business', 'Security', 'Preference']}
                value={tab}
                select={setTab}
              />
            </ScrollView>
            {tab === 'Profile' && (
              <>
                <Card title={name || 'Workspace owner'}>
                  <Copy>Account profile</Copy>
                </Card>
                <Card title="Your details">
                  <Copy>
                    We use your phone number for sign-in and important alerts.
                  </Copy>
                  <Field label="Full name" value={name} locked />
                  <Field label="Phone" value={me.phone} locked />
                  <Field label="Email" value={me.email} locked />
                  <Copy>Account status · {me.status || 'Active'}</Copy>
                </Card>
                <View style={s.danger}>
                  <Text style={s.heading}>Close your account</Text>
                  <Copy>
                    Account closure may affect your businesses, content and
                    subscription.
                  </Copy>
                  <Pressable
                    accessibilityRole="button"
                    onPress={preview}
                    style={s.dangerBtn}
                  >
                    <Text style={s.white}>Request account closure</Text>
                  </Pressable>
                </View>
              </>
            )}
            {tab === 'Business' && (
              <>
                <Card>
                  <Copy>Business pages on your plan</Copy>
                  <Button label="+ Add business" onPress={addBusiness} />
                </Card>
                <Card title="Your businesses">
                  <Text style={s.label}>
                    {profile.values['Business name'] || businessName || name}
                  </Text>
                  <Copy>Owner</Copy>
                  <Button
                    outline
                    label="Business settings"
                    onPress={() => open('Business settings')}
                  />
                </Card>
              </>
            )}
            {tab === 'Security' && (
              <>
                <Card title="Reset password">
                  <Copy>Request a reset link to change your password.</Copy>
                  <Button
                    label="Send reset link"
                    onPress={() => {
                      const who = me.email || me.phone;
                      if (!who) return;
                      authApi
                        .forgotPassword(who)
                        .then(() =>
                          toast.success(
                            'Reset code sent',
                            'Check your email or phone.',
                          ),
                        )
                        .catch(e =>
                          toast.error(
                            'Could not send the reset code',
                            e instanceof Error ? e.message : undefined,
                          ),
                        );
                    }}
                  />
                </Card>
                <Card title="Sessions">
                  <Text style={s.label}>Current app session · Active</Text>
                  <Copy>
                    Signed in on this device. Use Sign out in the menu to end
                    this session.
                  </Copy>
                </Card>
              </>
            )}
            {tab === 'Preference' && (
              <>
                <Card title="Notification preference">
                  <Copy>Choose the updates that matter to you.</Copy>
                  {preferences.map((label, index) => (
                    <View key={label} style={[s.row, s.line]}>
                      <Text style={s.label}>{label}</Text>
                      <Switch
                        accessibilityLabel={label}
                        value={prefs[label] ?? index < 3}
                        onValueChange={() => toggle(label, index < 3)}
                        trackColor={{ true: c.workspaceGreen }}
                      />
                    </View>
                  ))}
                </Card>
                <Card title="How do we reach you?">
                  <Copy>Select your preferred methods of communication.</Copy>
                  <View style={s.chips}>
                    {['WhatsApp', 'SMS', 'Email', 'In the application'].map(
                      label => (
                        <Button
                          key={label}
                          outline={!(prefs[label] ?? label !== 'SMS')}
                          label={label}
                          onPress={() => toggle(label, label !== 'SMS')}
                        />
                      ),
                    )}
                  </View>
                </Card>
              </>
            )}
          </>
        )}
      </KeyboardFormScroll>
      <Sheet
        visible={invite !== null}
        title={invite === 'roles' ? 'Select role' : 'Invite team member'}
        onClose={() => setInvite(invite === 'roles' ? 'form' : null)}
      >
        {invite === 'roles' ? (
          <View style={s.block}>
            {Object.entries(roles).map(([label, description]) => (
              <Pressable
                key={label}
                style={s.line}
                onPress={() => {
                  setRole(label);
                  setInvite('form');
                }}
              >
                <Text style={s.heading}>
                  {label} {role === label ? '✓' : ''}
                </Text>
                <Copy>{description}</Copy>
              </Pressable>
            ))}
            <Field label="Custom role" value={custom} change={setCustom} />
            <Button
              outline
              label="Use custom role"
              disabled={!custom.trim()}
              onPress={() => {
                setRole(custom.trim());
                setInvite('form');
              }}
            />
          </View>
        ) : (
          <View style={s.block}>
            <Copy>Invite someone to help run this workspace.</Copy>
            {['First name', 'Last name', 'Email', 'Phone'].map(label =>
              person.field(label),
            )}
            <Button
              outline
              label={role || 'Select role'}
              onPress={() => setInvite('roles')}
            />
            <Button
              label="Send invite"
              disabled={
                !role ||
                !person.values['First name']?.trim() ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.values.Email ?? '')
              }
              onPress={() => {
                const email = person.values.Email.trim().toLowerCase();
                if (members.some(member => member.email === email)) {
                  notify('An invite draft already exists');
                  return;
                }
                const fullName = [
                  person.values['First name'],
                  person.values['Last name'],
                ]
                  .filter(Boolean)
                  .join(' ');
                if (!businessId) return;
                inviteMember(businessId, {
                  full_name: fullName,
                  email,
                  role,
                })
                  .then(() => {
                    toast.success('Invite sent', `We emailed ${email}.`);
                    setInvite(null);
                    return teamApi.get(businessId);
                  })
                  .then(r =>
                    setTeam({ members: r.members, invitations: r.invitations }),
                  )
                  .catch(e =>
                    toast.error(
                      'Could not send the invite',
                      e instanceof Error ? e.message : undefined,
                    ),
                  );
              }}
            />
          </View>
        )}
      </Sheet>
    </Frame>
  );
}
const s = StyleSheet.create({
  stepper: {
    backgroundColor: c.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 12,
    gap: 8,
  },
  stepperHead: { flexDirection: 'row', justifyContent: 'space-between' },
  stepperLabel: { fontSize: 11, color: '#147632', fontWeight: '600' },
  stepperName: { fontSize: 11, color: c.forest, fontWeight: '600' },
  stepperBars: { flexDirection: 'row', gap: 4 },
  stepperBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E1E8E2',
  },
  stepperBarOn: { backgroundColor: '#3A7A43' },
  privateBanner: {
    backgroundColor: '#E5F0E7',
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  privateTitle: { fontSize: 12, fontWeight: '700', color: c.forest },
  safe: { flex: 1, backgroundColor: c.workspaceCanvas },
  fill: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 24 },
  header: {
    minHeight: 56,
    paddingHorizontal: 16,
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.white,
    borderBottomWidth: 1,
    borderColor: c.border,
  },
  title: { fontSize: 27, fontWeight: '800', color: c.forest },
  heading: { fontSize: 18, fontWeight: '700', color: c.forest },
  copy: { fontSize: 13, lineHeight: 19, color: c.workspaceMuted },
  label: { fontSize: 14, color: c.ink },
  green: { color: c.workspaceGreen, fontWeight: '600', fontSize: 13 },
  white: { color: c.white, fontWeight: '600', fontSize: 13 },
  card: {
    padding: 15,
    gap: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.white,
  },
  block: { gap: 7 },
  notice: {
    backgroundColor: c.workspaceMint,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  danger: {
    backgroundColor: '#FCECEE',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  dangerBtn: {
    backgroundColor: '#C62828',
    borderRadius: 10,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  field: { gap: 6, flexGrow: 1, flexBasis: 0, minWidth: 0 },
  input: {
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 11,
    minHeight: 47,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: c.ink,
    fontSize: 14,
  },
  area: { minHeight: 92, textAlignVertical: 'top' },
  pair: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  line: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: c.border,
    gap: 4,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: c.workspaceGreen,
    borderWidth: 1,
    borderColor: c.workspaceGreen,
  },
  outline: { backgroundColor: c.white },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 22,
    backgroundColor: c.white,
  },
  selected: { backgroundColor: c.forest, borderColor: c.forest },
  footer: {
    padding: 12,
    gap: 7,
    backgroundColor: c.white,
    borderTopWidth: 1,
    borderColor: c.border,
  },
  steps: { flexDirection: 'row', justifyContent: 'space-between' },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  number: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upload: {
    minHeight: 110,
    backgroundColor: c.workspaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 15,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.border,
  },
  banner: {
    backgroundColor: c.forest,
    padding: 16,
    gap: 7,
    borderRadius: 12,
    minHeight: 106,
    justifyContent: 'center',
  },
  empty: { alignItems: 'center', gap: 5, paddingVertical: 22 },
  illustration: { width: 104, height: 104 },
  avatar: {
    width: 53,
    height: 53,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { height: 6, borderRadius: 3, backgroundColor: c.border },
  progress: { height: 6, borderRadius: 3, backgroundColor: c.workspaceGreen },
});
