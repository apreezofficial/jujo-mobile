import { useState } from 'react';
import {
  Image,
  Modal,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import { InboxScreen } from '../inbox/InboxScreen';
import { CreateScreen } from '../create/CreateScreen';
import { ContentWorkspaceScreen } from '../library/ContentWorkspaceScreen';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from './WorkspaceChrome';

type Tab = WorkspaceTab;
type Sheet = 'navigation' | 'business' | null;
const drawerIcons: Record<string, number> = {
  Catalogue: require('../../assets/icons/catalogue.png'),
  Performance: require('../../assets/icons/performance.png'),
  Campaign: require('../../assets/icons/campaign.png'),
  Customers: require('../../assets/icons/customers.png'),
  Wallet: require('../../assets/icons/wallet.png'),
  Settings: require('../../assets/icons/settings.png'),
};

export function HomeScreen({
  name,
  businessName,
  onAddBusiness,
}: {
  name: string;
  businessName: string;
  onAddBusiness: () => void;
}) {
  const [tab, setTab] = useState<Tab>('Home');
  const [overview, setOverview] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const first = name.trim().split(/\s+/)[0] || 'there';
  function selectTab(next: Tab) {
    setStudioOpen(false);
    if (next === 'More') {
      setTab('Home');
      setSheet('navigation');
      return;
    }
    setTab(next);
    if (next !== 'Home') {
      setOverview(false);
    }
  }
  const unavailable = (label: string) => {
    setSheet(null);
    setTab('Home');
    setOverview(false);
    Alert.alert(
      label,
      'This workspace area is ready for the next screen design.',
    );
  };
  function openBusinessSheet() {
    setTab('Home');
    setSheet('business');
  }
  if (tab === 'Inbox') {
    return (
      <InboxScreen
        name={name}
        onOpenBusiness={openBusinessSheet}
        onSelectTab={selectTab}
      />
    );
  }
  if (tab === 'Create' && studioOpen) {
    return (
      <CreateScreen
        name={name}
        onOpenBusiness={openBusinessSheet}
        onSelectTab={selectTab}
      />
    );
  }
  if (tab === 'Create') {
    return (
      <ContentWorkspaceScreen
        name={name}
        onOpenBusiness={openBusinessSheet}
        onSelectTab={selectTab}
        onOpenStudio={() => setStudioOpen(true)}
      />
    );
  }
  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <WorkspaceHeader name={name} onOpenBusiness={openBusinessSheet} />
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.greeting}>Good afternoon {first},</Text>
        <Text style={s.subheading}>
          {tab === 'Home'
            ? overview
              ? "Here's how your business is doing"
              : "Let's get you properly set up"
            : `Your ${tab.toLowerCase()} workspace`}
        </Text>
        {tab !== 'Home' ? (
          <Section title={tab} subtitle="Your Jujo workspace">
            <Text style={s.muted}>
              This area is ready for the next screen design.
            </Text>
          </Section>
        ) : overview ? (
          <OverviewContent onGettingStarted={() => setOverview(false)} />
        ) : (
          <GettingStartedContent onOverview={() => setOverview(true)} />
        )}
      </ScrollView>
      <BottomNavigation selected={tab} onSelect={selectTab} />
      <Modal
        transparent
        visible={sheet !== null}
        animationType="slide"
        onRequestClose={() => setSheet(null)}
      >
        <Pressable style={s.scrim} onPress={() => setSheet(null)}>
          <Pressable style={s.sheet} onPress={event => event.stopPropagation()}>
            <View style={s.handle} />
            <View style={s.sheetHeading}>
              <Text style={s.sheetTitle}>
                {sheet === 'business' ? 'Business profile' : 'Navigations'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={() => setSheet(null)}
                style={s.close}
              >
                <Icon name="close" size={19} />
              </Pressable>
            </View>
            {sheet === 'business' ? (
              <>
                <Text style={s.sheetHint}>
                  Switch between the businesses you manage on Jujo.
                </Text>
                <BusinessRow
                  initials={initials(name)}
                  title={businessName || `${first}'s business`}
                  subtitle="Business profile · Lagos"
                  selected
                />
                <BusinessRow
                  initials="KK"
                  title="Kemi Kitchen"
                  subtitle="Food & catering · Abuja"
                />
                <Pressable
                  style={s.addBusiness}
                  onPress={() => {
                    setSheet(null);
                    onAddBusiness();
                  }}
                >
                  <Image
                    source={require('../../assets/icons/add-circle.png')}
                    style={s.addIcon}
                    resizeMode="contain"
                  />
                  <Text style={s.addBusinessText}>Add new business</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Pressable
                  style={s.accountRow}
                  onPress={() => setSheet('business')}
                >
                  <View style={s.accountAvatar}>
                    <Text style={s.accountInitial}>{initials(name)}</Text>
                  </View>
                  <View style={s.accountCopy}>
                    <Text style={s.accountName}>{first} · Business</Text>
                    <Text style={s.sheetHint}>Fashion & textiles · Lagos</Text>
                  </View>
                  <Text style={s.chevron}>›</Text>
                </Pressable>
                {(
                  [
                    'Catalogue',
                    'Performance',
                    'Campaign',
                    'Customers',
                    'Wallet',
                    'Settings',
                  ] as const
                ).map(label => (
                  <DrawerItem
                    key={label}
                    icon={drawerIcons[label]}
                    label={label}
                    onPress={() => unavailable(label)}
                  />
                ))}
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function GettingStartedContent({ onOverview }: { onOverview: () => void }) {
  return (
    <>
      <Pressable onPress={onOverview} style={s.goalCard}>
        <View style={s.goalVisual} />
        <Text style={s.goalLabel}>Goal: 100 new customers</Text>
        <Text style={s.goalDay}>Day 1 of 30</Text>
        <Text style={s.goalCopy}>Post completed this week: 1 of 3</Text>
      </Pressable>
      <Section
        title="Setup progress"
        subtitle="AI suggestions, based on demo results"
        trailing="3 / 6 completed"
      >
        <View style={s.progressTrack}>
          <View style={s.progressFill} />
        </View>
        {[
          'Complete your business profile',
          'Connect your social account',
          'Add your first product',
          'Set your brand voice',
          'Upload media to your library',
          'Create your first post',
        ].map((task, i) => (
          <Pressable
            key={task}
            style={s.taskRow}
            onPress={i === 0 ? onOverview : undefined}
          >
            <View style={[s.taskCheck, [0, 2, 4].includes(i) && s.taskDone]}>
              {[0, 2, 4].includes(i) ? (
                <Icon name="check" color={colors.white} size={15} />
              ) : null}
            </View>
            <Text style={[s.taskText, [0, 2, 4].includes(i) && s.taskComplete]}>
              {task}
            </Text>
            {![0, 2, 4].includes(i) && <Text style={s.rowArrow}>›</Text>}
          </Pressable>
        ))}
      </Section>
      <Section
        title="First week schedule"
        subtitle="AI suggestions, based on demo results"
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.horizontalCards}
        >
          {[
            ['Wed 25', 'Tote post', 'Live'],
            ['Today', 'Reply chats', 'Today'],
            ['Fri 27', 'Tote post', 'Approve'],
          ].map(([day, title, status], i) => (
            <View
              key={day}
              style={[s.scheduleCard, i === 1 && s.scheduleToday]}
            >
              <Text style={s.cardDay}>{day}</Text>
              <View style={s.scheduleImage}>
                <Image
                  source={require('../../assets/figma/image.png')}
                  style={s.schedulePlaceholderIcon}
                  resizeMode="contain"
                />
              </View>
              <Text style={s.cardTitle}>{title}</Text>
              <Text style={s.pill}>{status}</Text>
            </View>
          ))}
        </ScrollView>
      </Section>
      <Section
        title="Upcoming events"
        subtitle="Upcoming happenings you should take advantage of"
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.horizontalCards}
        >
          {['Black Friday', 'Small Business Saturday'].map((title, i) => (
            <View key={title} style={s.eventCard}>
              <Image
                source={require('../../assets/figma/elements.png')}
                style={s.eventIcon}
                resizeMode="contain"
              />
              <Text style={s.eventDate}>
                {i ? 'Sat 28, Nov' : 'Fri 27, Nov'}
              </Text>
              <Text style={s.cardTitle}>{title}</Text>
              <Text style={s.muted}>
                A one day post offer, you select the discount.
              </Text>
              <Text style={s.createLink}>＋ CREATE POST</Text>
            </View>
          ))}
        </ScrollView>
      </Section>
      <QuickActions />
    </>
  );
}

function OverviewContent({
  onGettingStarted,
}: {
  onGettingStarted: () => void;
}) {
  return (
    <>
      <View style={s.filterRow}>
        <View style={s.filterByLabel}>
          <Image
            source={require('../../assets/figma/elements.png')}
            style={s.filterIcon}
            resizeMode="contain"
          />
          <Text style={s.muted}>Filter by:</Text>
        </View>
        <Pressable style={s.filter}>
          <Text style={s.filterText}>Last 7 days ⌄</Text>
        </Pressable>
      </View>
      <View style={s.metricGrid}>
        {[
          ['Post created', '24', '↗ +24.0%', 'edit'],
          ['Post published', '18', '↗ +18.5%', 'image'],
          ['Post scheduled', '4', '↗ +32.1%', 'clock'],
          ['Audience reached', '800', '↗ +1.6×', 'users'],
        ].map(([label, value, change, icon]) => (
          <View key={label} style={s.metric}>
            <View style={s.metricHeader}>
              <Text style={s.metricLabel}>{label}</Text>
              <Image
                source={
                  icon === 'edit'
                    ? require('../../assets/figma/edit.png')
                    : icon === 'image'
                    ? require('../../assets/figma/image.png')
                    : icon === 'clock'
                    ? require('../../assets/figma/clock.png')
                    : require('../../assets/figma/users-01.png')
                }
                style={s.metricIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={s.metricValue}>{value}</Text>
            <Text style={s.metricChange}>
              {change} <Text style={s.muted}>vs. Last 7 days</Text>
            </Text>
          </View>
        ))}
      </View>
      <View style={s.wallet}>
        <Text style={s.metricLabel}>Wallet balance</Text>
        <Text style={s.metricValue}>₦24,800</Text>
        <Text style={s.muted}>Last top up October 15</Text>
      </View>
      <QuickActions />
      <Section
        title="Plan and balance"
        subtitle="Your account"
        trailing="Manage ↗"
      >
        <Text style={s.pill}>Growth Plan</Text>
        <Text style={s.metricValue}>1,300</Text>
        <Text style={s.muted}>of 10,000 AI credits · renews Nov 31</Text>
        <View style={s.progressTrack}>
          <View style={s.progressCreditFill} />
        </View>
      </Section>
      <Section
        title="Recent posts"
        subtitle="Content activity"
        trailing="View all ↗"
      >
        {[
          'Adire sneaker collection',
          'Adire wrap discount',
          'Adire handbag launch',
          'Adire accessories sale',
          'Adire seasonal promotion',
        ].map((post, i) => (
          <View key={post} style={s.postRow}>
            <View>
              <Text style={s.postTitle}>{post}</Text>
              <Text style={s.muted}>
                {
                  [
                    '6 November',
                    '4 November',
                    '10 November',
                    '8 November',
                    '15 November',
                  ][i]
                }
              </Text>
            </View>
            <Text style={[s.pill, i === 2 && s.pillAmber, i > 2 && s.pillGray]}>
              {i < 2 ? 'Published' : i === 2 ? 'Scheduled' : 'Draft'}
            </Text>
          </View>
        ))}
      </Section>
      <Pressable onPress={onGettingStarted} style={s.backToSetup}>
        <Text style={s.link}>View setup progress →</Text>
      </Pressable>
    </>
  );
}

function QuickActions() {
  return (
    <Section
      title="Get started with Jujo"
      subtitle="What would you like to do today?"
    >
      {[
        ['Ask Jujo', 'Walk through a business idea', 'bubble'],
        ['Create a post', 'Draft or prepare a social post', 'edit'],
        ['Create a visual', 'Generate an image or video', 'image'],
      ].map(([title, subtitle, icon]) => (
        <Pressable key={title} style={s.quickRow}>
          <View style={s.quickIcon}>
            <Image
              source={
                icon === 'bubble'
                  ? require('../../assets/figma/bubble.png')
                  : icon === 'edit'
                  ? require('../../assets/figma/edit.png')
                  : require('../../assets/figma/image.png')
              }
              style={s.quickActionIcon}
              resizeMode="contain"
            />
          </View>
          <View style={s.flexOne}>
            <Text style={s.quickTitle}>{title}</Text>
            <Text style={s.muted}>{subtitle}</Text>
          </View>
          <Text style={s.rowArrow}>›</Text>
        </Pressable>
      ))}
    </Section>
  );
}
function Section({
  title,
  subtitle,
  trailing,
  children,
}: {
  title: string;
  subtitle?: string;
  trailing?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={s.section}>
      <View style={s.sectionHeader}>
        <View style={s.flexOne}>
          <Text style={s.sectionTitle}>{title}</Text>
          {subtitle && <Text style={s.sectionSub}>{subtitle}</Text>}
        </View>
        {trailing && <Text style={s.trailing}>{trailing}</Text>}
      </View>
      {children}
    </View>
  );
}
function BusinessRow({
  initials: letters,
  title,
  subtitle,
  selected = false,
}: {
  initials: string;
  title: string;
  subtitle: string;
  selected?: boolean;
}) {
  return (
    <Pressable style={[s.businessRow, selected && s.businessSelected]}>
      <View style={s.businessAvatar}>
        <Text style={s.accountInitial}>{letters}</Text>
      </View>
      <View style={s.flexOne}>
        <Text style={s.quickTitle}>{title}</Text>
        <Text style={s.mutedSmall}>{subtitle}</Text>
      </View>
      <View style={[s.radio, selected && s.radioSelected]}>
        {selected && <Icon name="check" color={colors.white} size={14} />}
      </View>
    </Pressable>
  );
}
function DrawerItem({
  icon,
  label,
  onPress,
}: {
  icon: number;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.drawerItem}>
      <Image source={icon} style={s.drawerIcon} resizeMode="contain" />
      <Text style={s.drawerLabel}>{label}</Text>
    </Pressable>
  );
}
function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase() || 'J'
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topbar: {
    height: 68,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 9,
  },
  androidIcon: { width: 22, height: 22 },
  topSpacer: { flex: 1 },
  headerCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#C9D7CE',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: colors.forest },
  content: { padding: 16, paddingBottom: 20, gap: 16 },
  greeting: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '700',
    color: colors.forest,
    marginTop: 2,
  },
  subheading: {
    fontSize: 16,
    color: '#71847A',
    marginTop: -11,
    marginBottom: 1,
  },
  goalCard: {
    backgroundColor: colors.forest,
    borderRadius: 20,
    padding: 16,
    gap: 8,
  },
  goalVisual: {
    height: 108,
    borderRadius: 16,
    backgroundColor: '#105C32',
    marginBottom: 7,
  },
  goalLabel: { fontSize: 15, color: '#2BCC7A' },
  goalDay: { fontSize: 28, fontWeight: '700', color: colors.white },
  goalCopy: { fontSize: 14, color: colors.white },
  section: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: '#193328' },
  sectionSub: { fontSize: 14, lineHeight: 20, color: '#78877F', marginTop: 4 },
  trailing: {
    backgroundColor: colors.mint,
    borderRadius: 18,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    color: colors.primary,
    fontSize: 13,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E5E9ED',
    overflow: 'hidden',
    marginTop: 1,
  },
  progressFill: {
    height: '100%',
    width: '50%',
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  progressCreditFill: {
    height: '100%',
    width: '13%',
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  flexOne: { flex: 1 },
  taskRow: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    gap: 10,
    marginTop: 2,
  },
  taskCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CAD0D5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskDone: { borderColor: colors.primary, backgroundColor: colors.primary },
  taskText: { flex: 1, fontSize: 14, color: colors.ink },
  taskComplete: { textDecorationLine: 'line-through' },
  rowArrow: { fontSize: 23, color: colors.muted, marginHorizontal: 3 },
  horizontalCards: { gap: 10, paddingRight: 4 },
  scheduleCard: {
    width: 150,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 11,
    gap: 8,
  },
  scheduleToday: { backgroundColor: colors.mint, borderColor: colors.primary },
  cardDay: { fontSize: 13, color: colors.ink },
  scheduleImage: {
    height: 70,
    backgroundColor: '#E8E2DA',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  schedulePlaceholderIcon: { width: 26, height: 26, tintColor: colors.primary },
  cardTitle: { fontSize: 14, color: colors.ink, fontWeight: '500' },
  pill: {
    alignSelf: 'flex-start',
    fontSize: 12,
    color: colors.primary,
    backgroundColor: colors.mint,
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  eventCard: {
    width: 220,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    padding: 12,
    gap: 7,
  },
  eventIcon: { width: 24, height: 24 },
  eventDate: { fontSize: 13, color: colors.ink },
  muted: { fontSize: 13, lineHeight: 19, color: '#71847A' },
  createLink: { fontSize: 13, color: colors.primary, marginTop: 2 },
  quickRow: {
    minHeight: 70,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionIcon: { width: 21, height: 21 },
  quickTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  bottomNav: {
    height: 80,
    backgroundColor: colors.forest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingBottom: 5,
  },
  navItem: {
    flex: 1,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    gap: 0,
  },
  navActive: { backgroundColor: colors.primary },
  navIcon: { width: 24, height: 24, marginBottom: 2 },
  drawerIcon: { width: 22, height: 22 },
  addIcon: { width: 24, height: 24 },
  navLabel: { fontSize: 14, color: colors.white },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  filterByLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  filterIcon: { width: 16, height: 16 },
  metricIcon: { width: 18, height: 18, tintColor: colors.icon },
  filter: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    backgroundColor: colors.white,
  },
  filterText: { fontSize: 13, color: colors.ink },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  metric: {
    width: '48%',
    flexGrow: 1,
    minHeight: 112,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 13,
    gap: 9,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: { fontSize: 13, color: '#625B57' },
  metricValue: { fontSize: 26, fontWeight: '700', color: colors.forest },
  metricChange: { fontSize: 12, color: colors.primary },
  wallet: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 15,
    gap: 8,
  },
  postRow: {
    minHeight: 63,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  postTitle: { fontSize: 14, color: colors.ink, marginBottom: 4 },
  pillAmber: { backgroundColor: '#FFEBCB', color: '#885500' },
  pillGray: { backgroundColor: '#EDF0EE', color: colors.muted },
  backToSetup: { alignItems: 'center', padding: 8 },
  link: { color: colors.primary, fontSize: 14 },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(2,35,22,0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.forest,
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
    padding: 16,
    paddingBottom: 30,
    minHeight: '55%',
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 4,
    backgroundColor: colors.white,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.white },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHint: {
    fontSize: 13,
    lineHeight: 19,
    color: '#B6C9BE',
    marginBottom: 12,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#244438',
    marginBottom: 5,
  },
  accountAvatar: {
    width: 40,
    height: 40,
    backgroundColor: colors.white,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInitial: { fontSize: 13, fontWeight: '700', color: colors.forest },
  accountCopy: { flex: 1 },
  accountName: { fontSize: 14, fontWeight: '600', color: colors.white },
  chevron: { fontSize: 28, color: colors.white },
  drawerItem: {
    height: 57,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 11,
  },
  drawerLabel: { fontSize: 16, color: colors.white },
  businessRow: {
    minHeight: 62,
    backgroundColor: colors.white,
    borderRadius: 13,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  businessSelected: {
    backgroundColor: colors.mint,
    borderColor: colors.primary,
  },
  businessAvatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mutedSmall: { fontSize: 11, color: '#71847A', marginTop: 2 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CED2D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  addBusiness: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.white,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 2,
  },
  addBusinessText: { fontSize: 14, color: colors.white },
});
