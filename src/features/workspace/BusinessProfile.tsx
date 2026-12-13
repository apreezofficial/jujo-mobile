import { useState, type ReactNode } from 'react';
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
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import { BottomNavigation, type WorkspaceTab } from '../home/WorkspaceChrome';
import { Sheet } from '../onboarding/ui';
import { pickSetupImage } from '../onboarding/media';
import type { WorkspaceProfile } from './WorkspacePages';

/* Mobile "Business" pages from the Figma frames: Business profile, verification choice sheet, Verify business */

function TopBar({ onBack }: { onBack: () => void }) {
  return (
    <View style={s.top}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={onBack}
        hitSlop={10}
      >
        <Icon name="arrowLeft" size={24} color={colors.forest} />
      </Pressable>
      <Icon name="bell" size={22} color={colors.forest} />
    </View>
  );
}

function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      {title ? <Text style={s.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function BusinessProfilePage({
  businessName,
  name,
  profile,
  onBack,
  onTab,
  onEdit,
  onSwitchPage,
  onVerify,
  onNotRegistered,
}: {
  businessName: string;
  name: string;
  profile: WorkspaceProfile;
  onBack: () => void;
  onTab: (tab: WorkspaceTab) => void;
  onEdit: () => void;
  onSwitchPage: (
    page: 'brand' | 'catalogue' | 'template' | 'customers',
  ) => void;
  onVerify: () => void;
  onNotRegistered: () => void;
}) {
  const v = profile.values;
  const title = businessName || v['Business name'] || name || 'Your business';
  const [photo, setPhoto] = useState(profile.photo);
  const [choose, setChoose] = useState(false);
  const [menu, setMenu] = useState(false);
  const [branches, setBranches] = useState<string[]>([]);
  const [adding, setAdding] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const missing = 'Not added yet';
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <TopBar onBack={onBack} />
      <KeyboardFormScroll
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.h1}>Business</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setMenu(m => !m)}
          style={s.dropdown}
        >
          <Icon name="building" size={20} color={colors.forest} />
          <Text style={s.dropText}>Business profile</Text>
          <Icon name="down" size={18} color={colors.forest} />
        </Pressable>
        {menu && (
          <View style={s.menu}>
            {(
              [
                ['Brand', 'brand'],
                ['Catalogue', 'catalogue'],
                ['Template', 'template'],
                ['Customers', 'customers'],
              ] as const
            ).map(([label, key]) => (
              <Pressable
                key={key}
                onPress={() => onSwitchPage(key)}
                style={s.menuRow}
              >
                <Text style={s.menuText}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={s.hero}>
          <View style={s.heroTop}>
            <Text style={s.heroEyebrow}>BUSINESS PROFILE</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void pickSetupImage()
                  .then(file => file && setPhoto(file.uri))
                  .catch(() => notify('Could not open photo'));
              }}
            >
              <Text style={s.heroLink}>Replace business photo</Text>
            </Pressable>
          </View>
          <View style={s.heroRow}>
            {photo ? (
              <Image source={{ uri: photo }} style={s.heroTile} />
            ) : (
              <View style={s.heroTile}>
                <Text style={s.heroInitials}>
                  {title.slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={s.flex}>
              <Text style={s.heroName} numberOfLines={2}>
                {title}
              </Text>
              <Text style={s.heroSub}>
                {v['Business category'] || 'Add a business category'}
              </Text>
            </View>
          </View>
        </View>

        <Card>
          <View style={s.contactRow}>
            <View style={s.flex}>
              <Text style={s.eyebrow}>BUSINESS EMAIL</Text>
              <Text style={s.contactValue}>
                {v['Business email'] || missing}
              </Text>
            </View>
            <Text style={s.chip}>Not verified</Text>
          </View>
          <View style={s.divider} />
          <View style={s.contactRow}>
            <View style={s.flex}>
              <Text style={s.eyebrow}>PHONE</Text>
              <Text style={s.contactValue}>{v.Phone || missing}</Text>
            </View>
            <Text style={s.chip}>Not verified</Text>
          </View>
        </Card>

        <Card title="Business address">
          <View style={s.address}>
            <Text style={s.addressLabel}>Head office</Text>
            <Text style={s.addressText}>
              {v['Business address'] || missing}
            </Text>
          </View>
          {branches.map((line, i) => (
            <View key={`${line}-${i}`} style={s.address}>
              <Text style={s.addressLabel}>Branch {i + 1}</Text>
              <Text style={s.addressText}>{line}</Text>
            </View>
          ))}
          {addOpen && (
            <View style={s.addRow}>
              <TextInput
                value={adding}
                onChangeText={setAdding}
                placeholder="Branch address"
                placeholderTextColor={colors.muted}
                style={s.input}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (!adding.trim()) return;
                  setBranches(old => [...old, adding.trim()]);
                  setAdding('');
                  setAddOpen(false);
                }}
                style={s.addSave}
              >
                <Text style={s.addSaveText}>Add</Text>
              </Pressable>
            </View>
          )}
          <Button
            variant="outline"
            label="Add another address"
            icon="arrow"
            onPress={() => setAddOpen(o => !o)}
          />
        </Card>

        <Card title="About your business *">
          <Text style={s.about}>
            {v['About your business'] ||
              'Tell customers what your business does.'}
          </Text>
        </Card>

        <Card title="Business verification">
          <Button
            label="Complete verification"
            icon="arrow"
            onPress={() => setChoose(true)}
          />
        </Card>
        <Button
          variant="outline"
          label="Edit business details"
          onPress={onEdit}
        />
      </KeyboardFormScroll>
      <BottomNavigation selected="More" onSelect={onTab} />

      <Sheet
        visible={choose}
        onClose={() => setChoose(false)}
        title="Is your business registered?"
      >
        <Text style={s.sheetCopy}>
          To proceed with business verification, you’ll need to provide your
          business registration details. If your business isn’t registered yet,
          you can complete this step later.
        </Text>
        <Button
          label="Continue to verification"
          icon="arrow"
          onPress={() => {
            setChoose(false);
            onVerify();
          }}
        />
        <Button
          variant="outline"
          label="Not yet registered"
          onPress={() => {
            setChoose(false);
            onNotRegistered();
          }}
        />
      </Sheet>
    </SafeAreaView>
  );
}

export function VerifyBusinessPage({
  businessName,
  onBack,
  onTab,
  onNotRegistered,
}: {
  businessName: string;
  onBack: () => void;
  onTab: (tab: WorkspaceTab) => void;
  onNotRegistered: () => void;
}) {
  const [legalName, setLegalName] = useState(businessName);
  const [kind, setKind] = useState('');
  const [pick, setPick] = useState(false);
  const [number, setNumber] = useState('');
  const [file, setFile] = useState<string>();
  const [sure, setSure] = useState(false);
  const ready = legalName.trim() && kind && number.trim() && file && sure;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <TopBar onBack={onBack} />
      <KeyboardFormScroll
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.crumb}>BUSINESS / BUSINESS VERIFICATION</Text>
        <Text style={s.h1}>Verify business</Text>
        <Card>
          <Text style={s.cardTitleBig}>
            Already registered? Let’s check your details
          </Text>
          <Text style={s.copy}>
            Share your existing CAC registration for a Jujo business
            verification review.
          </Text>
          <Text style={s.label}>Registered business name</Text>
          <TextInput
            value={legalName}
            onChangeText={setLegalName}
            placeholder="Placeholder"
            placeholderTextColor={colors.muted}
            style={s.field}
          />
          <Text style={s.help}>
            Use the exact name shown on your CAC certificate.
          </Text>
          <Text style={s.label}>Registration type</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPick(true)}
            style={[s.field, s.fieldRow]}
          >
            <Text style={kind ? s.fieldText : s.placeholder}>
              {kind || '~Select registration type~'}
            </Text>
            <Icon name="down" size={18} color={colors.forest} />
          </Pressable>
          <Text style={s.help}>
            Choose BN for a business name or RC for a registered company.
          </Text>
          <Text style={s.label}>Bn / Rc number</Text>
          <TextInput
            value={number}
            onChangeText={setNumber}
            placeholder="Enter your number as shown on the certificate"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            style={s.field}
          />
          <View style={s.upload}>
            <Text style={s.eyebrow}>CAC CERTIFICATE</Text>
            <Text style={s.uploadTitle}>Add a screenshot or error log</Text>
            <Text style={s.help}>
              SVG, PNG, JPG or GIF (max 5 MB. 400 x 400 px)
            </Text>
            <Button
              variant="outline"
              label="Choose file"
              icon="upload"
              onPress={() => {
                void pickSetupImage()
                  .then(picked => picked && setFile(picked.name ?? picked.uri))
                  .catch(() => notify('Could not open file'));
              }}
            />
            <Text style={s.help}>{file ? file : 'No files chosen'}</Text>
          </View>
          <View style={s.privateBox}>
            <Text style={s.privateTitle}>Private document</Text>
            <Text style={s.help}>
              Only authorised reviewers can access submitted files. It is never
              shown in your catalog or on your public business page.
            </Text>
          </View>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: sure }}
            onPress={() => setSure(x => !x)}
            style={s.confirm}
          >
            <View style={[s.box, sure && s.boxOn]}>
              {sure && <Icon name="check" size={14} color={colors.white} />}
            </View>
            <Text style={s.confirmText}>
              I confirm these details belong to my business and I’m authorised
              to submit them for review.
            </Text>
          </Pressable>
          <Button
            label="Submit"
            icon="arrow"
            disabled={!ready}
            onPress={() =>
              notify(
                'Verification',
                'We’ll let you know once your details have been reviewed.',
              )
            }
          />
        </Card>
        <Card title="What happens next?">
          <View style={s.stateNow}>
            <Text style={s.stateTitle}>Now · Not submitted</Text>
            <Text style={s.stateCopy}>
              Your details remain a draft until you submit them.
            </Text>
          </View>
          <View style={s.stateAfter}>
            <Text style={s.stateTitle}>After submission · Pending review</Text>
            <Text style={s.stateCopy}>
              Jujo reviews your submitted details. If anything is missing, you
              may be asked for a clearer document or corrections.
            </Text>
          </View>
          <Text style={s.help}>
            Submission does not mean verified. We’ll show the review outcome in
            Business profile. No approval or completion date is promised.
          </Text>
        </Card>
        <Pressable
          accessibilityRole="button"
          onPress={onNotRegistered}
          style={s.noCac}
        >
          <Text style={s.privateTitle}>No CAC certificate yet?</Text>
          <Text style={s.help}>
            Go back and choose Not yet registered to explore the proposed
            registration-help workflow.
          </Text>
        </Pressable>
      </KeyboardFormScroll>
      <BottomNavigation selected="More" onSelect={onTab} />
      <Sheet
        visible={pick}
        onClose={() => setPick(false)}
        title="Registration type"
      >
        {['BN (Business name)', 'RC (Registered company)'].map(option => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => {
              setKind(option);
              setPick(false);
            }}
            style={s.menuRow}
          >
            <Text style={s.menuText}>{option}</Text>
          </Pressable>
        ))}
      </Sheet>
    </SafeAreaView>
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
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  h1: { fontSize: 30, fontWeight: '700', color: colors.forest, marginTop: 4 },
  crumb: { fontSize: 11, color: green, letterSpacing: 0.4, marginTop: 4 },
  dropdown: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropText: { flex: 1, fontSize: 15, color: colors.forest },
  menu: {
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E1E8E2',
  },
  menuRow: { paddingVertical: 14, paddingHorizontal: 14 },
  menuText: { fontSize: 16, color: colors.forest },
  hero: { backgroundColor: '#0C2216', borderRadius: 14, padding: 14, gap: 12 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between' },
  heroEyebrow: { fontSize: 10, color: '#B6C9BE', letterSpacing: 0.4 },
  heroLink: { fontSize: 11, color: colors.white, fontWeight: '600' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTile: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#1D3A2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInitials: { color: colors.white, fontSize: 16, fontWeight: '600' },
  heroName: { fontSize: 22, fontWeight: '700', color: colors.white },
  heroSub: { fontSize: 13, color: '#B6C9BE', marginTop: 2 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 14,
    gap: 12,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.forest },
  cardTitleBig: { fontSize: 18, fontWeight: '700', color: colors.forest },
  eyebrow: { fontSize: 10, color: colors.workspaceMuted, letterSpacing: 0.4 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  contactValue: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.forest,
    marginTop: 2,
  },
  chip: {
    fontSize: 11,
    color: colors.workspaceMuted,
    backgroundColor: '#EDF0EE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: '#E8EEE9' },
  address: { backgroundColor: '#F1F4F2', borderRadius: 8, padding: 12, gap: 2 },
  addressLabel: { fontSize: 12, fontWeight: '600', color: colors.forest },
  addressText: { fontSize: 13, color: colors.workspaceMuted },
  addRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    borderRadius: 8,
    paddingHorizontal: 12,
    color: colors.forest,
  },
  addSave: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSaveText: { color: colors.white, fontWeight: '600' },
  about: { fontSize: 14, lineHeight: 21, color: colors.forest },
  sheetCopy: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.workspaceMuted,
    marginBottom: 12,
  },
  copy: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.forest,
    marginTop: 4,
  },
  help: { fontSize: 11, lineHeight: 16, color: colors.workspaceMuted },
  field: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    color: colors.forest,
    justifyContent: 'center',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldText: { fontSize: 14, color: colors.forest },
  placeholder: { fontSize: 14, color: colors.muted },
  upload: { backgroundColor: '#EAF2EC', borderRadius: 10, padding: 12, gap: 8 },
  uploadTitle: { fontSize: 14, fontWeight: '700', color: colors.forest },
  privateBox: {
    backgroundColor: '#EAF2EC',
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  privateTitle: { fontSize: 13, fontWeight: '700', color: colors.forest },
  confirm: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  confirmText: { flex: 1, fontSize: 12, lineHeight: 17, color: colors.forest },
  box: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: green },
  stateNow: {
    backgroundColor: '#EAF2EC',
    borderRadius: 8,
    padding: 12,
    gap: 2,
  },
  stateAfter: {
    backgroundColor: '#F4E6C4',
    borderRadius: 8,
    padding: 12,
    gap: 2,
  },
  stateTitle: { fontSize: 12, fontWeight: '700', color: colors.forest },
  stateCopy: { fontSize: 12, lineHeight: 17, color: colors.forest },
  noCac: { backgroundColor: '#EAF2EC', borderRadius: 10, padding: 14, gap: 4 },
});
