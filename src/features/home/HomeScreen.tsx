import Svg, { Ellipse, Path, Rect } from 'react-native-svg';
import { notify } from '../../components/Toast';
import { WalletWorkspace, initialWallet } from '../workspace/WalletWorkspace';
import {
  GrowWorkspace,
  SettingsWorkspace,
  type WorkspacePage,
  type WorkspaceProfile,
} from '../workspace/WorkspacePages';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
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
import {
  ContentWorkspaceScreen,
  initialAssets,
  type MediaItem,
} from '../library/ContentWorkspaceScreen';
import {
  BottomNavigation,
  WorkspaceHeader,
  greetingNow,
  type WorkspaceTab,
} from './WorkspaceChrome';
import {
  BusinessProfilePage,
  VerifyBusinessPage,
} from '../workspace/BusinessProfile';
import { FloatingStudio } from '../studio/FloatingStudio';
import {
  StudioChat,
  type StudioMessage,
  type StudioSources,
} from '../studio/StudioChat';
import { connectionsApi } from '../../lib/api/connections';
import {
  goalsApi,
  type BusinessGoal,
  type GoalSuggestion,
} from '../../lib/api/goals';
import { libraryApi, type LibraryPost } from '../../lib/api/library';
import { aiChatApi, parseStudioReply } from '../../lib/api/aiChat';
import { campaignsApi, type CampaignPlan } from '../../lib/api/campaigns';
import { catalogueApi, type Offering } from '../../lib/api/catalogue';
import { loadBrand } from '../../lib/api/brand';
import {
  dashboardApi,
  type DashboardAnalyticsReach,
  type DashboardCounts,
  type DashboardPeriod,
} from '../../lib/api/dashboard';
import { CampaignCreate } from '../workspace/CampaignCreate';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import { businessDetail, profileValues } from '../../lib/api/businesses';
import { billingApi, type SubscriptionSummary } from '../../lib/api/billing';
import { CampaignsPage } from '../workspace/CampaignsPage';
import { GrowGoalsPage } from '../workspace/GrowGoalsPage';
import { SupportPage } from '../workspace/SupportPage';
import { PerformancePage } from '../workspace/PerformancePage';
import { CustomersPage } from '../workspace/CustomersPage';
import {
  planFrom,
  workspacesApi,
  type PlanInfo,
  type Workspace,
} from '../../lib/api/workspaces';
import { NavigationSheet, type NavAction } from './NavigationSheet';

