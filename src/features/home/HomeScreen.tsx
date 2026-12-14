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
import { goalsApi, type BusinessGoal } from '../../lib/api/goals';
import { libraryApi } from '../../lib/api/library';
import { aiChatApi, replyText } from '../../lib/api/aiChat';
import { campaignsApi, type CampaignPlan } from '../../lib/api/campaigns';
import { catalogueApi, type Offering } from '../../lib/api/catalogue';
import { CampaignCreate } from '../workspace/CampaignCreate';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import { businessDetail, profileValues } from '../../lib/api/businesses';
import { billingApi } from '../../lib/api/billing';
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
  useEffect(() => {
    let live = true;
    void (async () => {
      const [list, sub] = await Promise.allSettled([
        workspacesApi.list(),
        workspacesApi.subscription(),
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
    setSheet(null);
    setSetupTarget(undefined);
    setStudioAsset(undefined);
    setStudioBrief(undefined);
    setStudioMode(mode);
    setTab('Create');
    setStudioOpen(true);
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
        onSignOut();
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
          onCreatePost={() => openStudio(0)}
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
            setStudioAsset(undefined);
            setStudioMode(brief ? undefined : 0);
            setStudioBrief(brief);
            setTab('Create');
            setStudioOpen(true);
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
            setStudioMode(asset ? undefined : 0);
            setStudioAsset(asset);
            setStudioOpen(true);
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
            ) : overview ? (
              <OverviewContent
                onManage={() => openPage('Wallet', 'Billing & subscription')}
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
                onOverview={() => setOverview(true)}
                onTask={openSetupTask}
                onAction={openQuickAction}
              />
            )}
          </ScrollView>
        </PullToRefresh>
        <BottomNavigation selected={tab} onSelect={selectTab} />
      </SafeAreaView>
    );
  }
  const [homeGoal, setHomeGoal] = useState<BusinessGoal | null>(null);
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
      const [goals, cat, media, posts, socials] = await Promise.allSettled([
        goalsApi.list(selectedId),
        catalogueApi.list(selectedId),
        libraryApi.media(selectedId),
        libraryApi.posts(selectedId),
        connectionsApi.catalog(selectedId),
      ]);
      if (!live) return;
      if (goals.status === 'fulfilled') {
        const active = goals.value.goals.filter(g => g.status === 'active');
        setHomeGoal(active.find(g => g.featured) ?? active[0] ?? null);
      }
      const has = (r: PromiseSettledResult<unknown>, n: (v: never) => number) =>
        r.status === 'fulfilled' && n(r.value as never) > 0;
      setSetupDone([
        profile.values['Business name'] !== undefined || !!businessName,
        has(
          socials,
          (v: { accounts?: unknown[]; total?: number }) =>
            v.total ?? v.accounts?.length ?? 0,
        ),
        has(cat, (v: { total: number }) => v.total),
        false,
        has(media, (v: { assets: unknown[] }) => v.assets.length),
        has(posts, (v: { posts: unknown[] }) => v.posts.length),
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
    const attached = (last.attachments ?? []).map(a => `${a.kind}: ${a.label}`);
    const text = attached.length
      ? `${last.text}\n\nAttached: ${attached.join('; ')}`
      : last.text;
    const reply = await aiChatApi.send(selectedId, chatId.current.id, text);
    return { text: replyText(reply) };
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
      {!hideStudioTab && <FloatingStudio onPress={() => setStudioChat(true)} />}
      <StudioChat
        visible={studioChat}
        firstName={name.trim().split(/\s+/)[0] || 'there'}
        sources={studioSources}
        ask={askJujo}
        onClose={() => setStudioChat(false)}
        onOpenCampaign={() => {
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

function GettingStartedContent({
  goal,
  done,
  onOverview,
  onTask,
  onAction,
}: {
  goal: BusinessGoal | null;
  done: boolean[];
  onOverview: () => void;
  onTask: (index: number) => void;
  onAction: (index: number) => void;
}) {
  return (
    <>
      <Pressable onPress={onOverview} style={s.goalCard}>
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
                : 'Open Grow to add your first goal.'}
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
          accessibilityLabel="Posts completed this week"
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
        subtitle="AI suggestions, based on your business"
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
            <Text style={[s.taskText, [0, 2, 4].includes(i) && s.taskComplete]}>
              {task}
            </Text>
            {![0, 2, 4].includes(i) && <Text style={s.rowArrow}>›</Text>}
          </Pressable>
        ))}
      </Section>
      <Section
        title="First week schedule"
        subtitle="AI suggestions, based on your business"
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
                {i !== 1 && (
                  <Image
                    source={require('../../assets/samples/canvas-tote.png')}
                    style={s.scheduleSample}
                    resizeMode="cover"
                  />
                )}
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
              <View style={s.createLinkRow}>
                <Image
                  source={require('../../assets/icons/create.png')}
                  style={s.createLinkIcon}
                  resizeMode="contain"
                />
                <Text style={s.createLink}>CREATE POST</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </Section>
      <QuickActions onAction={onAction} />
    </>
  );
}

function OverviewContent({
  onGettingStarted,
  onAction,
  onManage,
  onViewPosts,
}: {
  onGettingStarted: () => void;
  onAction: (index: number) => void;
  onManage: () => void;
  onViewPosts: () => void;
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
      <QuickActions onAction={onAction} />
      <Section
        title="Plan and balance"
        subtitle="Your account"
        trailing="Manage ↗"
        onTrailing={onManage}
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
        onTrailing={onViewPosts}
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
