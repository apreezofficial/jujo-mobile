import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import type { LocalMedia } from '../onboarding/model';
import { pickSetupImage } from '../onboarding/media';
import { colors } from '../../theme';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';

type Screen = 'posts' | 'form' | 'checking' | 'summary' | 'finishing' | 'ready';
type PlatformName = 'Instagram' | 'Facebook' | 'X' | 'TikTok';
type MediaValue = { local?: LocalMedia; source?: number; label: string };
const demoMedia: MediaValue[] = [
  {
    source: require('../../assets/posts/ankara-dress.jpg'),
    label: 'Ankara wrap dress',
  },
  {
    source: require('../../assets/posts/canvas-tote.jpg'),
    label: 'Everyday canvas tote',
  },
];
const posts = [
  {
    status: 'Published',
    platforms: ['Facebook', 'Instagram'] as PlatformName[],
    date: '23 October, 2026',
  },
  {
    status: 'Draft',
    platforms: ['Facebook'] as PlatformName[],
    date: '23 October, 2026',
  },
  {
    status: 'Scheduled',
    platforms: ['Facebook', 'Instagram'] as PlatformName[],
    date: '23 October, 2026',
  },
  {
    status: 'Draft',
    platforms: ['Facebook'] as PlatformName[],
    date: '23 October, 2026',
  },
];