type Tab = WorkspaceTab;
type Sheet = 'navigation' | 'business' | null;
const navLabels: Partial<Record<NavAction, string>> & Record<string, string> = {
  support: 'Support',
};
export function HomeScreen({
  name,
  businessName: initialBusinessName,
  onAddBusiness,
  onSignOut,
}: {
  name: string;
  businessName: string;
  onAddBusiness: () => void;
  onSignOut: () => void;
}) {
  const signOutRef = useRef(onSignOut);
  signOutRef.current = onSignOut;
  const [tick, setTick] = useState(0);
  const refreshHome = usePullToRefresh(async () => {
    setTick(n => n + 1);
    await new Promise<void>(resolve => setTimeout(resolve, 1100));
  });
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ownedPlan, setOwnedPlan] = useState<PlanInfo>(null);
  const [subscription, setSubscription] = useState<SubscriptionSummary | null>(
    null,
  );
  useEffect(() => {
    let live = true;
    void (async () => {
      const [list, sub] = await Promise.allSettled([
        workspacesApi.list(),
        billingApi.subscription(),
      ]);
      if (!live) return;
      if (
        list.status === 'rejected' &&
        (list.reason as { status?: number } | null)?.status === 401
      ) {
        signOutRef.current();
        return;
      }
      if (list.status === 'fulfilled') {
        const rows = list.value.businesses ?? [];
        setWorkspaces(rows);
        setSelectedId(current => {
          if (current && rows.some(r => r.id === current)) return current;
          const match =
            rows.find(r => r.name && r.name === initialBusinessName) ??
            rows.find(r => r.is_owner && r.completion_status === 'completed') ??
            rows.find(r => r.available) ??
            rows[0];
          return match?.id ?? null;
        });
      }
      if (sub.status === 'fulfilled') {
        setSubscription(sub.value);
      }
      const fromSub =
        sub.status === 'fulfilled' ? planFrom(sub.value.entitlements) : null;
      if (fromSub) setOwnedPlan(fromSub);
      else if (list.status === 'fulfilled') {
        const owner = list.value.businesses?.find(r => r.is_owner);
        setOwnedPlan(planFrom(owner?.entitlements));
      }
    })();
    return () => {
      live = false;
    };
  }, [initialBusinessName, tick]);
  const selected = workspaces.find(w => w.id === selectedId) ?? null;
  const businessName = selected?.name || initialBusinessName;
  const [tab, setTab] = useState<Tab>('Home');
  const [overview, setOverview] = useState(false);
  const [assets, setAssets] = useState(initialAssets);
  const [studioAsset, setStudioAsset] = useState<MediaItem>();
  const [pageStack, setPageStack] = useState<
    (WorkspacePage | 'Wallet' | 'Performance')[]
  >([]);
  const page = pageStack[pageStack.length - 1];
  const [brand, setBrand] = useState<Record<string, string>>({});
  const [profile, setProfile] = useState<WorkspaceProfile>({ values: {} });
  useEffect(() => {
    if (!selectedId) return;
    let live = true;
    businessDetail(selectedId)
      .then(
        d =>
          live &&
          setProfile(old => ({
            ...old,
            values: { ...old.values, ...profileValues(d) },
          })),
      )
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [selectedId, tick]);
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [studioBrief, setStudioBrief] = useState<string>();
  const [wallet, setWallet] = useState(initialWallet);
  useEffect(() => {
    let live = true;
    void (async () => {
      const [w, tx, cr] = await Promise.allSettled([
        billingApi.wallet(),
        billingApi.transactions(),
        billingApi.credits(),
      ]);
      if (!live) return;
      setWallet(old => ({
        ...old,
        balance:
          w.status === 'fulfilled'
            ? w.value.available_minor / 100
            : old.balance,
        credits: cr.status === 'fulfilled' ? cr.value : old.credits,
        purchased:
          cr.status === 'fulfilled' ? cr.value.purchased : old.purchased,
        entries:
          tx.status === 'fulfilled'
            ? tx.value.items.map(e => {
                const amount = e.delta_minor / 100;
                const label = e.kind.replace(/_/g, ' ');
                return {
                  id: e.id,
                  title:
                    amount >= 0
                      ? 'Added to wallet'
                      : label.charAt(0).toUpperCase() + label.slice(1),
                  kind:
                    amount >= 0 ? ('Top-up' as const) : ('Expense' as const),
                  amount,
                  detail: e.reference,
                  date: new Date(e.created_at),
                };
              })
            : old.entries,
      }));
    })();
    return () => {
      live = false;
    };
  }, [tick]);
  const [pageTab, setPageTab] = useState<string>();
  const [campaignCreate, setCampaignCreate] = useState(false);
  const [studioChat, setStudioChat] = useState(false);
  const studioChatRef = useRef(false);
  studioChatRef.current = studioChat;
  const [studioUnread, setStudioUnread] = useState(0);
  const [studioInitialPrompt, setStudioInitialPrompt] = useState<string>();
  function openStudioChat(prompt?: string) {
    setSheet(null);
    if (prompt !== undefined) setStudioInitialPrompt(prompt);
    setStudioUnread(0);
    setStudioChat(true);
  }
  const [contentNav, setContentNav] = useState<Tab>('Create');
  function openPage(
    next: WorkspacePage | 'Wallet' | 'Performance',
    initialTab?: string,
  ) {
    setSheet(null);
    setPageTab(initialTab);
    setPageStack(old => [...old, next]);
  }
  const [setupTarget, setSetupTarget] = useState<
    | 'socials'
    | 'products'
    | 'brand'
    | 'media'
    | 'post'
    | 'catalogue'
    | 'posts'
    | 'templates'
  >();
  function openSetupTask(index: number) {
    if (index === 0) {
      openPage('Business settings');
      return;
    }
    const targets = ['socials', 'products', 'brand', 'media', 'post'] as const;
    const target = targets[index - 1];
    setSetupTarget(target);
    setStudioAsset(undefined);
    setStudioBrief(undefined);
    setStudioMode(undefined);
    setStudioOpen(target === 'post');
    setTab(target === 'socials' || target === 'brand' ? 'Grow' : 'Create');
  }
  const [studioMode, setStudioMode] = useState<number>();
  function openStudio(mode: number) {
    const prompt =
      mode === 2
        ? 'Help me create a visual or post image for my business.'
        : mode === 0
        ? 'Review my business and tell me the best next step this week.'
        : undefined;
    openStudioChat(prompt);
  }
  function openQuickAction(index: number) {
    if (index === 1) openSetupTask(5);
    else openStudio(index);
  }
  const [studioOpen, setStudioOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  function selectTab(next: Tab) {
    setContentNav('Create');
    if (next === 'More') {
      setSheet('navigation');
      return;
    }
    setSetupTarget(undefined);
    setStudioAsset(undefined);
    setStudioBrief(undefined);
    setStudioMode(undefined);
    setStudioOpen(false);
    setTab(next);
    if (next !== 'Home') setOverview(false);
  }
  const unavailable = (label: string) => {
    setSheet(null);
    notify(label, 'This is coming soon.');
  };
  function handleNav(action: NavAction) {
    switch (action) {
      case 'add-business':
        setSheet(null);
        onAddBusiness();
        return;
      case 'sign-out':
        setSheet(null);
        Alert.alert(
          'Sign out?',
          'Are you sure you want to sign out of Jujo?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Sign out',
              style: 'destructive',
              onPress: () => onSignOut(),
            },
          ],
        );
        return;
      case 'upgrade':
        openPage('Wallet', 'Billing & subscription');
        return;
      case 'wallet':
        openPage('Wallet');
        return;
      case 'billing':
        openPage('Wallet', 'Billing & subscription');
        return;
      case 'performance':
        openPage('Performance');
        return;
      case 'security':
        openPage('Account center', 'Security');
        return;
      case 'preferences':
        openPage('Account center', 'Preference');
        return;
      case 'template':
        setSheet(null);
        setPageStack([]);
        selectTab('Grow');
        setSetupTarget('templates');
        return;
      case 'business-profile':
        openPage('Business profile');
        return;
      case 'user-profile':
        openPage('Account center', 'Profile');
        return;
      case 'team':
        openPage('Team management');
        return;
      case 'registration':
        openPage('Business registration (CAC)');
        return;
      case 'customers':
        openPage('Customers');
        return;
      case 'support':
        openPage('Support');
        return;
      case 'catalogue':
        setSheet(null);
        setPageStack([]);
        selectTab('Create');
        setContentNav('More');
        setSetupTarget('catalogue');
        return;
      case 'grow':
      case 'brand':
      case 'socials':
        setSheet(null);
        setPageStack([]);
        selectTab('Grow');
        setSetupTarget(
          action === 'brand'
            ? 'brand'
            : action === 'socials'
            ? 'socials'
            : undefined,
        );
        return;
      default:
        unavailable(navLabels[action] ?? 'This screen');
    }
  }
  function openBusinessSheet() {
    setSheet('business');
  }
  function renderWorkspace() {
    if (page === 'Wallet')
      return (
        <WalletWorkspace
          businessId={selectedId}
          key={pageTab}
          initialTab={pageTab as 'Billing & subscription' | undefined}
          name={name}
          business={businessName}
          close={() => setPageStack(old => old.slice(0, -1))}
          onBusiness={() => {
            setPageStack([]);
            openBusinessSheet();
          }}
          onTab={next => {
            if (next !== 'More') setPageStack([]);
            selectTab(next);
          }}
          wallet={wallet}
          update={setWallet}
        />
      );
    if (page === 'Business profile')
      return (
        <BusinessProfilePage
          businessName={businessName}
          name={name}
          profile={profile}
          onBack={() => setPageStack(old => old.slice(0, -1))}
          onTab={next => {
            if (next !== 'More') setPageStack([]);
            selectTab(next);
          }}
          onEdit={() => openPage('Business settings')}
          onSwitchPage={key =>
            key === 'brand'
              ? handleNav('brand')
              : key === 'catalogue'
              ? handleNav('catalogue')
              : key === 'customers'
              ? handleNav('customers')
              : handleNav('template')
          }
          onVerify={() => openPage('Business verification')}
          onNotRegistered={() => openPage('Business registration (CAC)')}
        />
      );
    if (page === 'Performance')
      return (
        <PerformancePage
          businessId={selectedId}
          onBack={() => setPageStack(old => old.slice(0, -1))}
          onTab={next => {
            if (next !== 'More') setPageStack([]);
            selectTab(next);
          }}
        />
      );
    if (page === 'Support')
      return (
        <SupportPage
          onBack={() => setPageStack(old => old.slice(0, -1))}
          onTab={next => {
            if (next !== 'More') setPageStack([]);
            selectTab(next);
          }}
        />
      );
    if (page === 'Customers')
      return (
        <CustomersPage
          businessId={selectedId}
          onBack={() => setPageStack(old => old.slice(0, -1))}
          onTab={next => {
            if (next !== 'More') setPageStack([]);
            selectTab(next);
          }}
          onOpenChat={() => {
            setPageStack([]);
            selectTab('Inbox');
          }}
          onSwitchPage={key =>
            key === 'business-profile'
              ? handleNav('business-profile')
              : key === 'template'
              ? handleNav('template')
              : handleNav(key)
          }
        />
      );
    if (page === 'Business verification')
      return (
        <VerifyBusinessPage
          businessName={businessName}
          onBack={() => setPageStack(old => old.slice(0, -1))}
          onTab={next => {
            if (next !== 'More') setPageStack([]);
            selectTab(next);
          }}
          onNotRegistered={() => openPage('Business registration (CAC)')}
        />
      );
    if (page)
      return (
        <SettingsWorkspace
          businessId={selectedId}
          key={`${page}:${pageTab}`}
          page={page}
          initialTab={pageTab}
          name={name}
          businessName={businessName}
          close={() => setPageStack(old => old.slice(0, -1))}
          open={openPage}
          addBusiness={onAddBusiness}
          switchBusiness={() => {
            setPageStack([]);
            openBusinessSheet();
          }}
          profile={profile}
          saveProfile={setProfile}
          prefs={prefs}
          setPrefs={setPrefs}
        />
      );
    if (
      tab === 'Grow' &&
      setupTarget !== 'brand' &&
      setupTarget !== 'socials' &&
      setupTarget !== 'templates'
    )
      return (
        <GrowGoalsPage
          businessId={selectedId}
          onBack={() => selectTab('Home')}
          onTab={selectTab}
          onCreatePost={suggestion =>
            openStudioChat(
              suggestion
                ? `Create a social post for my business based on this goal recommendation: "${suggestion.title}". ${
                    suggestion.description || suggestion.reason || ''
                  }`.trim()
                : 'Draft a social post for my business.',
            )
          }
        />
      );
    if (tab === 'Grow')
      return (
        <GrowWorkspace
          businessId={selectedId}
          focusBrandVoice={setupTarget === 'brand'}
          initialTab={
            setupTarget === 'templates' ? 'Content templates' : 'My brand'
          }
          initialPage={
            setupTarget === 'socials' ? 'Connected socials' : 'Brand workboard'
          }
          name={name}
          onBusiness={openBusinessSheet}
          onTab={selectTab}
          brand={brand}
          setBrand={setBrand}
          onStudio={brief => {
            openStudioChat(
              brief || 'Help me create branded content in Jujo Studio.',
            );
          }}
        />
      );
    if (tab === 'Campaign' && campaignCreate)
      return (
        <CampaignCreate
          businessId={selectedId}
          onClose={() => setCampaignCreate(false)}
          onDone={() => setCampaignCreate(false)}
        />
      );
    if (tab === 'Campaign')
      return (
        <CampaignsPage
          businessId={selectedId}
          name={name}
          onOpenBusiness={openBusinessSheet}
          onTab={selectTab}
          onCreate={() => setCampaignCreate(true)}
        />
      );
    if (tab === 'Inbox') {
      return (
        <InboxScreen
          businessId={selectedId}
          name={name}
          onOpenBusiness={openBusinessSheet}
          onOpenCustomers={() => openPage('Customers')}
          onSelectTab={selectTab}
        />
      );
    }
    if (tab === 'Create' && studioOpen) {
      return (
        <CreateScreen
          businessId={selectedId}
          businessName={businessName}
          studioMode={studioMode}
          onCloseStudio={() => {
            setStudioMode(undefined);
            setStudioOpen(false);
          }}
          startInComposer={setupTarget === 'post'}
          initialAsset={studioAsset}
          initialBrief={studioBrief}
          name={name}
          onOpenBusiness={openBusinessSheet}
          onSelectTab={selectTab}
        />
      );
    }
    if (tab === 'Create') {
      return (
        <ContentWorkspaceScreen
          businessId={selectedId}
          key={setupTarget ?? 'library'}
          openProductEditor={setupTarget === 'products'}
          navTab={contentNav}
          initialArea={
            setupTarget === 'products' || setupTarget === 'catalogue'
              ? 'Products & services'
              : setupTarget === 'posts'
              ? 'Post catalogue'
              : 'Media library'
          }
          name={name}
          onOpenBusiness={openBusinessSheet}
          onSelectTab={selectTab}
          assets={assets}
          setAssets={setAssets}
          onOpenStudio={asset => {
            if (asset && typeof asset === 'object' && 'name' in asset) {
              openStudioChat(`Help me create a post using "${asset.name}".`);
            } else {
              openStudioChat();
            }
          }}
        />
      );
    }
    return (
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
        <StatusBar barStyle="dark-content" />
        <WorkspaceHeader
          name={name}
          onOpenBusiness={openBusinessSheet}
          greeting={tab === 'Home' ? greetingNow() : 'Hello'}
        />
        <PullToRefresh refresh={refreshHome}>
          <ScrollView
            {...refreshHome.scrollProps}
            contentContainerStyle={s.content}
            showsVerticalScrollIndicator={false}
          >
            {tab !== 'Home' ? (
              <Section title={tab} subtitle="Your Jujo workspace">
                <Text style={s.muted}>Coming soon</Text>
              </Section>
            ) : (
              <>
                <View style={s.modeSwitch} accessibilityRole="tablist">
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: !overview }}
                    style={[s.modeTab, !overview && s.modeTabOn]}
                    onPress={() => setOverview(false)}
                  >
                    <Text
                      style={[s.modeTabText, !overview && s.modeTabTextOn]}
                    >
                      Getting started
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: overview }}
                    style={[s.modeTab, overview && s.modeTabOn]}
                    onPress={() => setOverview(true)}
                  >
                    <Text style={[s.modeTabText, overview && s.modeTabTextOn]}>
                      Overview
                    </Text>
                  </Pressable>
                </View>
                {overview ? (
                  <OverviewContent
                    period={dashboardPeriod}
                    onPeriodChange={setDashboardPeriod}
                    counts={dashboardCounts}
                    reach={dashboardReach}
                    wallet={wallet}
                    planName={
                      subscription?.effective_plan_name ??
                      ownedPlan?.name ??
                      'Free'
                    }
                    renewsAt={
                      subscription?.current_period_end ??
                      subscription?.period_end ??
                      null
                    }
                    posts={recentPosts}
                    onManage={() =>
                      openPage('Wallet', 'Billing & subscription')
                    }
                    onViewPosts={() => {
                      selectTab('Create');
                      setSetupTarget('posts');
                    }}
                    onAction={openQuickAction}
                    onGettingStarted={() => setOverview(false)}
                  />
                ) : (
                  <GettingStartedContent
                    goal={homeGoal}
                    done={setupDone}
                    posts={recentPosts}
                    suggestions={dashboardSuggestions}
                    onOpenGoals={() => selectTab('Grow')}
                    onTask={openSetupTask}
                    onAction={openQuickAction}
                    onOpenPost={() => {
                      selectTab('Create');
                      setSetupTarget('posts');
                    }}
                    onCreateFromSuggestion={suggestion => {
                      openStudioChat(
                        `Create a social post for my business based on this recommendation: "${suggestion.title}". ${
                          suggestion.description || suggestion.reason || ''
                        }`.trim(),
                      );
                    }}
                  />
                )}
              </>
            )}
          </ScrollView>
        </PullToRefresh>
        <BottomNavigation selected={tab} onSelect={selectTab} />
      </SafeAreaView>
    );
  }
  const [homeGoal, setHomeGoal] = useState<BusinessGoal | null>(null);
  const [recentPosts, setRecentPosts] = useState<LibraryPost[]>([]);
  const [dashboardSuggestions, setDashboardSuggestions] = useState<
    GoalSuggestion[]
  >([]);
  const [dashboardPeriod, setDashboardPeriod] =
    useState<DashboardPeriod>('last_7d');
  const [dashboardCounts, setDashboardCounts] =
    useState<DashboardCounts | null>(null);
  const [dashboardReach, setDashboardReach] =
    useState<DashboardAnalyticsReach | null>(null);
  const [setupDone, setSetupDone] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  useEffect(() => {
    if (!selectedId) return;
    let live = true;
    void (async () => {
      const [countsRes, reachRes] = await Promise.allSettled([
        dashboardApi.counts(selectedId, dashboardPeriod),
        dashboardApi.reach(selectedId, dashboardPeriod),
      ]);
      if (!live) return;
      if (countsRes.status === 'fulfilled') setDashboardCounts(countsRes.value);
      if (reachRes.status === 'fulfilled') setDashboardReach(reachRes.value);
    })();
    return () => {
      live = false;
    };
  }, [selectedId, dashboardPeriod, tick]);
  useEffect(() => {
    if (!selectedId) return;
    let live = true;
    void (async () => {
      const [goals, cat, media, posts, socials, brandProfile, recs] =
        await Promise.allSettled([
          goalsApi.list(selectedId),
          catalogueApi.list(selectedId),
          libraryApi.media(selectedId),
          libraryApi.posts(selectedId),
          connectionsApi.catalog(selectedId),
          loadBrand(selectedId),
          goalsApi.recommendations(selectedId, 'dashboard'),
        ]);
      if (!live) return;
      if (goals.status === 'fulfilled') {
        const active = goals.value.goals.filter(g => g.status === 'active');
        setHomeGoal(active.find(g => g.featured) ?? active[0] ?? null);
      }
      if (posts.status === 'fulfilled') {
        setRecentPosts(posts.value.posts ?? []);
      }
      if (recs.status === 'fulfilled') {
        setDashboardSuggestions(recs.value.items ?? []);
      }
      const hasSocial =
        socials.status === 'fulfilled' &&
        (socials.value.platforms?.some(p => p.connected) ?? false);
      const hasBrandVoice =
        brandProfile.status === 'fulfilled' &&
        Boolean(
          brandProfile.value.values.Voice ||
            brandProfile.value.values.Tone ||
            brandProfile.value.values['Brand name'],
        );
      setSetupDone([
        profile.values['Business name'] !== undefined || !!businessName,
        hasSocial,
        cat.status === 'fulfilled' && (cat.value.total ?? 0) > 0,
        hasBrandVoice,
        media.status === 'fulfilled' && (media.value.assets?.length ?? 0) > 0,
        posts.status === 'fulfilled' && (posts.value.posts?.length ?? 0) > 0,
      ]);
    })();
    return () => {
      live = false;
    };
  }, [selectedId, businessName, profile.values, tick]);
  const [studioProducts, setStudioProducts] = useState<Offering[]>([]);
  const [studioCampaigns, setStudioCampaigns] = useState<CampaignPlan[]>([]);
  const chatId = useRef<{ business: string; id: string } | null>(null);
  useEffect(() => {
    if (!selectedId || !studioChat) return;
    catalogueApi
      .list(selectedId)
      .then(r => setStudioProducts(r.items))
      .catch(() => undefined);
    campaignsApi
      .list(selectedId)
      .then(r => setStudioCampaigns(r.campaigns))
      .catch(() => undefined);
  }, [selectedId, studioChat]);
  async function askJujo(messages: StudioMessage[]) {
    if (!selectedId) throw new Error('No business selected');
    if (chatId.current?.business !== selectedId) {
      const created = await aiChatApi.create(selectedId);
      chatId.current = { business: selectedId, id: created.id };
    }
    const last = messages[messages.length - 1];
    const offeringIds = (last.attachments ?? [])
      .filter(a => a.kind === 'product')
      .map(a => a.id);
    const assetIds = (last.attachments ?? [])
      .filter(a => a.kind === 'media')
      .map(a => a.id);
    const attached = (last.attachments ?? []).map(a => `${a.kind}: ${a.label}`);
    const text = attached.length
      ? `${last.text || 'Help me with this.'}\n\nAttached: ${attached.join('; ')}`
      : last.text;
    const run = await aiChatApi.send(selectedId, chatId.current.id, text, {
      offeringIds,
      assetIds,
    });
    return parseStudioReply(run);
  }
  const studioSources: StudioSources = {
    media: assets.map(a => ({
      id: a.id,
      kind: 'media' as const,
      label: a.name,
      image: a.local ? { uri: a.local.uri } : a.image,
    })),
    products: studioProducts.map(p => ({
      id: p.id,
      kind: 'product' as const,
      label: p.name,
      sub: p.category ?? '',
    })),
    campaigns: studioCampaigns.map(c => ({
      id: c.id,
      kind: 'campaign' as const,
      label: c.snapshot.name,
      sub: c.status.replace(/_/g, ' '),
    })),
  };
  const hideStudioTab =
    campaignCreate || (tab === 'Create' && studioOpen) || sheet !== null;
  return (
    <View style={s.root}>
      {renderWorkspace()}
      {!hideStudioTab && (
        <FloatingStudio
          unreadCount={studioUnread}
          onPress={() => openStudioChat()}
        />
      )}
      <StudioChat
        visible={studioChat}
        firstName={name.trim().split(/\s+/)[0] || 'there'}
        sources={studioSources}
        initialPrompt={studioInitialPrompt}
        ask={askJujo}
        onNewChat={() => {
          chatId.current = null;
          setStudioInitialPrompt(undefined);
        }}
        onAssistantReply={() => {
          if (!studioChatRef.current) {
            setStudioUnread(n => n + 1);
          }
        }}
        onClose={() => setStudioChat(false)}
        onOpenCampaign={() => {
          setStudioChat(false);
          setPageStack([]);
          setTab('Campaign');
          setCampaignCreate(true);
        }}
      />
      <NavigationSheet
        visible={sheet !== null}
        startExpanded={sheet === 'business'}
        userName={name}
        businessName={businessName}
        planName={ownedPlan?.name ?? 'current'}
        businessCount={workspaces.filter(w => w.is_owner).length}
        businessLimit={ownedPlan?.businesses ?? null}
        businesses={workspaces.map(w => ({
          id: w.id,
          name: w.name || 'Untitled business',
          sub: `${w.is_owner ? 'Owner' : 'Member'} · ${
            w.completion_status === 'completed' ? 'Active' : 'Setup in progress'
          }`,
          selected: w.id === selectedId,
        }))}
        onSwitch={id => {
          setSelectedId(id);
          setPageStack([]);
        }}
        onClose={() => setSheet(null)}
        onAction={handleNav}
      />
    </View>
  );
}

