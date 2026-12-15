import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { notify, toast } from '../../components/Toast';
import {
  libraryApi,
  type LibraryAsset,
  type LibraryPost,
} from '../../lib/api/library';
import { SwipeSheet } from '../../components/SwipeSheet';
import {
  Image,
  Modal,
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
import { colors } from '../../theme';
import { pickLibraryMedia } from '../onboarding/media';
import type { LocalMedia } from '../onboarding/model';
import { ProductsScreen } from './ProductsScreen';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';

type Area = 'Media library' | 'Post catalogue' | 'Products & services';
type FilterName = 'Media' | 'Source' | 'Date';
export type MediaItem = {
  local?: LocalMedia;
  id: string;
  image: number;
  source: 'Uploaded' | 'AI generated';
  video?: boolean;
  audio?: boolean;
  name: string;
  date: string;
};

export const initialAssets: MediaItem[] = [];

type PostItem = {
  id: string;
  status: string;
  platforms: string[];
  title: string;
  brand: string;
  hook: string;
  copy: string;
  date: string;
};
const platformName = (p: string) =>
  p === 'x' ? 'X' : p.charAt(0).toUpperCase() + p.slice(1);
const fromPost = (p: LibraryPost, brand: string): PostItem => ({
  id: p.id,
  status:
    p.status.charAt(0).toUpperCase() + p.status.slice(1).replace(/_/g, ' '),
  platforms: [
    ...new Set((p.deliveries ?? []).map(d => platformName(d.platform))),
  ],
  title: p.title,
  brand,
  hook: '',
  copy: p.caption,
  date: p.created_at
    ? new Date(p.created_at).toLocaleDateString('en-NG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '',
});
const fromAsset = (a: LibraryAsset): MediaItem => {
  const isVideo = a.mime_type.startsWith('video');
  const isAudio = a.mime_type.startsWith('audio');
  return {
    id: a.id,
    image: 0,
    source: a.source.toLowerCase().includes('gen') ? 'AI generated' : 'Uploaded',
    video: isVideo,
    audio: isAudio,
    name: `${isVideo ? 'Video' : isAudio ? 'Audio' : 'Image'} · ${new Date(
      a.created_at,
    ).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}`,
    date: new Date(a.created_at).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  };
};

export function ContentWorkspaceScreen({
  name,
  initialArea = 'Media library',
  openProductEditor = false,
  navTab = 'Create',
  onOpenBusiness,
  onSelectTab,
  onOpenStudio,
  assets,
  setAssets,
  businessId,
}: {
  businessId?: string | null;
  name: string;
  initialArea?: Area;
  openProductEditor?: boolean;
  navTab?: WorkspaceTab;
  onOpenBusiness: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenStudio: (asset?: MediaItem) => void;
  assets: MediaItem[];
  setAssets: Dispatch<SetStateAction<MediaItem[]>>;
}) {
  const [area, setArea] = useState<Area>(initialArea);
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('All sources');
  const [mediaFilter, setMediaFilter] = useState('All media');
  const [dateFilter, setDateFilter] = useState('Last 7 days');
  const [picker, setPicker] = useState<FilterName | null>(null);
  const [postStatus, setPostStatus] = useState('All');
  const [postPlatform, setPostPlatform] = useState('All');
  const [selected, setSelected] = useState<string[]>([]);
  const [postItems, setPostItems] = useState<PostItem[]>([]);
  useEffect(() => {
    if (!businessId) return;
    let live = true;
    void (async () => {
      const [media, posts] = await Promise.allSettled([
        libraryApi.media(businessId),
        libraryApi.posts(businessId),
      ]);
      if (!live) return;
      if (posts.status === 'fulfilled')
        setPostItems(posts.value.posts.map(p => fromPost(p, '')));
      if (media.status === 'fulfilled') {
        const items = await Promise.all(
          media.value.assets.map(async a => {
            const base = fromAsset(a);
            try {
              const { url } = await libraryApi.access(businessId, a.id);
              return {
                ...base,
                local: {
                  uri: url,
                  name: base.name,
                  size: a.byte_size,
                  type: a.mime_type,
                },
              };
            } catch {
              return base;
            }
          }),
        );
        if (live) setAssets(items);
      } else
        toast.error(
          'Could not load your media',
          media.reason instanceof Error ? media.reason.message : undefined,
        );
    })();
    return () => {
      live = false;
    };
  }, [businessId, setAssets]);
  const [activePost, setActivePost] = useState<PostItem | null>(null);

  const filteredAssets = useMemo(
    () =>
      assets.filter(asset => {
        const matchesQuery = `${asset.name} ${asset.source}`
          .toLowerCase()
          .includes(query.toLowerCase());
        const matchesSource =
          sourceFilter === 'All sources' || sourceFilter === asset.source;
        const matchesMedia =
          mediaFilter === 'All media' ||
          (mediaFilter === 'Images'
            ? !asset.video && !asset.audio
            : mediaFilter === 'Videos'
            ? !!asset.video
            : !!asset.audio);
        return matchesQuery && matchesSource && matchesMedia;
      }),
    [assets, mediaFilter, query, sourceFilter],
  );
  const filteredPosts = useMemo(
    () =>
      postItems.filter(
        post =>
          (postStatus === 'All' || post.status === postStatus) &&
          (postPlatform === 'All' || post.platforms.includes(postPlatform)) &&
          `${post.title} ${post.brand} ${post.copy}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [postItems, postPlatform, postStatus, query],
  );

  if (area === 'Products & services') {
    return (
      <ProductsScreen
        businessId={businessId}
        startAddingProduct={openProductEditor}
        navTab={navTab}
        name={name}
        onOpenBusiness={onOpenBusiness}
        onSelectTab={onSelectTab}
        onOpenStudio={onOpenStudio}
        onArea={next => setArea(next)}
      />
    );
  }

  async function uploadMedia() {
    try {
      const file = await pickLibraryMedia();
      if (!file) return;
      setQuery('');
      setMediaFilter('All media');
      setSourceFilter('All sources');
      if (!businessId) return;
      const saved = await libraryApi.upload(businessId, {
        uri: file.uri,
        name: file.name,
        type: file.type,
      });
      setAssets(old => [
        { ...fromAsset(saved), local: file, name: file.name },
        ...old,
      ]);
      toast.success('Uploaded to your library');
    } catch (error) {
      notify(
        'Could not upload media',
        error instanceof Error
          ? error.message
          : 'Choose an image, video, or audio file under 50 MB.',
      );
    }
  }

  const dateOptions = ['Last 7 days', 'Last 30 days', 'All time'];
  const options =
    picker === 'Date'
      ? dateOptions
      : picker === 'Source'
      ? ['All sources', 'Uploaded', 'AI generated']
      : ['All media', 'Images', 'Videos', 'Audio'];
  function chooseOption(value: string) {
    if (picker === 'Date') setDateFilter(value);
    if (picker === 'Source') setSourceFilter(value);
    if (picker === 'Media') setMediaFilter(value);
    setPicker(null);
  }

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <WorkspaceHeader name={name} onOpenBusiness={onOpenBusiness} />
      {activePost ? (
        <PostDetails
          post={activePost}
          onBack={() => setActivePost(null)}
          onOpenStudio={onOpenStudio}
        />
      ) : (
        <>
          <ScrollView
            contentContainerStyle={s.content}
            showsVerticalScrollIndicator={false}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.areaTabs}
            >
              {(
                [
                  'Media library',
                  'Post catalogue',
                  'Products & services',
                ] as Area[]
              ).map(label => (
                <Pressable
                  key={label}
                  onPress={() => {
                    setArea(label);
                    setQuery('');
                    setSelected([]);
                  }}
                  style={s.areaTab}
                >
                  <Text style={[s.areaText, area === label && s.areaActive]}>
                    {label}
                  </Text>
                  {area === label && <View style={s.areaUnderline} />}
                </Pressable>
              ))}
            </ScrollView>
            {area === 'Media library' ? (
              <>
                <Text style={s.eyebrow}>CONTENT &amp; ASSET</Text>
                <Text style={s.title}>Media Library</Text>
                <Text style={s.lead}>
                  Every image, video and audio file in one place. Upload, browse
                  and reuse your assets in Jujo AI.
                </Text>
                <View style={s.actionRow}>
                  <ActionButton
                    label="Open Jujo AI"
                    outline
                    onPress={() => onOpenStudio()}
                    icon="ai"
                  />
                  <ActionButton
                    label="Upload media"
                    onPress={uploadMedia}
                    icon="image"
                  />
                </View>
                <View style={s.dateRow}>
                  <Text style={s.filterBy}>Filter by:</Text>
                  <Chip value={dateFilter} onPress={() => setPicker('Date')} />
                </View>
                <View style={s.statsGrid}>
                  <Metric
                    title="Assets"
                    value={String(assets.length)}
                    note="Saved in the library"
                    icon="picture"
                  />
                  <Metric
                    title="Images"
                    value={String(
                      assets.filter(x => !x.video && !x.audio).length,
                    )}
                    note="In loaded results"
                    icon="picture"
                  />
                  <Metric
                    title="Videos & Audio"
                    value={`${assets.filter(x => x.video).length} / ${
                      assets.filter(x => x.audio).length
                    }`}
                    note="Videos · Audio"
                    icon="video"
                  />
                  <Metric
                    title="Storage size"
                    value={`${(
                      assets.reduce(
                        (bytes, asset) => bytes + (asset.local?.size ?? 0),
                        0,
                      ) / 1_000_000
                    ).toFixed(2)} / 500 MB`}
                    note=""
                    icon="storage"
                  />
                </View>
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  placeholder="Search loaded assets"
                  onFilter={() => setPicker('Media')}
                />
                <View style={s.chipRow}>
                  <Chip
                    value={`Media: ${mediaFilter}`}
                    onPress={() => setPicker('Media')}
                  />
                  <Chip
                    value={`Source: ${sourceFilter}`}
                    onPress={() => setPicker('Source')}
                  />
                </View>
                {filteredAssets.length ? (
                  <View style={s.assetGrid}>
                    {filteredAssets.map(asset => (
                      <AssetCard
                        key={asset.id}
                        asset={asset}
                        onUse={() => onOpenStudio(asset)}
                      />
                    ))}
                  </View>
                ) : (
                  <EmptyPanel
                    title="No preview available"
                    message="Recently loaded assets will appear here"
                  />
                )}
              </>
            ) : area === 'Post catalogue' ? (
              <>
                <Text style={s.eyebrow}>CONTENT MANAGEMENT</Text>
                <Text style={s.title}>Post Catalogue</Text>
                <Text style={s.lead}>
                  Tell JUJO what to make and where it should go.
                </Text>
                <Pressable
                  onPress={() => onOpenStudio()}
                  style={s.createButton}
                >
                  <Image
                    source={require('../../assets/icons/create.png')}
                    style={s.addButtonIcon}
                    resizeMode="contain"
                  />
                  <Text style={s.actionText}>Generate new post</Text>
                </Pressable>
                <View style={s.selectBanner}>
                  <Text style={s.selectLabel}>
                    {selected.length > 0
                      ? `${selected.length} posts selected`
                      : 'Select post to work with'}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setSelected(
                        selected.length === postItems.length
                          ? []
                          : postItems.map(post => post.id),
                      )
                    }
                    style={s.selectAllButton}
                  >
                    <Text style={s.link}>
                      {selected.length === postItems.length
                        ? 'Clear all'
                        : 'Select all'}
                    </Text>
                  </Pressable>
                </View>
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  placeholder="Search loaded posts"
                  onFilter={() => setPicker('Source')}
                />
                <View style={s.chipRow}>
                  <Chip
                    value={`Status: ${postStatus}`}
                    onPress={() =>
                      setPostStatus(
                        postStatus === 'All'
                          ? 'Published'
                          : postStatus === 'Published'
                          ? 'Draft'
                          : 'All',
                      )
                    }
                  />
                  <Chip
                    value={`Platform: ${postPlatform}`}
                    onPress={() =>
                      setPostPlatform(
                        postPlatform === 'All'
                          ? 'Instagram'
                          : postPlatform === 'Instagram'
                          ? 'Facebook'
                          : 'All',
                      )
                    }
                  />
                </View>
                {filteredPosts.map(post => (
                  <PostCard
                    key={post.id}
                    post={post}
                    selected={selected.includes(post.id)}
                    onToggle={() =>
                      setSelected(old =>
                        old.includes(post.id)
                          ? old.filter(id => id !== post.id)
                          : [...old, post.id],
                      )
                    }
                    onOpen={() => setActivePost(post)}
                  />
                ))}
                {!filteredPosts.length && (
                  <EmptyPanel
                    title="No preview available"
                    message="Recently loaded posts will appear here"
                  />
                )}
                {selected.length > 0 && (
                  <View style={s.bulkBar}>
                    <Text style={s.bulkTitle}>
                      {selected.length} posts selected
                    </Text>
                    <View style={s.bulkActions}>
                      <BulkAction
                        label="Use in studio"
                        onPress={() => onOpenStudio()}
                      />
                      <BulkAction
                        label="Plan campaign"
                        onPress={() => onSelectTab('Campaign')}
                      />
                      <BulkAction
                        label="Analyze selected"
                        onPress={() =>
                          notify(
                            'Analyze selected',
                            'These preview posts have no live performance data yet.',
                          )
                        }
                      />
                      <BulkAction
                        label="Create variation"
                        onPress={() => onOpenStudio()}
                      />
                    </View>
                  </View>
                )}
              </>
            ) : (
              <>
                <Text style={s.eyebrow}>BUSINESS CATALOGUE</Text>
                <Text style={s.title}>Products &amp; services</Text>
                <Text style={s.lead}>
                  Your products and services, ready to reuse in posts and
                  campaigns.
                </Text>
                <Pressable
                  onPress={() =>
                    notify(
                      'Add product',
                      'Product editing will follow the catalogue design.',
                    )
                  }
                  style={s.createButton}
                >
                  <Image
                    source={require('../../assets/icons/create.png')}
                    style={s.addButtonIcon}
                    resizeMode="contain"
                  />
                  <Text style={s.actionText}>Add product</Text>
                </Pressable>
                <View style={s.productList}>
                  <ProductCard
                    title="Ankara wrap dress"
                    category="Dresses"
                    price="₦22,000"
                    stock="18 in stock"
                    image={require('../../assets/samples/ankara-dress.png')}
                  />
                  <ProductCard
                    title="Everyday canvas tote"
                    category="Accessories"
                    price="₦5,500"
                    stock="24 in stock"
                    image={require('../../assets/samples/canvas-tote.png')}
                  />
                </View>
              </>
            )}
          </ScrollView>
          <BottomNavigation selected={navTab} onSelect={onSelectTab} />
        </>
      )}
      <Modal
        transparent
        visible={picker !== null}
        animationType="fade"
        onRequestClose={() => setPicker(null)}
      >
        <Pressable style={s.modalBackdrop} onPress={() => setPicker(null)}>
          <SwipeSheet onClose={() => setPicker(null)}>
            <View style={s.filterSheet}>
              <View style={s.sheetHeader}>
                <Text style={s.sheetTitle}>
                  Choose{' '}
                  {picker === 'Date'
                    ? 'date range'
                    : picker === 'Source'
                    ? 'source'
                    : 'media type'}
                </Text>
                <Pressable onPress={() => setPicker(null)}>
                  <Icon name="close" size={22} />
                </Pressable>
              </View>
              {options.map(option => (
                <Pressable
                  key={option}
                  onPress={() => chooseOption(option)}
                  style={s.optionRow}
                >
                  <Text style={s.optionText}>{option}</Text>
                  {(option === dateFilter ||
                    option === sourceFilter ||
                    option === mediaFilter) && (
                    <Icon
                      name="check"
                      size={18}
                      color={colors.workspaceGreen}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          </SwipeSheet>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function ActionButton({
  label,
  onPress,
  outline,
  icon,
}: {
  label: string;
  onPress: () => void;
  outline?: boolean;
  icon: 'ai' | 'image';
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.actionButton, outline && s.actionOutline]}
    >
      <Image
        source={
          icon === 'ai'
            ? require('../../assets/figma/ai.png')
            : require('../../assets/figma/image.png')
        }
        style={[
          s.actionIconImage,
          icon === 'image' &&
            (outline ? s.actionIconOutline : s.actionIconFilled),
        ]}
        resizeMode="contain"
      />
      <Text style={[s.actionText, outline && s.link]}>{label}</Text>
    </Pressable>
  );
}
function Chip({ value, onPress }: { value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.chip}>
      <Text numberOfLines={1} style={s.chipText}>
        {value}
      </Text>
      <Icon name="down" size={15} color={colors.ink} />
    </Pressable>
  );
}
function Metric({
  title,
  value,
  note,
  icon,
  trend,
}: {
  title: string;
  value: string;
  note: string;
  icon: string;
  trend?: string;
}) {
  return (
    <View style={s.metric}>
      <View style={s.metricHead}>
        <Text style={s.metricTitle}>{title}</Text>
        {icon === 'external' || icon === 'chart' || icon === 'edit' ? (
          <Icon
            name={icon === 'chart' ? 'lineChart' : icon}
            size={19}
            color={colors.ink}
          />
        ) : (
          <Image
            source={
              icon === 'picture'
                ? require('../../assets/figma/image.png')
                : icon === 'video'
                ? require('../../assets/figma/play.png')
                : icon === 'schedule'
                ? require('../../assets/figma/clock.png')
                : require('../../assets/figma/box.png')
            }
            style={s.metricImage}
            resizeMode="contain"
          />
        )}
      </View>
      <Text style={s.metricValue}>{value}</Text>
      {note ? (
        <View style={s.metricFoot}>
          {trend && (
            <View style={s.metricTrend}>
              <Icon name="external" size={11} color={colors.workspaceGreen} />
              <Text style={s.metricTrendText}>{trend}</Text>
            </View>
          )}
          <Text style={[s.metricNote, { flexShrink: 1 }]}>{note}</Text>
        </View>
      ) : (
        <View style={s.storageTrack}>
          <View style={s.storageFill} />
        </View>
      )}
    </View>
  );
}
function SearchBar({
  value,
  onChange,
  placeholder,
  onFilter,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  onFilter: () => void;
}) {
  return (
    <View style={s.searchRow}>
      <View style={s.searchInputWrap}>
        <Icon name="search" size={19} color="#87919F" />
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#87919F"
          style={s.searchInput}
        />
      </View>
      <Pressable style={s.filterButton} onPress={onFilter}>
        <Image
          source={require('../../assets/figma/filter.png')}
          style={s.filterIcon}
          resizeMode="contain"
        />
      </Pressable>
    </View>
  );
}
function AssetCard({ asset, onUse }: { asset: MediaItem; onUse: () => void }) {
  return (
    <View style={s.assetCard}>
      <View style={s.assetThumbnail}>
        {asset.audio ? (
          <View
            style={[
              s.assetImage,
              {
                backgroundColor: '#E9F5EC',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              },
            ]}
          >
            <Icon name="headset" size={28} color={colors.workspaceGreen} />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: colors.workspaceGreen,
                letterSpacing: 0.6,
              }}
            >
              AUDIO
            </Text>
          </View>
        ) : (
          <Image
            source={asset.local ? { uri: asset.local.uri } : asset.image}
            style={s.assetImage}
            resizeMode="cover"
          />
        )}
      </View>
      <View style={s.assetMeta}>
        <Text style={s.assetSource}>{asset.source}</Text>
        <Image
          source={
            asset.video
              ? require('../../assets/figma/play.png')
              : require('../../assets/figma/image.png')
          }
          style={s.assetTypeIcon}
          resizeMode="contain"
        />
      </View>
      <Text style={s.assetTitle} numberOfLines={1}>
        {asset.name}
      </Text>
      <Text style={[s.metricNote, s.assetNote]} numberOfLines={1}>
        {asset.local
          ? `${(asset.local.size / 1_000_000).toFixed(2)} MB · `
          : ''}
        {asset.date}
      </Text>
      <Pressable onPress={onUse} style={s.assetStudioLink}>
        <Text style={s.assetStudioText}>Use in studio</Text>
        <Icon name="external" size={12} color={colors.workspaceGreen} />
      </Pressable>
    </View>
  );
}
function EmptyPanel({ title, message }: { title: string; message: string }) {
  return (
    <View style={s.emptyPanel}>
      <Image
        source={require('../../assets/motions/jujo-empty-stall.gif')}
        style={s.emptyImage}
        resizeMode="contain"
      />
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyText}>{message}</Text>
    </View>
  );
}
function SocialMarks({ platforms }: { platforms: string[] }) {
  return (
    <View style={s.socialMarks}>
      {platforms
        .map(platform => (
          <Image
            key={platform}
            source={
              platform === 'Instagram'
                ? require('../../assets/social/instagram.png')
                : platform === 'Facebook'
                ? require('../../assets/social/facebook.png')
                : null
            }
            style={s.socialIcon}
          />
        ))
        .filter(Boolean)}
      {platforms.includes('TikTok') && <Text style={s.tiktokMark}>♪</Text>}
      {platforms.includes('X') && <Text style={s.xMark}>𝕏</Text>}
    </View>
  );
}
function PostCard({
  post,
  selected,
  onToggle,
  onOpen,
}: {
  post: PostItem;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  return (
    <Pressable
      onPress={onOpen}
      onLongPress={onToggle}
      style={[s.postCard, selected && s.postSelected]}
    >
      <View style={s.postTop}>
        <View style={s.postBadges}>
          <Text
            style={[
              s.statusBadge,
              post.status === 'Scheduled' && s.badgeScheduled,
              post.status === 'Draft' && s.badgeDraft,
            ]}
          >
            {post.status}
          </Text>
          <SocialMarks platforms={post.platforms} />
        </View>
        <Pressable
          onPress={onToggle}
          style={[s.selectBox, selected && s.selectBoxOn]}
        >
          <Text style={s.checkMark}>{selected ? '✓' : ''}</Text>
        </Pressable>
      </View>
      <Text style={s.postTitle}>{post.title}</Text>
      <Text style={s.postBrand}>{post.brand}</Text>
      <Text style={s.postHook}>{post.hook}</Text>
      <Text style={s.postCopy}>{post.copy}</Text>
      <View style={s.postFooter}>
        <Text style={s.postDate}>{post.date}</Text>
        <Pressable onPress={onOpen}>
          <Text style={s.assetLink}>Review ↗</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}
function BulkAction({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.bulkAction}>
      <Image
        source={
          label === 'Use in studio'
            ? require('../../assets/figma/ai.png')
            : label === 'Plan campaign'
            ? require('../../assets/figma/elements.png')
            : label === 'Analyze selected'
            ? require('../../assets/figma/dashboard-speed-01.png')
            : require('../../assets/figma/image.png')
        }
        style={s.bulkIconImage}
        resizeMode="contain"
      />
      <Text style={s.bulkActionText}>{label}</Text>
    </Pressable>
  );
}
function ProductCard({
  title,
  category,
  price,
  stock,
  image,
}: {
  title: string;
  category: string;
  price: string;
  stock: string;
  image: number;
}) {
  return (
    <View style={s.productCard}>
      <Image source={image} style={s.productImage} resizeMode="cover" />
      <View style={s.productDetails}>
        <Text style={s.postTitle}>{title}</Text>
        <Text style={s.metricNote}>{category}</Text>
        <Text style={s.productPrice}>{price}</Text>
        <Text style={s.postBrand}>{stock}</Text>
      </View>
    </View>
  );
}
function PostDetails({
  post,
  onBack,
  onOpenStudio,
}: {
  post: PostItem;
  onBack: () => void;
  onOpenStudio: () => void;
}) {
  return (
    <>
      <View style={s.detailHeader}>
        <Pressable onPress={onBack} style={s.backCircle}>
          <Icon name="back" size={20} />
        </Pressable>
        <Text style={s.detailHeaderTitle}>Post details</Text>
        <Pressable
          onPress={() =>
            notify(
              'Post options',
              'More post actions will be available when publishing is connected.',
            )
          }
          style={s.backCircle}
        >
          <Text style={s.moreDots}>•••</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.detailContent}>
        <Text style={s.detailTitle}>{post.title}</Text>
        <View style={s.detailStatus}>
          <Text
            style={[
              s.statusBadge,
              post.status === 'Scheduled' && s.badgeScheduled,
              post.status === 'Draft' && s.badgeDraft,
            ]}
          >
            {post.status}
          </Text>
          <Text style={s.postDate}>{post.date}</Text>
        </View>
        <View style={s.detailCard}>
          <Text style={s.detailSectionTitle}>Post content</Text>
          <Text style={s.detailCopy}>
            {post.hook}
            {'\n\n'}
            {post.copy}
            {'\n\n'}Fresh design. Comfortable fit. Built for the streets.
            {'\n\n'}Price: ₦30,000{'\n'}Order now → https://wa.me/2349065979408
            {'\n\n'}Akure | Lagos | Port Harcourt{'\n\n'}#CoolerWears
            #NewCollection #CropJersey #NaijaFashion #FashionNG
          </Text>
        </View>
        <View style={s.detailCard}>
          <Text style={s.detailSectionTitle}>Post performance</Text>
          {post.platforms
            .filter(p => p === 'Facebook' || p === 'Instagram')
            .map(platform => (
              <View key={platform} style={s.performanceBlock}>
                <View style={s.performanceHead}>
                  <SocialMarks platforms={[platform]} />
                  <Text style={s.performanceName}>{platform}</Text>
                </View>
                <Text style={s.metricNote}>
                  Last collected 08/11/2026, 15:04:21
                </Text>
                <View style={s.performanceGrid}>
                  {[
                    'Likes',
                    'Views',
                    'Shares',
                    'Saves',
                    'Reach',
                    'Engagement',
                    'Comment',
                  ].map(label => (
                    <View key={label} style={s.performanceMetric}>
                      <Text style={s.performanceZero}>0</Text>
                      <Text style={s.metricNote}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
        </View>
      </ScrollView>
      <View style={s.detailActions}>
        <Pressable
          onPress={() => onOpenStudio()}
          style={[s.detailActionButton, s.actionOutline]}
        >
          <Image
            source={require('../../assets/icons/create.png')}
            style={s.addOutlineIcon}
            resizeMode="contain"
          />
          <Text style={s.link}>Create variation</Text>
        </Pressable>
        <Pressable onPress={() => onOpenStudio()} style={s.detailActionButton}>
          <Text style={s.actionText}>Use in studio</Text>
        </Pressable>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  content: { paddingHorizontal: 16, paddingBottom: 24 },
  areaTabs: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 16,
  },
  areaTab: { alignItems: 'center', paddingBottom: 10 },
  areaText: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  areaActive: { color: colors.workspaceGreen, fontWeight: '700' },
  areaUnderline: {
    height: 2,
    alignSelf: 'stretch',
    backgroundColor: colors.workspaceGreen,
    marginTop: 9,
  },
  eyebrow: {
    color: colors.workspaceGreen,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  title: {
    color: colors.forest,
    fontSize: 28,
    lineHeight: 33,
    fontWeight: '700',
    marginTop: 4,
  },
  lead: {
    color: colors.workspaceMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 5,
    marginBottom: 16,
  },
  actionRow: { flexDirection: 'row', gap: 9, marginBottom: 16 },
  actionButton: {
    minHeight: 48,
    flex: 1,
    borderRadius: 10,
    backgroundColor: colors.workspaceGreen,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  actionOutline: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
  },
  actionText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  actionIconImage: { width: 20, height: 20 },
  addButtonIcon: { width: 22, height: 22 },
  addOutlineIcon: { width: 21, height: 21, tintColor: colors.workspaceGreen },
  actionIconOutline: { tintColor: colors.workspaceGreen },
  actionIconFilled: { tintColor: colors.white },
  link: { color: colors.workspaceGreen, fontWeight: '600' },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    marginBottom: 13,
  },
  filterBy: { color: colors.muted, fontSize: 13 },
  chip: {
    minHeight: 38,
    maxWidth: 200,
    borderWidth: 1,
    borderColor: '#D1D8E0',
    borderRadius: 22,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chipText: { color: colors.ink, fontSize: 12, flexShrink: 1 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 14,
  },
  metric: {
    width: '48.5%',
    minHeight: 116,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E0EAE3',
    backgroundColor: colors.white,
    padding: 14,
    justifyContent: 'space-between',
    shadowColor: '#193324',
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  metricHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricTitle: { color: colors.muted, fontSize: 14, flexShrink: 1 },
  metricIcon: { color: '#263144', fontSize: 18 },
  metricImage: { width: 18, height: 18, tintColor: colors.icon },
  assetTypeIcon: { width: 16, height: 16, tintColor: colors.icon },
  filterIcon: { width: 19, height: 19 },
  metricValue: { color: colors.ink, fontSize: 26, fontWeight: '700' },
  metricFoot: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  metricTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.workspaceMint,
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  metricTrendText: {
    color: colors.workspaceGreen,
    fontSize: 12,
    fontWeight: '600',
  },
  metricNote: { color: colors.workspaceMuted, fontSize: 11, lineHeight: 16 },
  storageTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: '#E4E9ED',
    overflow: 'hidden',
  },
  storageFill: {
    width: '14%',
    height: 6,
    borderRadius: 4,
    backgroundColor: colors.workspaceGreen,
  },
  searchRow: { flexDirection: 'row', gap: 9, marginBottom: 12 },
  searchInputWrap: {
    flex: 1,
    height: 44,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#D1D8E0',
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    paddingVertical: 0,
    color: colors.ink,
    fontSize: 14,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#D1D8E0',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterGlyph: { fontSize: 22, color: colors.ink },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  assetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    rowGap: 10,
  },
  assetCard: {
    width: '48.8%',
    borderRadius: 13,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingBottom: 10,
    marginBottom: 1,
  },
  assetThumbnail: {
    aspectRatio: 1.38,
    alignSelf: 'stretch',
    overflow: 'hidden',
    backgroundColor: colors.subtle,
  },
  assetImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  assetNote: { paddingHorizontal: 9, marginTop: 3 },
  assetMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingTop: 7,
  },
  assetSource: { color: colors.workspaceGreen, fontSize: 11 },
  assetTitle: {
    color: colors.ink,
    fontWeight: '600',
    fontSize: 12,
    paddingHorizontal: 9,
    paddingTop: 2,
  },
  assetStudioLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingTop: 5,
  },
  assetStudioText: {
    color: colors.workspaceGreen,
    fontSize: 12,
    fontWeight: '600',
  },
  assetLink: {
    color: colors.workspaceGreen,
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 9,
    paddingTop: 5,
  },
  emptyPanel: {
    minHeight: 300,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    marginTop: 4,
  },
  emptyImage: { width: 130, height: 130 },
  emptyTitle: {
    color: '#183128',
    fontWeight: '700',
    fontSize: 15,
    marginTop: 7,
  },
  emptyText: {
    color: colors.workspaceMuted,
    textAlign: 'center',
    fontSize: 13,
    marginTop: 3,
  },
  createButton: {
    minHeight: 50,
    backgroundColor: colors.workspaceGreen,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 15,
  },
  selectBanner: {
    borderRadius: 12,
    backgroundColor: '#E5F0E8',
    paddingHorizontal: 14,
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  selectLabel: { color: colors.workspaceMuted, fontSize: 14 },
  selectAllButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
    borderRadius: 9,
    backgroundColor: colors.white,
  },
  postCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 13,
    marginBottom: 12,
  },
  postSelected: {
    borderColor: colors.workspaceGreen,
    backgroundColor: '#EAF8EB',
  },
  postTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  postBadges: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusBadge: {
    overflow: 'hidden',
    borderRadius: 15,
    color: colors.workspaceGreen,
    backgroundColor: '#E7F2E9',
    fontSize: 11,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeScheduled: { color: '#B75B00', backgroundColor: '#FFF0D8' },
  badgeDraft: { color: colors.muted, backgroundColor: '#F0F1F1' },
  socialMarks: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  socialIcon: { width: 18, height: 18, resizeMode: 'contain' },
  tiktokMark: { color: '#111', fontSize: 18, fontWeight: '700' },
  xMark: { fontSize: 16, color: '#111' },
  selectBox: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderColor: '#CCD2D8',
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  selectBoxOn: {
    borderColor: colors.workspaceGreen,
    backgroundColor: colors.workspaceGreen,
  },
  checkMark: { color: colors.white, fontWeight: '700' },
  postTitle: {
    color: colors.ink,
    fontWeight: '700',
    fontSize: 15,
    marginTop: 2,
  },
  postBrand: { color: colors.workspaceMuted, fontSize: 12, marginTop: 4 },
  postHook: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 11,
  },
  postCopy: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  postFooter: {
    borderTopWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 9,
  },
  postDate: { color: colors.workspaceMuted, fontSize: 12 },
  bulkBar: {
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginHorizontal: -16,
    marginBottom: -24,
    padding: 14,
  },
  bulkTitle: {
    fontSize: 16,
    color: colors.ink,
    fontWeight: '700',
    marginBottom: 8,
  },
  bulkActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  bulkAction: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
  },
  bulkIcon: { color: colors.workspaceGreen, fontSize: 17 },
  bulkIconImage: { width: 19, height: 19 },
  bulkActionText: { color: colors.ink, fontSize: 12 },
  productList: { gap: 12 },
  productCard: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  productImage: { width: '100%', height: 180 },
  productDetails: { padding: 14 },
  productPrice: {
    fontSize: 17,
    color: colors.ink,
    fontWeight: '700',
    marginTop: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,25,16,0.42)',
    justifyContent: 'flex-end',
  },
  filterSheet: {
    backgroundColor: colors.white,
    padding: 20,
    paddingBottom: 32,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  optionRow: {
    minHeight: 52,
    borderTopWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionText: { color: colors.ink, fontSize: 15 },
  detailHeader: {
    height: 60,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeaderTitle: {
    flex: 1,
    color: colors.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  moreDots: { color: colors.ink, fontSize: 17 },
  detailContent: { padding: 16, paddingBottom: 20 },
  detailTitle: {
    color: colors.ink,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
    marginBottom: 7,
  },
  detailStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  detailCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    padding: 14,
    marginBottom: 12,
  },
  detailSectionTitle: {
    color: colors.ink,
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 10,
  },
  detailCopy: { color: colors.ink, fontSize: 13, lineHeight: 20 },
  performanceBlock: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 10,
    marginTop: 8,
  },
  performanceHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 6,
  },
  performanceName: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  performanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 8,
  },
  performanceMetric: {
    width: '23%',
    minHeight: 55,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 7,
  },
  performanceZero: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  detailActions: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  detailActionButton: {
    minHeight: 48,
    flex: 1,
    borderRadius: 10,
    backgroundColor: colors.workspaceGreen,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