export function CreateScreen({
  name,
  onOpenBusiness,
  onSelectTab,
}: {
  name: string;
  onOpenBusiness: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
}) {
  const [screen, setScreen] = useState<Screen>('posts');
  const [brief, setBrief] = useState('');
  const [platforms, setPlatforms] = useState<PlatformName[]>([
    'Instagram',
    'Facebook',
  ]);
  const [format, setFormat] = useState('Post');
  const [schedule, setSchedule] = useState<'now' | 'best' | 'custom'>('best');
  const [media, setMedia] = useState<MediaValue[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [preview, setPreview] = useState<PlatformName | null>(null);
  const [approved, setApproved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (screen !== 'checking' && screen !== 'finishing') return;
    timer.current = setTimeout(
      () => setScreen(screen === 'checking' ? 'summary' : 'ready'),
      screen === 'checking' ? 1250 : 1300,
    );
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [screen]);
  async function addMedia() {
    try {
      const file = await pickSetupImage();
      if (file)
        setMedia(previous =>
          [...previous, { local: file, label: file.name }].slice(0, 4),
        );
    } catch (error) {
      Alert.alert(
        'Could not add media',
        error instanceof Error ? error.message : 'Choose an image up to 5 MB.',
      );
    }
  }
  function togglePlatform(item: PlatformName) {
    setPlatforms(previous =>
      previous.includes(item)
        ? previous.filter(x => x !== item)
        : [...previous, item],
    );
  }
  function goBack() {
    if (screen === 'form') setScreen('posts');
    else if (screen === 'checking') setScreen('form');
    else if (screen === 'summary' || screen === 'ready') setScreen('form');
    else if (screen === 'finishing') setScreen('summary');
  }
  function generate() {
    if (!platforms.length) {
      Alert.alert(
        'Choose a platform',
        'Select at least one platform for this post.',
      );
      return;
    }
    setScreen('checking');
  }
  const topCopy =
    brief.trim() ||
    'New drop! Our ankara totes are here in four bold prints. Big enough for your laptop, bright enough for Monday. ₦15,000 each, and 10% off this weekend only. Send us a message to order. #AnkaraBags #LagosStyle';
  if (screen === 'posts')
    return (
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
        <StatusBar barStyle="dark-content" />
        <WorkspaceHeader name={name} onOpenBusiness={onOpenBusiness} />
        <ScrollView contentContainerStyle={s.postsContent}>
          <Text style={s.eyebrow}>CONTENT MANAGEMENT</Text>
          <Text style={s.title}>Jujo Create</Text>
          <Text style={s.lead}>
            Tell JUJO what to make and where it should go.
          </Text>
          <Pressable onPress={() => setScreen('form')} style={s.createNew}>
            <Icon name="plus" color={colors.primary} size={22} />
            <Text style={s.createNewText}>Create new</Text>
          </Pressable>
          <View style={s.filters}>
            <FilterChip
              label="Status"
              value={statusFilter}
              onPress={() =>
                setStatusFilter(statusFilter === 'All' ? 'Draft' : 'All')
              }
            />
            <FilterChip
              label="Platform"
              value={platformFilter}
              onPress={() =>
                setPlatformFilter(
                  platformFilter === 'All' ? 'Instagram' : 'All',
                )
              }
            />
          </View>
          {posts
            .filter(
              post =>
                (statusFilter === 'All' || post.status === statusFilter) &&
                (platformFilter === 'All' ||
                  post.platforms.includes(platformFilter as PlatformName)),
            )
            .map((post, i) => (
              <Pressable
                key={`${post.status}-${i}`}
                onPress={() => setScreen('summary')}
                style={s.postCard}
              >
                <Image
                  source={i % 2 ? demoMedia[0].source : demoMedia[1].source}
                  style={s.postPhoto}
                  resizeMode="cover"
                />
                <View style={s.postMeta}>
                  <View style={s.platformIcons}>
                    {post.platforms.map(platform => (
                      <PlatformMark key={platform} platform={platform} />
                    ))}
                  </View>
                  <Text
                    style={[
                      s.statusPill,
                      post.status === 'Scheduled' && s.scheduledPill,
                      post.status === 'Draft' && s.draftPill,
                    ]}
                  >
                    {post.status}
                  </Text>
                </View>
                <Text style={s.postBody}>
                  The Plain Crop Jersey is here — clean, bold and made for those
                  who move with style...
                </Text>
                <Text style={s.hashtags}>
                  #post #customers #sales #discount
                </Text>
                <View style={s.postDivider} />
                <View style={s.postDateRow}>
                  {post.status === 'Scheduled' && (
                    <Image
                      source={require('../../assets/figma/clock.png')}
                      style={s.postDateIcon}
                      resizeMode="contain"
                    />
                  )}
                  <Text
                    style={[
                      s.postDate,
                      post.status === 'Scheduled' && s.orange,
                    ]}
                  >
                    {post.date}
                  </Text>
                </View>
                {post.status === 'Draft' && (
                  <Text style={s.reviewLink}>Review ↗</Text>
                )}
              </Pressable>
            ))}
        </ScrollView>
        <BottomNavigation selected="Create" onSelect={onSelectTab} />
      </SafeAreaView>
    );
  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader onBack={goBack} />
      {screen === 'form' ? (
        <>
          <KeyboardAvoidingView
            style={s.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <ScrollView
              contentContainerStyle={s.formContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={s.formTitle}>What do you want to Create?</Text>
              <Text style={s.formLead}>
                Briefly explain what you want the post to be about.
              </Text>
              <TextInput
                value={brief}
                onChangeText={setBrief}
                placeholder="e.g. Promote our new ankara totes for the weekend sale"
                placeholderTextColor={colors.muted}
                multiline
                textAlignVertical="top"
                style={s.briefInput}
              />
              <Text style={s.formLabel}>
                Add media<Text style={s.required}>*</Text>
              </Text>
              {media.length > 0 && (
                <ScrollView horizontal contentContainerStyle={s.mediaList}>
                  {media.map((item, i) => (
                    <View key={`${item.label}-${i}`} style={s.mediaThumbWrap}>
                      <Image
                        source={
                          item.local ? { uri: item.local.uri } : item.source
                        }
                        style={s.mediaThumb}
                        resizeMode="cover"
                      />
                      <Pressable
                        onPress={() =>
                          setMedia(m => m.filter((_, n) => n !== i))
                        }
                        style={s.removeMedia}
                      >
                        <Icon name="close" size={14} color={colors.white} />
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              )}
              <Pressable onPress={addMedia} style={s.uploadBox}>
                <Image
                  source={require('../../assets/figma/image.png')}
                  style={s.uploadIcon}
                  resizeMode="contain"
                />
                <Text style={s.uploadCopy}>
                  <Text style={s.link}>Click to upload</Text> or drag and drop
                </Text>
                <Text style={s.uploadHint}>
                  SVG, PNG, JPG or GIF (max 5 MB. 400 x 400 px)
                </Text>
              </Pressable>
              <Text style={s.sectionTitle}>Platform and format</Text>
              <Text style={s.formLabel}>
                Select platform<Text style={s.required}>*</Text>
              </Text>
              <View style={s.chipsWrap}>
                {(
                  ['Instagram', 'Facebook', 'X', 'TikTok'] as PlatformName[]
                ).map(item => (
                  <ToggleChip
                    key={item}
                    label={item}
                    selected={platforms.includes(item)}
                    onPress={() => togglePlatform(item)}
                  />
                ))}
              </View>
              <Text style={s.formLabel}>
                Select format<Text style={s.required}>*</Text>
              </Text>
              <View style={s.chipsWrap}>
                {['Post', 'Story', 'Reel'].map(item => (
                  <ToggleChip
                    key={item}
                    label={item}
                    selected={format === item}
                    onPress={() => setFormat(item)}
                  />
                ))}
              </View>
              <Text style={s.sectionTitle}>Scheduling</Text>
              {(
                [
                  ['now', 'Post now', 'Goes out as soon as you approve'],
                  [
                    'best',
                    'Saturday, 10:00 am',
                    'When your followers are most active',
                  ],
                  ['custom', 'Pick a date and time', ''],
                ] as const
              ).map(([key, label, sub]) => (
                <Pressable
                  key={key}
                  onPress={() =>
                    key === 'custom'
                      ? Alert.alert(
                          'Choose date and time',
                          'Custom scheduling will be connected in the next step.',
                        )
                      : setSchedule(key)
                  }
                  style={[
                    s.scheduleOption,
                    schedule === key && s.scheduleSelected,
                  ]}
                >
                  <View style={[s.radio, schedule === key && s.radioOn]} />
                  <View style={s.flex}>
                    <Text style={s.optionTitle}>{label}</Text>
                    {!!sub && <Text style={s.optionSub}>{sub}</Text>}
                  </View>
                  {key === 'custom' && (
                    <Image
                      source={require('../../assets/figma/elements.png')}
                      style={s.calendarIcon}
                      resizeMode="contain"
                    />
                  )}
                </Pressable>
              ))}
            </ScrollView>
            <View style={s.formFooter}>
              <Pressable onPress={generate} style={s.primaryButton}>
                <Icon name="plus" color={colors.white} size={22} />
                <Text style={s.primaryText}>Generate post</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </>
      ) : screen === 'checking' ? (
        <View style={s.processing}>
          <ActivityIndicator color={colors.primary} />
          <Text style={s.processingText}>Checking post details...</Text>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={s.summaryContent}>
            <View style={s.briefCard}>
              <View style={s.briefTop}>
                <Text style={s.briefEyebrow}>YOUR BRIEF</Text>
                <Pressable
                  onPress={() => setScreen('form')}
                  style={s.editBrief}
                >
                  <Text style={s.link}>Edit</Text>
                  <Image
                    source={require('../../assets/figma/edit.png')}
                    style={s.feedbackIcon}
                    resizeMode="contain"
                  />
                </Pressable>
              </View>
              <Text style={s.briefValue}>
                {platforms.join(', ') || 'Instagram'} · {format} ·{' '}
                {schedule === 'best'
                  ? 'Saturday, 10:00 am'
                  : schedule === 'now'
                  ? 'Post now'
                  : 'Custom time'}
              </Text>
            </View>
            <View style={s.memoryLine}>
              {screen === 'finishing' && (
                <ActivityIndicator color={colors.primary} size="small" />
              )}
              <Text style={s.memoryText}>
                {screen === 'finishing'
                  ? 'Finishing social media post'
                  : 'Checking memory for social media post'}
              </Text>
              <Text style={s.memoryCaret}>
                {screen === 'ready' ? '⌃' : '⌄'}
              </Text>
            </View>
            {screen === 'ready' && (
              <View style={s.thinkingCard}>
                <Text style={s.optionSub}>Thought for 15s</Text>
                <Text style={s.optionSub}>
                  Drafting a post for X and Instagram
                </Text>
                <Text style={s.optionSub}>
                  Finishing a post for X and Instagram
                </Text>
              </View>
            )}
            <Text style={s.summaryLead}>Here is the summary:</Text>
            <Text style={s.summaryLabel}>Media:</Text>
            <View style={s.summaryMedia}>
              {(media.length ? media : demoMedia).slice(0, 3).map((item, i) => (
                <Image
                  key={`${item.label}-${i}`}
                  source={item.local ? { uri: item.local.uri } : item.source}
                  style={s.summaryPhoto}
                  resizeMode="cover"
                />
              ))}
            </View>
            <Text style={s.summaryText}>
              <Text style={s.summaryBold}>Where: </Text>
              {platforms.join(' and ')} as single posts
            </Text>
            <Text style={s.summaryText}>
              <Text style={s.summaryBold}>Post: </Text>
              {topCopy}
            </Text>
            <Text style={s.summaryText}>
              <Text style={s.summaryBold}>Readers takeaway: </Text>A bright,
              useful everyday bag, with a weekend discount and an easy way to
              order.
            </Text>
            <View style={s.feedback}>
              <Image
                source={require('../../assets/figma/elements-small.png')}
                style={s.feedbackIcon}
                resizeMode="contain"
              />
              <Image
                source={require('../../assets/figma/thumbs-down.png')}
                style={s.feedbackIcon}
                resizeMode="contain"
              />
              <Text style={s.optionSub}>3 minutes ago</Text>
            </View>
            {screen === 'summary' && (
              <Pressable
                onPress={() => setScreen('finishing')}
                style={s.approvalCard}
              >
                <Text style={s.optionSub}>
                  How should I proceed with the post?
                </Text>
                <Text style={s.optionTitle}>Approve as it is</Text>
              </Pressable>
            )}
            {screen === 'ready' && (
              <View style={s.readyPanel}>
                <Text style={s.sectionTitle}>How should I proceed?</Text>
                {[
                  ['1', 'Confirm and send'],
                  ['2', 'Preview Instagram'],
                  ['3', 'Preview X'],
                ].map(([number, label], i) => (
                  <Pressable
                    key={number}
                    onPress={() =>
                      i === 0
                        ? setApproved(true)
                        : setPreview(i === 1 ? 'Instagram' : 'X')
                    }
                    style={s.readyRow}
                  >
                    <Text style={s.number}>{number}</Text>
                    <Text style={s.optionTitle}>{label}</Text>
                  </Pressable>
                ))}
                <TextInput
                  placeholder="Something else?"
                  placeholderTextColor={colors.muted}
                  style={s.formInput}
                />
                {approved && (
                  <Text style={s.notice}>
                    This is a preview. No post was sent or published.
                  </Text>
                )}
              </View>
            )}
          </ScrollView>
        </>
      )}
      <Modal
        transparent
        visible={preview !== null}
        animationType="slide"
        onRequestClose={() => setPreview(null)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.previewSheet}>
            <View style={s.previewHeader}>
              <Text style={s.sectionTitle}>Previewing {preview} post</Text>
              <Pressable onPress={() => setPreview(null)} style={s.sheetClose}>
                <Icon name="close" size={18} />
              </Pressable>
            </View>
            <View style={s.socialPostHeader}>
              <View style={s.socialAvatar}>
                <Text style={s.socialAvatarText}>{initials(name)}</Text>
              </View>
              <View style={s.flex}>
                <Text style={s.optionTitle}>{businessHandle(name)}</Text>
                <Text style={s.optionSub}>Yaba, Lagos</Text>
              </View>
              <Text>•••</Text>
            </View>
            <Image
              source={
                (media.length ? media : demoMedia)[0].local
                  ? { uri: (media.length ? media : demoMedia)[0].local!.uri }
                  : (media.length ? media : demoMedia)[0].source
              }
              style={s.previewPhoto}
              resizeMode="cover"
            />
            <View style={s.previewCaption}>
              <View style={s.socialActions}>
                <Image
                  source={require('../../assets/figma/heart.png')}
                  style={s.feedbackIcon}
                  resizeMode="contain"
                />
                <Image
                  source={require('../../assets/figma/bubble.png')}
                  style={s.feedbackIcon}
                  resizeMode="contain"
                />
                <Image
                  source={require('../../assets/figma/sendp.png')}
                  style={s.feedbackIcon}
                  resizeMode="contain"
                />
              </View>
              <Text style={s.summaryText}>
                <Text style={s.summaryBold}>{businessHandle(name)} </Text>
                {topCopy}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setPreview(null);
                Alert.alert(
                  'Post preview',
                  'Publishing is not connected yet; nothing was sent.',
                );
              }}
              style={s.primaryButton}
            >
              <Image
                source={require('../../assets/figma/send-2.png')}
                style={s.primarySendIcon}
                resizeMode="contain"
              />
              <Text style={s.primaryText}>Confirm and send</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ScreenHeader({ onBack }: { onBack: () => void }) {
  return (
    <View style={s.detailHeader}>
      <Pressable onPress={onBack} style={s.backCircle}>
        <Icon name="back" size={21} />
      </Pressable>
      <Text style={s.detailHeaderTitle}>Jujo Create</Text>
    </View>
  );
}
function FilterChip({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.filterChip}>
      <Text style={s.filterText}>
        ⚑ {label}: <Text style={s.filterValue}>{value} ⌄</Text>
      </Text>
    </Pressable>
  );
}
function ToggleChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.toggleChip, selected && s.toggleSelected]}
    >
      {label === 'Instagram' || label === 'Facebook' ? (
        <Image
          source={
            label === 'Instagram'
              ? require('../../assets/social/instagram.png')
              : require('../../assets/social/facebook.png')
          }
          style={s.platformIcon}
        />
      ) : (
        <Text style={s.platformLetter}>{label === 'X' ? '𝕏' : '♪'}</Text>
      )}
      <Text style={s.toggleText}>{label}</Text>
      <View style={[s.toggleCircle, selected && s.toggleCircleOn]}>
        {selected && <Icon name="check" size={12} color={colors.white} />}
      </View>
    </Pressable>
  );
}
function PlatformMark({ platform }: { platform: PlatformName }) {
  return platform === 'Instagram' || platform === 'Facebook' ? (
    <Image
      source={
        platform === 'Instagram'
          ? require('../../assets/social/instagram.png')
          : require('../../assets/social/facebook.png')
      }
      style={s.platformIcon}
    />
  ) : (
    <Text style={s.platformLetter}>{platform === 'X' ? '𝕏' : '♪'}</Text>
  );
}
function initials(value: string) {
  return (
    value
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase() || 'J'
  );
}
function businessHandle(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, '') || 'adasankara';
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  postsContent: { padding: 16, paddingBottom: 22 },
  eyebrow: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 5,
  },
  title: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '700',
    color: colors.forest,
  },
  lead: { fontSize: 14, color: '#71847A', marginTop: 2 },
  createNew: {
    height: 54,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    marginTop: 16,
  },
  createNewText: { fontSize: 15, color: colors.primary },
  filters: { flexDirection: 'row', gap: 8, marginVertical: 14 },
  filterChip: {
    height: 38,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  filterText: { fontSize: 13, color: colors.muted },
  filterValue: { color: colors.ink },
  postCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  postPhoto: { width: '100%', height: 164, borderRadius: 11 },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    marginBottom: 8,
  },
  platformIcons: { flexDirection: 'row', gap: 4 },
  platformIcon: { width: 18, height: 18 },
  statusPill: {
    fontSize: 11,
    color: colors.primary,
    backgroundColor: colors.mint,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  scheduledPill: { backgroundColor: '#FFEBCB', color: '#885500' },
  draftPill: { backgroundColor: '#EDF0EE', color: colors.muted },
  postBody: { fontSize: 13, lineHeight: 19, color: colors.ink },
  hashtags: { fontSize: 12, color: '#625B57', marginTop: 8 },
  postDivider: { height: 1, backgroundColor: colors.border, marginVertical: 9 },
  postDateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  postDateIcon: { width: 15, height: 15 },
  postDate: { fontSize: 11, color: '#71847A' },
  orange: { color: '#C35E00' },
  reviewLink: { fontSize: 13, color: colors.primary, marginTop: 8 },
  detailHeader: {
    height: 62,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  backCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeaderTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  formContent: { padding: 16, paddingBottom: 22, gap: 10 },
  formTitle: { fontSize: 19, fontWeight: '700', color: '#193328' },
  formLead: { fontSize: 13, color: '#625B57', marginTop: -6 },
  briefInput: {
    height: 122,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
    padding: 13,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
    marginTop: 10,
    marginBottom: 8,
  },
  formLabel: { fontSize: 13, color: colors.ink, marginTop: 4 },
  required: { color: '#D32133' },
  uploadBox: {
    height: 84,
    borderWidth: 1,
    borderColor: '#B9D8C3',
    borderRadius: 13,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginBottom: 10,
  },
  uploadCopy: { fontSize: 14, color: colors.muted },
  link: { color: colors.primary },
  uploadHint: { fontSize: 10, color: '#71847A' },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#193328',
    marginTop: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginVertical: 3,
  },
  toggleChip: {
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggleSelected: { borderColor: colors.border },
  toggleText: { fontSize: 12, color: colors.ink },
  toggleCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E6E9EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleCircleOn: { backgroundColor: colors.primary },
  platformLetter: {
    fontSize: 16,
    color: colors.ink,
    minWidth: 18,
    textAlign: 'center',
  },
  scheduleOption: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  scheduleSelected: { borderColor: '#9BC8A9' },
  radio: { width: 17, height: 17, borderRadius: 9, backgroundColor: '#E2E6E9' },
  radioOn: {
    borderWidth: 4,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  optionTitle: { fontSize: 13, color: colors.ink },
  optionSub: { fontSize: 11, color: '#71847A', marginTop: 3 },
  calendarIcon: { width: 18, height: 18, tintColor: colors.primary },
  formFooter: {
    padding: 14,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  primaryButton: {
    height: 54,
    borderRadius: 11,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
  },
  primaryText: { fontSize: 14, color: colors.white, fontWeight: '500' },
  mediaList: { gap: 8, marginVertical: 5 },
  mediaThumbWrap: { position: 'relative' },
  mediaThumb: { width: 86, height: 66, borderRadius: 9 },
  removeMedia: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  processing: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 18,
  },
  processingText: { fontSize: 13, color: '#71847A' },
  summaryContent: { padding: 15, paddingBottom: 22, gap: 11 },
  briefCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    padding: 12,
  },
  briefTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  briefEyebrow: { fontSize: 11, fontWeight: '600', color: colors.primary },
  editBrief: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  briefValue: { fontSize: 13, color: colors.ink, marginTop: 3 },
  memoryLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  memoryText: { fontSize: 12, color: '#71847A' },
  memoryCaret: { fontSize: 14, color: '#71847A' },
  thinkingCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  summaryLead: { fontSize: 14, color: colors.ink, marginTop: 2 },
  summaryLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  summaryMedia: { flexDirection: 'row', gap: 8 },
  summaryPhoto: {
    width: 112,
    height: 92,
    borderRadius: 10,
    backgroundColor: '#ECE7E1',
  },
  summaryText: { fontSize: 13, lineHeight: 19, color: colors.ink },
  summaryBold: { fontWeight: '700' },
  feedback: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  feedbackIcon: { width: 17, height: 17 },
  uploadIcon: { width: 24, height: 24, tintColor: colors.primary },
  primarySendIcon: { width: 19, height: 19 },
  socialActions: { flexDirection: 'row', gap: 14, marginBottom: 6 },
  approvalCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 5,
  },
  readyPanel: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 13,
    gap: 8,
  },
  readyRow: {
    minHeight: 45,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  number: {
    width: 19,
    height: 19,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 12,
    backgroundColor: '#EDF0EE',
    color: colors.muted,
    borderRadius: 4,
    overflow: 'hidden',
  },
  formInput: {
    height: 45,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
  },
  notice: { fontSize: 12, color: colors.primary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,35,22,0.5)',
    justifyContent: 'flex-end',
  },
  previewSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 15,
    paddingBottom: 25,
    gap: 10,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F5F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialPostHeader: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  socialAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFE6B1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialAvatarText: { fontWeight: '700', color: colors.ink },
  previewPhoto: { width: '100%', height: 270 },
  previewCaption: {
    backgroundColor: '#FFFDF9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
});