function formatShortDate(iso?: string | null) {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });
}

function formatDelta(current: number, previous: number | null) {
  if (previous === null) return null;
  if (previous === 0) return current > 0 ? `+${current}` : '0%';
  const pct = ((current - previous) / previous) * 100;
  const sign = pct > 0 ? '↗ +' : pct < 0 ? '↘ ' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

function postStatusLabel(status?: string) {
  const s = (status || '').toLowerCase();
  if (s === 'published' || s === 'live') return 'Published';
  if (s === 'scheduled' || s === 'queued') return 'Scheduled';
  if (s === 'failed') return 'Failed';
  return 'Draft';
}

function GettingStartedContent({
  goal,
  done,
  posts,
  suggestions,
  onOpenGoals,
  onTask,
  onAction,
  onOpenPost,
  onCreateFromSuggestion,
}: {
  goal: BusinessGoal | null;
  done: boolean[];
  posts: LibraryPost[];
  suggestions: GoalSuggestion[];
  onOpenGoals: () => void;
  onTask: (index: number) => void;
  onAction: (index: number) => void;
  onOpenPost: () => void;
  onCreateFromSuggestion: (suggestion: GoalSuggestion) => void;
}) {
  return (
    <>
      <Pressable onPress={onOpenGoals} style={s.goalCard}>
        <View style={s.goalContent}>
          <View style={s.goalText}>
            <Text style={s.goalLabel}>
              {goal ? `Goal: ${goal.title}` : 'No goal yet'}
            </Text>
            <Text style={s.goalDay}>
              {goal
                ? `${Math.round(goal.progress_percent)}% done`
                : 'Set a goal'}
            </Text>
            <Text style={s.goalCopy}>
              {goal
                ? `${goal.current_value.toLocaleString(
                    'en-NG',
                  )} of ${goal.target_value.toLocaleString('en-NG')} · ${
                    goal.days_remaining
                  } days left`
                : 'Tap to open Grow and add your first goal.'}
            </Text>
          </View>
          <View
            style={s.goalVisual}
            accessible={false}
            importantForAccessibility="no-hide-descendants"
          >
            <Svg width={92} height={100} viewBox="54 207 118 112">
              <Ellipse
                cx={112.5}
                cy={311}
                rx={53}
                ry={6}
                fill="#022316"
                opacity={0.5}
              />
              <Path
                d="M112 267 C118 250 106 244 112 235"
                stroke="#57D78B"
                strokeWidth={6}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M113 246 C108 225 94 222 84 226 C84 241 97 248 113 246Z"
                fill="#57D78B"
              />
              <Path
                d="M113 239 C114 221 127 208 143 211 C141 228 130 239 113 239Z"
                fill="#A4E7B9"
              />
              <Path
                d="M62 267 H163 L151 303 Q149 309 140 310 H85 Q76 309 74 303Z"
                fill="#D5A27F"
              />
              <Rect
                x={58}
                y={257}
                width={109}
                height={16}
                rx={6}
                fill="#E4BB9E"
              />
              <Ellipse cx={112.5} cy={259} rx={44} ry={4} fill="#443326" />
            </Svg>
          </View>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={goal ? goal.title : 'Goal progress'}
          accessibilityValue={{
            min: 0,
            max: 100,
            now: goal ? goal.progress_percent : 0,
          }}
          style={s.goalTrack}
        >
          <View
            style={[
              s.goalFill,
              {
                width: `${Math.min(
                  Math.max(goal?.progress_percent ?? 0, 0),
                  100,
                )}%`,
              },
            ]}
          />
        </View>
      </Pressable>
      <Section
        title="Setup progress"
        subtitle="Complete these steps to get the most out of Jujo"
        trailing={`${done.filter(Boolean).length} / 6 completed`}
      >
        <View style={s.progressTrack}>
          <View
            style={[
              s.progressFill,
              { width: `${(done.filter(Boolean).length / 6) * 100}%` },
            ]}
          />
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
            onPress={() => onTask(i)}
            accessibilityRole="button"
          >
            <View style={[s.taskCheck, done[i] && s.taskDone]}>
              {done[i] ? (
                <Icon name="check" color={colors.white} size={15} />
              ) : null}
            </View>
            <Text style={[s.taskText, done[i] && s.taskComplete]}>{task}</Text>
            {!done[i] && <Text style={s.rowArrow}>›</Text>}
          </Pressable>
        ))}
      </Section>
      <Section
        title="Content schedule"
        subtitle="Your recent and scheduled posts"
        trailing={posts.length > 0 ? 'View all ↗' : undefined}
        onTrailing={posts.length > 0 ? onOpenPost : undefined}
      >
        {posts.length === 0 ? (
          <Pressable
            style={s.emptyInlineCard}
            onPress={() => onAction(1)}
            accessibilityRole="button"
          >
            <Text style={s.cardTitle}>No posts scheduled yet</Text>
            <Text style={s.muted}>
              Create your first post to start filling your content calendar.
            </Text>
            <Text style={s.createLink}>CREATE POST →</Text>
          </Pressable>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.horizontalCards}
          >
            {posts.slice(0, 6).map(post => {
              const badge = postStatusLabel(post.status);
              return (
                <Pressable
                  key={post.id}
                  onPress={onOpenPost}
                  style={s.scheduleCard}
                  accessibilityRole="button"
                >
                  <Text style={s.cardDay}>
                    {formatShortDate(post.created_at) || 'Recent'}
                  </Text>
                  <Text style={s.cardTitle} numberOfLines={2}>
                    {post.title || 'Untitled post'}
                  </Text>
                  <Text
                    style={[
                      s.pill,
                      badge === 'Scheduled' && s.pillAmber,
                      badge === 'Draft' && s.pillGray,
                    ]}
                  >
                    {badge}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </Section>
      <Section
        title="Recommended for you"
        subtitle="AI suggestions based on your business"
      >
        {suggestions.length === 0 ? (
          <Pressable
            style={s.emptyInlineCard}
            onPress={() => onAction(0)}
            accessibilityRole="button"
          >
            <Text style={s.cardTitle}>Ask Jujo for fresh ideas</Text>
            <Text style={s.muted}>
              No new suggestions right now. Chat with Jujo to plan your next
              post or offer.
            </Text>
            <Text style={s.createLink}>OPEN STUDIO →</Text>
          </Pressable>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.horizontalCards}
          >
            {suggestions.slice(0, 5).map(item => (
              <View key={`${item.goal_id}-${item.code}`} style={s.eventCard}>
                <Text style={s.eventDate} numberOfLines={1}>
                  {item.goal_title || 'SUGGESTION'}
                </Text>
                <Text style={s.cardTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={s.muted} numberOfLines={3}>
                  {item.description}
                </Text>
                <Pressable
                  style={s.createLinkRow}
                  onPress={() => onCreateFromSuggestion(item)}
                  accessibilityRole="button"
                >
                  <Image
                    source={require('../../assets/icons/create.png')}
                    style={s.createLinkIcon}
                    resizeMode="contain"
                  />
                  <Text style={s.createLink}>CREATE POST</Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        )}
      </Section>
      <QuickActions onAction={onAction} />
    </>
  );
}

const PERIOD_OPTIONS: { id: DashboardPeriod; label: string; vs: string }[] = [
  { id: 'last_7d', label: 'Last 7 days', vs: 'vs. prior 7 days' },
  { id: 'last_30d', label: 'Last 30 days', vs: 'vs. prior 30 days' },
  { id: 'all_time', label: 'All time', vs: 'total' },
];

function OverviewContent({
  period,
  onPeriodChange,
  counts,
  reach,
  wallet,
  planName,
  renewsAt,
  posts,
  onGettingStarted,
  onAction,
  onManage,
  onViewPosts,
}: {
  period: DashboardPeriod;
  onPeriodChange: (next: DashboardPeriod) => void;
  counts: DashboardCounts | null;
  reach: DashboardAnalyticsReach | null;
  wallet: {
    balance: number;
    purchased: number;
    entries: { kind: string; date: Date }[];
    credits?: { available: number; subscription: number; purchased: number };
  };
  planName: string;
  renewsAt: string | null;
  posts: LibraryPost[];
  onGettingStarted: () => void;
  onAction: (index: number) => void;
  onManage: () => void;
  onViewPosts: () => void;
}) {
  const activePeriod =
    PERIOD_OPTIONS.find(p => p.id === period) ?? PERIOD_OPTIONS[0];
  const cyclePeriod = () => {
    const idx = PERIOD_OPTIONS.findIndex(p => p.id === period);
    const next = PERIOD_OPTIONS[(idx + 1) % PERIOD_OPTIONS.length];
    onPeriodChange(next.id);
  };
  const createdVal = counts?.created.current ?? posts.length;
  const publishedVal =
    counts?.published.current ??
    posts.filter(p => postStatusLabel(p.status) === 'Published').length;
  const scheduledVal =
    counts?.scheduled.current ??
    posts.filter(p => postStatusLabel(p.status) === 'Scheduled').length;
  const reachVal =
    reach?.reported_views_total ?? reach?.known_interactions_min ?? null;

  const lastTopUp = wallet.entries.find(e => e.kind === 'Top-up');
  const lastTopUpLabel = lastTopUp
    ? `Last top-up ${lastTopUp.date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })}`
    : 'No top-ups yet';

  const availableCredits = wallet.credits?.available ?? wallet.purchased ?? 0;
  const totalCredits = Math.max(
    (wallet.credits?.subscription ?? 0) + (wallet.credits?.purchased ?? 0),
    availableCredits,
    1,
  );
  const creditPercent = Math.min(
    Math.max(Math.round((availableCredits / totalCredits) * 100), 0),
    100,
  );
  const renewDate = formatShortDate(renewsAt);

  const metrics: {
    label: string;
    value: string;
    change: string | null;
    icon: 'edit' | 'image' | 'clock' | 'users';
  }[] = [
    {
      label: 'Posts created',
      value: createdVal.toLocaleString('en-NG'),
      change: counts
        ? formatDelta(counts.created.current, counts.created.previous)
        : null,
      icon: 'edit',
    },
    {
      label: 'Posts published',
      value: publishedVal.toLocaleString('en-NG'),
      change: counts
        ? formatDelta(counts.published.current, counts.published.previous)
        : null,
      icon: 'image',
    },
    {
      label: 'Posts scheduled',
      value: scheduledVal.toLocaleString('en-NG'),
      change: counts
        ? formatDelta(counts.scheduled.current, counts.scheduled.previous)
        : null,
      icon: 'clock',
    },
    {
      label: 'Audience reached',
      value: reachVal !== null ? reachVal.toLocaleString('en-NG') : '—',
      change: null,
      icon: 'users',
    },
  ];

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
        <Pressable
          style={s.filter}
          onPress={cyclePeriod}
          accessibilityRole="button"
          accessibilityLabel={`Period filter: ${activePeriod.label}`}
        >
          <Text style={s.filterText}>{activePeriod.label} ⌄</Text>
        </Pressable>
      </View>
      <View style={s.metricGrid}>
        {metrics.map(item => (
          <View key={item.label} style={s.metric}>
            <View style={s.metricHeader}>
              <Text style={s.metricLabel}>{item.label}</Text>
              <Image
                source={
                  item.icon === 'edit'
                    ? require('../../assets/figma/edit.png')
                    : item.icon === 'image'
                    ? require('../../assets/figma/image.png')
                    : item.icon === 'clock'
                    ? require('../../assets/figma/clock.png')
                    : require('../../assets/figma/users-01.png')
                }
                style={s.metricIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={s.metricValue}>{item.value}</Text>
            <Text style={s.metricChange}>
              {item.change ? (
                <>
                  {item.change} <Text style={s.muted}>{activePeriod.vs}</Text>
                </>
              ) : (
                <Text style={s.muted}>{activePeriod.label}</Text>
              )}
            </Text>
          </View>
        ))}
      </View>
      <Pressable style={s.wallet} onPress={onManage} accessibilityRole="button">
        <Text style={s.metricLabel}>Wallet balance</Text>
        <Text style={s.metricValue}>
          ₦{wallet.balance.toLocaleString('en-NG')}
        </Text>
        <Text style={s.muted}>{lastTopUpLabel}</Text>
      </Pressable>
      <QuickActions onAction={onAction} />
      <Section
        title="Plan and balance"
        subtitle="Your account"
        trailing="Manage ↗"
        onTrailing={onManage}
      >
        <Text style={s.pill}>{planName} Plan</Text>
        <Text style={s.metricValue}>
          {availableCredits.toLocaleString('en-NG')}
        </Text>
        <Text style={s.muted}>
          AI credits available
          {renewDate ? ` · renews ${renewDate}` : ''}
        </Text>
        <View style={s.progressTrack}>
          <View
            style={[s.progressCreditFill, { width: `${creditPercent}%` }]}
          />
        </View>
      </Section>
      <Section
        title="Recent posts"
        subtitle="Content activity"
        trailing="View all ↗"
        onTrailing={onViewPosts}
      >
        {posts.length === 0 ? (
          <Text style={s.muted}>
            No posts yet. Create your first post to see activity here.
          </Text>
        ) : (
          posts.slice(0, 5).map(post => {
            const badge = postStatusLabel(post.status);
            return (
              <Pressable
                key={post.id}
                style={s.postRow}
                onPress={onViewPosts}
                accessibilityRole="button"
              >
                <View style={s.flexOne}>
                  <Text style={s.postTitle} numberOfLines={1}>
                    {post.title || 'Untitled post'}
                  </Text>
                  <Text style={s.muted}>
                    {formatShortDate(post.created_at) || 'Recent'}
                  </Text>
                </View>
                <Text
                  style={[
                    s.pill,
                    badge === 'Scheduled' && s.pillAmber,
                    badge === 'Draft' && s.pillGray,
                  ]}
                >
                  {badge}
                </Text>
              </Pressable>
            );
          })
        )}
      </Section>
      <Pressable onPress={onGettingStarted} style={s.backToSetup}>
        <Text style={s.link}>View setup progress →</Text>
      </Pressable>
    </>
  );
}

function QuickActions({ onAction }: { onAction: (index: number) => void }) {
  return (
    <Section
      title="Get started with Jujo"
      subtitle="What would you like to do today?"
    >
      {[
        ['Ask Jujo', 'Walk through a business idea', 'comment'],
        ['Create a post', 'Draft or prepare a social post', 'brush'],
        ['Create a visual', 'Generate an image or video', 'image'],
      ].map(([title, subtitle, icon], index) => (
        <Pressable
          key={title}
          style={s.quickRow}
          accessibilityRole="button"
          onPress={() => onAction(index)}
        >
          <View style={s.quickIcon}>
            <Image
              source={
                icon === 'comment'
                  ? require('../../assets/figma/comment-01.png')
                  : icon === 'brush'
                  ? require('../../assets/figma/paint-brush-01.png')
                  : require('../../assets/figma/image-02.png')
              }
              style={s.quickActionIcon}
              resizeMode="contain"
            />
          </View>
          <View style={s.flexOne}>
            <Text style={s.quickTitle}>{title}</Text>
            <Text style={s.muted}>{subtitle}</Text>
          </View>
          <Icon name="arrow" size={16} color={colors.muted} />
        </Pressable>
      ))}
    </Section>
  );
}
function Section({
  title,
  subtitle,
  trailing,
  onTrailing,
  children,
}: {
  title: string;
  subtitle?: string;
  trailing?: string;
  onTrailing?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={s.section}>
      <View style={s.sectionHeader}>
        <View style={s.flexOne}>
          <Text style={s.sectionTitle}>{title}</Text>
          {subtitle && <Text style={s.sectionSub}>{subtitle}</Text>}
        </View>
        {trailing && (
          <Pressable
            accessibilityRole={onTrailing ? 'button' : undefined}
            disabled={!onTrailing}
            onPress={onTrailing}
            hitSlop={8}
          >
            <Text style={s.trailing}>{trailing}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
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
  content: { padding: 16, paddingBottom: 48, gap: 16 },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#EAF0EC',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeTabOn: {
    backgroundColor: colors.white,
  },
  modeTabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#5B6E63',
  },
  modeTabTextOn: {
    color: colors.forest,
  },
  emptyInlineCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: '#F8FAF8',
    padding: 14,
    gap: 6,
  },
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
  goalContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalText: { flex: 1, gap: 6 },
  goalVisual: {
    width: 96,
    height: 104,
    borderRadius: 16,
    backgroundColor: '#105C32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: '#20513B',
    marginTop: 4,
  },
  goalFill: {
    width: '33.33%',
    height: 5,
    borderRadius: 3,
    backgroundColor: '#57D78B',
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
  scheduleSample: { width: '100%', height: '100%', borderRadius: 8 },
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
  createLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  createLinkIcon: { width: 16, height: 16, tintColor: colors.primary },
  createLink: { fontSize: 13, color: colors.primary },
  quickRow: {
    minHeight: 70,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: colors.workspaceMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionIcon: { width: 17, height: 17, tintColor: colors.primary },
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
