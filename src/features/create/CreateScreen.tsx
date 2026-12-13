import { StudioHome, StudioShimmer } from './StudioHome';
import { notify, toast } from '../../components/Toast';
import { libraryApi } from '../../lib/api/library';
import {
  quickCreateApi,
  waitForRun,
  type OrganicPlatform,
  type QuickPost,
} from '../../lib/api/quickCreate';
import { SwipeSheet } from '../../components/SwipeSheet';
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import { Sheet } from '../onboarding/ui';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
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

type Screen =
  | 'posts'
  | 'form'
  | 'checking'
  | 'summary'
  | 'finishing'
  | 'ready'
  | 'review';
type PlatformName = 'Instagram' | 'Facebook' | 'X' | 'TikTok';
type MediaValue = { local?: LocalMedia; source?: number; label: string };
const demoMedia: MediaValue[] = [];
type PreviewPost = {
  id: string;
  status: string;
  platforms: PlatformName[];
  date: string;
  photo?: MediaValue;
  caption: string;
};

export function CreateScreen({
  name,
  businessName,
  onOpenBusiness,
  onSelectTab,
  initialAsset,
  initialBrief,
  startInComposer = false,
  studioMode,
  onCloseStudio,
  businessId,
}: {
  businessId?: string | null;
  name: string;
  businessName?: string;
  onOpenBusiness: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  initialBrief?: string;
  startInComposer?: boolean;
  studioMode?: number;
  onCloseStudio?: () => void;
  initialAsset?: { local?: LocalMedia; image: number; name: string };
}) {
  const [posts, setPosts] = useState<PreviewPost[]>([]);
  const [made, setMade] = useState<QuickPost | null>(null);
  const [working, setWorking] = useState(false);
  useEffect(() => {
    if (!businessId) return;
    let live = true;
    libraryApi
      .posts(businessId)
      .then(r => {
        if (!live) return;
        setPosts(
          r.posts.map(p => ({
            id: p.id,
            status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
            platforms: [
              ...new Set(
                (p.deliveries ?? []).map(
                  d =>
                    (d.platform === 'x'
                      ? 'X'
                      : d.platform.charAt(0).toUpperCase() +
                        d.platform.slice(1)) as PlatformName,
                ),
              ),
            ],
            date: p.created_at
              ? new Date(p.created_at).toLocaleDateString('en-NG', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })
              : '',
            caption: p.caption,
          })),
        );
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [businessId, made]);
  const [screen, setScreen] = useState<Screen>(
    startInComposer || initialAsset || initialBrief ? 'form' : 'posts',
  );
  const [showStudio, setShowStudio] = useState(studioMode !== undefined);
  const [brief, setBrief] = useState(initialBrief ?? '');
  const [platforms, setPlatforms] = useState<PlatformName[]>([
    'Instagram',
    'Facebook',
  ]);
  const [format, setFormat] = useState('Post');
  const [schedule, setSchedule] = useState<'now' | 'best' | 'custom'>('best');
  const [media, setMedia] = useState<MediaValue[]>(() =>
    initialAsset
      ? [
          {
            local: initialAsset.local,
            source: initialAsset.image,
            label: initialAsset.name,
          },
        ]
      : [],
  );
  const [filterSheet, setFilterSheet] = useState<'Status' | 'Platform' | null>(
    null,
  );
  const [reviewPost, setReviewPost] = useState<PreviewPost | null>(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [preview, setPreview] = useState<PlatformName | null>(null);
  const [, setApproved] = useState(false);
  const [posted, setPosted] = useState<PlatformName | null>(null);
  async function addMedia() {
    try {
      const file = await pickSetupImage();
      if (file)
        setMedia(previous =>
          [...previous, { local: file, label: file.name }].slice(0, 4),
        );
    } catch (error) {
      notify(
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
    if (screen === 'form' && studioMode !== undefined) setShowStudio(true);
    else if (screen === 'form' || screen === 'review') setScreen('posts');
    else if (screen === 'checking') setScreen('form');
    else if (screen === 'summary' || screen === 'ready') setScreen('form');
    else if (screen === 'finishing') setScreen('summary');
  }
  function generate() {
    if (!platforms.length) {
      notify(
        'Choose a platform',
        'Select at least one platform for this post.',
      );
      return;
    }
    if (!businessId || working) return;
    setScreen('checking');
    setWorking(true);
    void (async () => {
      try {
        const asset_ids: string[] = [];
        for (const m of media) {
          if (m.local) {
            const up = await libraryApi.upload(businessId, {
              uri: m.local.uri,
              name: m.local.name,
              type: m.local.type,
            });
            asset_ids.push(up.id);
          }
        }
        const accepted = await quickCreateApi.createPost(businessId, {
          concept: brief.trim() || 'A post about my business',
          platforms: platforms.map(p => p.toLowerCase() as OrganicPlatform),
          format:
            format === 'Story' ? 'story' : format === 'Reel' ? 'reel' : 'post',
          asset_ids,
        });
        const run = await waitForRun(businessId, accepted.run_id);
        if (run.status === 'failed' || !run.posts.length)
          throw new Error(
            'Jujo could not finish this post. Try again with more detail.',
          );
        setMade(run.posts[0]);
        setScreen('summary');
      } catch (e) {
        toast.error(
          'Could not create the post',
          e instanceof Error ? e.message : undefined,
        );
        setScreen('form');
      } finally {
        setWorking(false);
      }
    })();
  }
  async function confirmAndSend() {
    if (!businessId || !made) return;
    try {
      const ctx = await quickCreateApi.context(businessId);
      const targets = platforms
        .map(p => p.toLowerCase())
        .filter(
          (p): p is 'facebook' | 'instagram' | 'x' =>
            p === 'facebook' || p === 'instagram' || p === 'x',
        )
        .flatMap(p => {
          const first = ctx.targets[p]?.[0];
          return first
            ? [
                {
                  platform: p,
                  connection_id: first.connection_id,
                  format: 'auto' as const,
                },
              ]
            : [];
        });
      if (!targets.length) {
        toast.error(
          'Connect an account first',
          'Link Instagram, Facebook or X in Settings to publish.',
        );
        return;
      }
      await quickCreateApi.dispatch(businessId, made.id, targets);
      setApproved(true);
      toast.success('Post sent');
    } catch (e) {
      toast.error(
        'Could not send the post',
        e instanceof Error ? e.message : undefined,
      );
    }
  }
  const topCopy = made?.caption ?? brief.trim();
  if (showStudio)
    return (
      <SafeAreaView style={s.safe}>
        <ScreenHeader
          onBack={() => {
            setShowStudio(false);
            onCloseStudio?.();
          }}
        />
        <KeyboardFormScroll contentContainerStyle={s.postsContent}>
          <StudioHome
            initialMode={studioMode}
            onCompose={value => {
              setBrief(value);
              setScreen('form');
              setShowStudio(false);
            }}
          />
        </KeyboardFormScroll>
        <BottomNavigation selected="Create" onSelect={onSelectTab} />
      </SafeAreaView>
    );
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
            <Image
              source={require('../../assets/icons/create.png')}
              style={s.addIconOutline}
              resizeMode="contain"
            />
            <Text style={s.createNewText}>Create new</Text>
          </Pressable>
          <View style={s.filters}>
            <FilterChip
              label="Status"
              value={statusFilter}
              onPress={() => setFilterSheet('Status')}
            />
            <FilterChip
              label="Platform"
              value={platformFilter}
              onPress={() => setFilterSheet('Platform')}
            />
          </View>
          {posts
            .filter(
              post =>
                (statusFilter === 'All' || post.status === statusFilter) &&
                (platformFilter === 'All' ||
                  post.platforms.includes(platformFilter as PlatformName)),
            )
            .map(post => (
              <SocialPostCard
                key={post.id}
                post={post}
                business={businessName || 'Jujo'}
                platformFilter={platformFilter}
                onReview={() => {
                  setReviewPost(post);
                  setScreen('review');
                }}
              />
            ))}
          {!posts.some(
            post =>
              (statusFilter === 'All' || post.status === statusFilter) &&
              (platformFilter === 'All' ||
                post.platforms.includes(platformFilter as PlatformName)),
          ) && (
            <Text style={s.previewNotice}>No posts match these filters.</Text>
          )}
        </ScrollView>
        <BottomNavigation selected="Create" onSelect={onSelectTab} />
        <Sheet
          visible={filterSheet !== null}
          title={filterSheet ?? 'Filter posts'}
          onClose={() => setFilterSheet(null)}
        >
          {(filterSheet === 'Status'
            ? ['All', 'Draft', 'Published', 'Scheduled']
            : ['All', 'Facebook', 'Instagram', 'TikTok', 'X']
          ).map(option => (
            <Pressable
              key={option}
              style={s.filterOption}
              accessibilityRole="button"
              accessibilityState={{
                selected:
                  option ===
                  (filterSheet === 'Status' ? statusFilter : platformFilter),
              }}
              onPress={() => {
                if (filterSheet === 'Status') setStatusFilter(option);
                else setPlatformFilter(option);
                setFilterSheet(null);
              }}
            >
              <Text style={s.postBody}>{option}</Text>
              {option ===
                (filterSheet === 'Status' ? statusFilter : platformFilter) && (
                <Icon name="check" size={16} color={colors.workspaceGreen} />
              )}
            </Pressable>
          ))}
        </Sheet>
      </SafeAreaView>
    );
  if (screen === 'review' && reviewPost)
    return (
      <SafeAreaView style={s.safe}>
        <ScreenHeader onBack={goBack} />
        <ScrollView contentContainerStyle={s.postsContent}>
          <Text style={[s.title, { marginBottom: 14 }]}>Review post</Text>
          <SocialPostCard
            post={reviewPost}
            business={businessName || 'Jujo'}
            platformFilter={platformFilter}
          />
        </ScrollView>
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
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <KeyboardFormScroll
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
                      ? notify(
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
            </KeyboardFormScroll>
            <View style={s.formFooter}>
              <Pressable onPress={generate} style={s.primaryButton}>
                <Image
                  source={require('../../assets/icons/create.png')}
                  style={s.addIconFilled}
                  resizeMode="contain"
                />
                <Text style={s.primaryText}>Generate post</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </>
      ) : screen === 'checking' ? (
        <View style={s.processing}>
          <StudioShimmer label="Checking post details…" />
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
                <ActivityIndicator color={colors.workspaceGreen} size="small" />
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
                <Text style={s.optionSub}>
                  Drafted a post for {platforms.join(' and ')}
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
              <Text style={s.summaryBold}>Title: </Text>
              {made?.title ?? ''}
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
              <Text style={s.optionSub}>Just now</Text>
            </View>
            {screen === 'summary' && (
              <Pressable
                onPress={() => setScreen('ready')}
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
                        ? void confirmAndSend()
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
          <SwipeSheet onClose={() => setPreview(null)}>
            <View style={s.previewSheet}>
              <View style={s.previewHeader}>
                <Text style={s.sectionTitle}>Previewing {preview} post</Text>
                <Pressable
                  onPress={() => setPreview(null)}
                  style={s.sheetClose}
                >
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
                  const target = preview;
                  setPreview(null);
                  setPosted(target);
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
          </SwipeSheet>
        </View>
      </Modal>
      <Modal
        transparent
        visible={posted !== null}
        animationType="slide"
        onRequestClose={() => setPosted(null)}
      >
        <View style={s.modalBackdrop}>
          <SwipeSheet onClose={() => setPosted(null)}>
            <View style={s.previewSheet}>
              <View style={s.previewHeader}>
                <Text style={s.sectionTitle}>Previewing {posted} post</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  onPress={() => setPosted(null)}
                  style={s.sheetClose}
                >
                  <Icon name="close" size={18} />
                </Pressable>
              </View>
              <View style={s.postedBody}>
                {posted === 'Instagram' && (
                  <Image
                    source={require('../../assets/social/instagram.png')}
                    style={s.postedLogo}
                    resizeMode="contain"
                  />
                )}
                <Text style={s.postedTitle}>Posted to {posted}</Text>
                <Text style={s.postedCopy}>
                  {posted} confirmed your post. JUJO will check how it does over
                  the next few days. Results show up after a few hours. They’re
                  reported by {posted} and aren’t sales.
                </Text>
              </View>
              <View style={s.postedActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    void Linking.openURL(
                      posted === 'Instagram'
                        ? 'https://www.instagram.com'
                        : 'https://x.com',
                    )
                  }
                  style={s.postedOutline}
                >
                  <Icon
                    name="external"
                    size={18}
                    color={colors.workspaceGreen}
                  />
                  <Text style={s.postedOutlineText}>View on {posted}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setPosted(null);
                    setApproved(false);
                    setScreen('form');
                  }}
                  style={s.postedSolid}
                >
                  <Icon name="plus" size={18} color={colors.white} />
                  <Text style={s.primaryText}>Create new post</Text>
                </Pressable>
              </View>
            </View>
          </SwipeSheet>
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
function SocialPostCard({
  post,
  business,
  platformFilter,
  onReview,
}: {
  post: PreviewPost;
  business: string;
  platformFilter: string;
  onReview?: () => void;
}) {
  const [chosen, setChosen] = useState<PlatformName | null>(null);
  const [expanded, setExpanded] = useState(!onReview);
  const platform = post.platforms.includes(platformFilter as PlatformName)
    ? (platformFilter as PlatformName)
    : chosen ?? post.platforms[0];
  const instagram = platform === 'Instagram';
  const caption = (
    <View style={s.socialCopy}>
      <Text
        style={s.postBody}
        numberOfLines={expanded ? undefined : instagram ? 2 : 3}
      >
        {instagram && <Text style={s.socialName}>{business} </Text>}
        {post.caption}
      </Text>
      {onReview && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setExpanded(!expanded)}
        >
          <Text style={s.filterText}>
            {expanded ? 'See less' : instagram ? 'more' : 'See more'}
          </Text>
        </Pressable>
      )}
    </View>
  );
  return (
    <View style={s.postCard}>
      {post.platforms.length > 1 && platformFilter === 'All' && (
        <View style={s.previewPlatforms}>
          {post.platforms.map(item => (
            <Pressable
              key={item}
              onPress={() => {
                setChosen(item);
                setExpanded(false);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: item === platform }}
              style={[
                s.previewPlatform,
                item === platform && s.previewPlatformOn,
              ]}
            >
              <PlatformMark platform={item} />
              <Text
                style={
                  item === platform ? s.previewPlatformTextOn : s.filterText
                }
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={s.socialCard}>
        <View style={s.socialHeader}>
          <View style={[s.feedSocialAvatar, instagram && s.instagramRing]}>
            <Text style={s.feedSocialAvatarText}>{initials(business)}</Text>
          </View>
          <View style={s.flex}>
            <Text style={s.socialName}>{business}</Text>
            {!instagram && <Text style={s.postDate}>{post.date}</Text>}
          </View>
        </View>
        {!instagram && caption}
        {post.photo ? (
          <View style={[s.postFrame, instagram && { aspectRatio: 1 }]}>
            <Image
              accessibilityLabel={post.photo?.label}
              source={post.photo.source}
              style={s.postPhoto}
              resizeMode="cover"
            />
          </View>
        ) : null}
        <View style={s.socialFooter}>
          {!instagram && (
            <Text style={s.previewNotice}>
              Reactions appear once the post is live and synced.
            </Text>
          )}
          <View style={[s.feedSocialActions, !instagram && s.facebookActions]}>
            <View style={s.socialAction}>
              <Image
                source={require('../../assets/figma/heart.png')}
                style={s.socialGlyph}
              />
              {!instagram && <Text style={s.filterText}>Like</Text>}
            </View>
            <View style={s.socialAction}>
              <Icon name="chat" size={18} color={colors.ink} />
              {!instagram && <Text style={s.filterText}>Comment</Text>}
            </View>
            <View style={s.socialAction}>
              <Icon
                name={instagram ? 'send' : 'share'}
                size={18}
                color={colors.ink}
              />
              {!instagram && <Text style={s.filterText}>Share</Text>}
            </View>
          </View>
          {instagram && (
            <Text style={s.socialName}>Likes appear once the post is live</Text>
          )}
        </View>
        {instagram && (
          <>
            {caption}
            <Text style={[s.postDate, s.instagramDate]}>
              {post.date.toUpperCase()}
            </Text>
          </>
        )}
      </View>
      <Text style={s.previewNotice}>Final appearance varies by platform.</Text>
      <View style={s.postMeta}>
        <Text
          style={[
            s.statusPill,
            post.status === 'Scheduled' && s.scheduledPill,
            post.status === 'Draft' && s.draftPill,
          ]}
        >
          {post.status}
        </Text>
        {onReview && (
          <Pressable
            accessibilityRole="button"
            style={s.reviewAction}
            onPress={onReview}
          >
            <Text style={s.reviewText}>Review</Text>
            <Icon name="external" size={13} color={colors.workspaceGreen} />
          </Pressable>
        )}
      </View>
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
      <Image
        source={require('../../assets/figma/filter.png')}
        style={s.filterGlyph}
        resizeMode="contain"
      />
      <Text style={s.filterText}>
        {label}: <Text style={s.filterValue}>{value}</Text>
      </Text>
      <Icon name="down" size={12} color={colors.muted} />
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
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  flex: { flex: 1 },
  postsContent: { padding: 16, paddingBottom: 22 },
  eyebrow: {
    fontSize: 12,
    color: colors.workspaceGreen,
    fontWeight: '600',
    marginBottom: 5,
  },
  title: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '700',
    color: colors.forest,
  },
  lead: { fontSize: 14, color: colors.workspaceMuted, marginTop: 2 },
  createNew: {
    height: 54,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
    borderRadius: 12,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    marginTop: 16,
  },
  createNewText: { fontSize: 15, color: colors.workspaceGreen },
  addIconOutline: { width: 22, height: 22, tintColor: colors.workspaceGreen },
  addIconFilled: { width: 22, height: 22 },
  filters: { flexDirection: 'row', gap: 8, marginVertical: 14 },
  filterChip: {
    height: 38,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  filterText: { fontSize: 13, color: colors.muted },
  filterValue: { color: colors.ink },
  postCard: {
    backgroundColor: '#F6F8F6',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  filterGlyph: { width: 15, height: 15 },
  filterOption: {
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  previewPlatforms: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: 3,
    padding: 3,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginBottom: 10,
  },
  previewPlatform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },
  previewPlatformOn: { backgroundColor: colors.workspaceMint },
  previewPlatformTextOn: {
    fontSize: 13,
    color: colors.workspaceGreen,
    fontWeight: '700',
  },
  socialCard: {
    backgroundColor: colors.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E3EBE5',
    overflow: 'hidden',
  },
  socialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  feedSocialAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  instagramRing: { borderWidth: 2, borderColor: '#D93883' },
  feedSocialAvatarText: { color: colors.white, fontWeight: '700' },
  socialName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  socialCopy: { paddingHorizontal: 12, paddingBottom: 12, gap: 4 },
  postFrame: {
    aspectRatio: 1.42,
    alignSelf: 'stretch',
    backgroundColor: colors.subtle,
    overflow: 'hidden',
  },
  postPhoto: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  socialFooter: { padding: 12, gap: 8 },
  feedSocialActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  facebookActions: {
    justifyContent: 'space-between',
    paddingTop: 9,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  socialAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  socialGlyph: { width: 18, height: 18, tintColor: colors.ink },
  previewNotice: {
    fontSize: 12,
    color: colors.workspaceMuted,
    marginVertical: 6,
  },
  instagramDate: { paddingHorizontal: 12, paddingBottom: 12 },
  reviewAction: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    paddingVertical: 3,
  },
  reviewText: { fontSize: 13, color: colors.workspaceGreen, fontWeight: '600' },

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
    color: colors.workspaceGreen,
    backgroundColor: colors.workspaceMint,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  scheduledPill: { backgroundColor: '#FFEBCB', color: '#885500' },
  draftPill: { backgroundColor: '#EDF0EE', color: colors.muted },
  postBody: { fontSize: 14, lineHeight: 21, color: colors.ink },
  postDate: { fontSize: 11, color: colors.workspaceMuted },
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
  formContent: { padding: 16, paddingBottom: 24, gap: 12 },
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
    backgroundColor: colors.workspaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginBottom: 10,
  },
  uploadCopy: { fontSize: 14, color: colors.muted },
  link: { color: colors.workspaceGreen },
  uploadHint: { fontSize: 10, color: colors.workspaceMuted },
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
  toggleCircleOn: { backgroundColor: colors.workspaceGreen },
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
    borderColor: colors.workspaceGreen,
    backgroundColor: colors.white,
  },
  optionTitle: { fontSize: 13, color: colors.ink },
  optionSub: { fontSize: 11, color: colors.workspaceMuted, marginTop: 3 },
  calendarIcon: { width: 18, height: 18, tintColor: colors.workspaceGreen },
  formFooter: {
    padding: 14,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  primaryButton: {
    height: 54,
    borderRadius: 11,
    backgroundColor: colors.workspaceGreen,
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
  processingText: { fontSize: 13, color: colors.workspaceMuted },
  summaryContent: { padding: 16, paddingBottom: 24, gap: 12 },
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
  briefEyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.workspaceGreen,
  },
  editBrief: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  briefValue: { fontSize: 13, color: colors.ink, marginTop: 3 },
  memoryLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  memoryText: { fontSize: 12, color: colors.workspaceMuted },
  memoryCaret: { fontSize: 14, color: colors.workspaceMuted },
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
  uploadIcon: { width: 24, height: 24, tintColor: colors.workspaceGreen },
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
  notice: { fontSize: 12, color: colors.workspaceGreen },
  postedBody: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  postedLogo: { width: 64, height: 64 },
  postedTitle: { fontSize: 22, fontWeight: '700', color: '#193328' },
  postedCopy: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.workspaceMuted,
    textAlign: 'center',
  },
  postedNotice: { fontSize: 12, color: '#885500', textAlign: 'center' },
  postedActions: { flexDirection: 'row', gap: 10 },
  postedOutline: {
    flex: 1,
    height: 48,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  postedOutlineText: { fontSize: 14, color: colors.workspaceGreen },
  postedSolid: {
    flex: 1,
    height: 48,
    borderRadius: 9,
    backgroundColor: colors.workspaceGreen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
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
