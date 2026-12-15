import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import { FilterPill } from '../../components/FilterPill';
import { toast } from '../../components/Toast';
import { campaignsApi, type CampaignPlan } from '../../lib/api/campaigns';
import { idempotencyKey } from '../../lib/api/support';
import { Icon } from '../../components/Icon';
import { StatCard } from '../../components/StatCard';
import { colors } from '../../theme';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';
import { Sheet } from '../onboarding/ui';

/*
 * Mobile Campaigns page, mirroring the web Campaign catalogue: totals, filters, campaign cards, a detail sheet and pause.
 * Engagement metrics the API does not return stay out.
 */

type Status = 'Active' | 'In review' | 'Paused' | 'Draft';
type Campaign = {
  id: string;
  plan?: CampaignPlan;
  name: string;
  platforms: string[];
  status: Status;
  budget: number;
  spent: number;
  start: string;
  end: string;
  reach: number;
  clicks: number;
  impressions: number;
};

const statusOf = (s: string): Status =>
  s === 'active_on_meta'
    ? 'Active'
    : s === 'paused_on_meta'
    ? 'Paused'
    : s.startsWith('queued') || s === 'creating_paused'
    ? 'In review'
    : 'Draft';
const fromPlan = (p: CampaignPlan): Campaign => ({
  id: p.id,
  plan: p,
  name: p.snapshot.name,
  platforms: (p.snapshot.placements ?? []).map(x =>
    /insta/i.test(x)
      ? 'Instagram'
      : /face|feed|story|reel/i.test(x)
      ? 'Facebook'
      : x,
  ),
  status: statusOf(p.status),
  budget: p.snapshot.budget_amount_minor / 100,
  spent: Number(p.metrics_summary?.spend ?? 0) || 0,
  start: p.snapshot.starts_at?.slice(0, 10) ?? '',
  end: p.snapshot.ends_at?.slice(0, 10) ?? '',
  reach: p.metrics_summary?.reach ?? 0,
  clicks: p.metrics_summary?.clicks ?? 0,
  impressions: p.metrics_summary?.impressions ?? 0,
});

const statuses: Array<'All' | Status> = [
  'All',
  'Active',
  'In review',
  'Paused',
  'Draft',
];
const platformsAll = ['All', 'Instagram', 'Facebook', 'X'];

const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`;

export function CampaignsPage({
  name,
  onOpenBusiness,
  onTab,
  onCreate,
  businessId,
}: {
  businessId?: string | null;
  name: string;
  onOpenBusiness: () => void;
  onTab: (tab: WorkspaceTab) => void;
  onCreate: () => void;
}) {
  const [items, setItems] = useState<Campaign[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!businessId) return;
    let live = true;
    campaignsApi
      .list(businessId)
      .then(r => live && setItems(r.campaigns.map(fromPlan)))
      .catch(e =>
        toast.error(
          'Could not load campaigns',
          e instanceof Error ? e.message : undefined,
        ),
      )
      .finally(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, [businessId]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'All' | Status>('All');
  const [platform, setPlatform] = useState('All');
  const [pick, setPick] = useState<'status' | 'platform' | null>(null);
  const [open, setOpen] = useState<Campaign | null>(null);
  const [confirm, setConfirm] = useState(false);

  const shown = useMemo(
    () =>
      items.filter(
        c =>
          (!query.trim() ||
            c.name.toLowerCase().includes(query.trim().toLowerCase())) &&
          (status === 'All' || c.status === status) &&
          (platform === 'All' || c.platforms.includes(platform)),
      ),
    [items, query, status, platform],
  );
  const active = items.filter(c => c.status === 'Active').length;
  const spend = items.reduce((sum, c) => sum + c.spent, 0);
  const reach = items.reduce((sum, c) => sum + c.reach, 0);

  const refresh = usePullToRefresh(async () => {
    if (!businessId) return;
    try {
      const r = await campaignsApi.list(businessId);
      setItems(r.campaigns.map(fromPlan));
    } catch (e) {
      toast.error(
        'Could not refresh',
        e instanceof Error ? e.message : undefined,
      );
    }
  });
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <WorkspaceHeader name={name} onOpenBusiness={onOpenBusiness} />
      <PullToRefresh refresh={refresh}>
        <KeyboardFormScroll
          {...refresh.scrollProps}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.eyebrow}>PAID ADVERTISING</Text>
          <Text style={s.h1}>Campaigns</Text>
          <Text style={s.copy}>
            Track every campaign you run on Jujo, and start a new one with the
            studio.
          </Text>
          <Button
            label="Create campaign"
            leadingIcon="plus"
            onPress={onCreate}
          />

          <View style={s.grid}>
            <StatCard
              icon="campaign"
              label="Campaigns created"
              value={String(items.length)}
              note="All time"
            />
            <StatCard
              icon="performance"
              label="Active campaigns"
              value={String(active)}
              note="Running now"
              tone="blue"
            />
            <StatCard
              icon="wallet"
              label="Ad spend"
              value={naira(spend)}
              note="Across your campaigns"
              tone="sand"
            />
            <StatCard
              icon="customers"
              label="People reached"
              value={reach.toLocaleString('en-NG')}
              note="Across your campaigns"
            />
          </View>

          {items.length === 0 ? (
            <View style={s.card}>
              <Text style={s.cardTitle}>No campaign yet</Text>
              <Text style={s.copy}>
                Plan your first campaign in the studio and it will show up here.
              </Text>
              <Button label="Create campaign" icon="arrow" onPress={onCreate} />
            </View>
          ) : (
            <>
              <View style={s.search}>
                <Icon name="search" size={18} color={colors.forest} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search campaigns"
                  placeholderTextColor={colors.muted}
                  style={s.searchInput}
                />
              </View>
              <View style={s.filters}>
                <FilterPill
                  label="Status"
                  value={status}
                  onPress={() => setPick('status')}
                />
                <FilterPill
                  label="Platform"
                  value={platform}
                  onPress={() => setPick('platform')}
                />
              </View>
              {shown.map(c => (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  onPress={() => setOpen(c)}
                  style={s.row}
                >
                  <View style={s.rowTop}>
                    <Text style={s.rowName} numberOfLines={1}>
                      {c.name}
                    </Text>
                    <Text style={[s.chip, chipStyle(c.status)]}>
                      {c.status}
                    </Text>
                  </View>
                  <Text style={s.rowSub}>{c.platforms.join(' · ')}</Text>
                  <View style={s.rowLine}>
                    <Text style={s.rowMeta}>Budget {naira(c.budget)}</Text>
                    <Text style={s.rowMeta}>Spent {naira(c.spent)}</Text>
                  </View>
                  <View style={s.track}>
                    <View
                      style={[
                        s.fill,
                        { width: `${Math.min(c.spent / c.budget, 1) * 100}%` },
                      ]}
                    />
                  </View>
                  <Text style={s.rowSub}>
                    {c.start} to {c.end}
                  </Text>
                </Pressable>
              ))}
              {!shown.length && (
                <View style={{ alignItems: 'center', paddingVertical: 20, gap: 10 }}>
                  <Image
                    source={require('../../assets/motions/jujo-bus-sending.gif')}
                    style={{ width: 132, height: 132 }}
                    resizeMode="contain"
                  />
                  <Text style={[s.copy, { textAlign: 'center' }]}>
                    {!loaded
                      ? 'Loading your campaigns…'
                      : items.length
                      ? 'No campaigns match these filters.'
                      : 'You have no campaigns yet. Tap Create to launch your first one.'}
                  </Text>
                </View>
              )}
            </>
          )}
        </KeyboardFormScroll>
      </PullToRefresh>
      <BottomNavigation selected="Campaign" onSelect={onTab} />

      <Sheet
        visible={pick !== null}
        onClose={() => setPick(null)}
        title={pick === 'status' ? 'Status' : 'Platform'}
      >
        {(pick === 'status' ? statuses : platformsAll).map(option => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => {
              if (pick === 'status') setStatus(option as 'All' | Status);
              else setPlatform(option);
              setPick(null);
            }}
            style={s.option}
          >
            <Text style={s.optionText}>{option}</Text>
          </Pressable>
        ))}
      </Sheet>

      <Sheet
        visible={open !== null && !confirm}
        onClose={() => setOpen(null)}
        title={open?.name ?? 'Campaign'}
      >
        {open && (
          <>
            <View style={s.rowTop}>
              <Text style={s.rowSub}>{open.platforms.join(' · ')}</Text>
              <Text style={[s.chip, chipStyle(open.status)]}>
                {open.status}
              </Text>
            </View>
            <Detail
              title="Budget and schedule"
              rows={[
                ['Budget', naira(open.budget)],
                ['Spent', naira(open.spent)],
                ['Starts', open.start],
                ['Ends', open.end],
              ]}
            />
            <Detail
              title="Campaign performance"
              rows={[
                [
                  'Reach',
                  open.reach ? open.reach.toLocaleString('en-NG') : '—',
                ],
                [
                  'Impressions',
                  open.impressions
                    ? open.impressions.toLocaleString('en-NG')
                    : '—',
                ],
                [
                  'Clicks',
                  open.clicks ? open.clicks.toLocaleString('en-NG') : '—',
                ],
                [
                  'Click rate',
                  open.impressions
                    ? `${((open.clicks / open.impressions) * 100).toFixed(1)}%`
                    : '—',
                ],
              ]}
            />
            {open.status === 'Active' && (
              <Button
                variant="outline"
                label="Pause campaign"
                onPress={() => setConfirm(true)}
              />
            )}
          </>
        )}
      </Sheet>

      <Sheet
        visible={confirm}
        onClose={() => setConfirm(false)}
        title="Pause this campaign?"
      >
        <Text style={s.copy}>
          Your ads stop running. You can start it again from the web app.
        </Text>
        <Button
          label="Pause campaign"
          onPress={() => {
            const target = open;
            setConfirm(false);
            setOpen(null);
            if (!target?.plan || !businessId) return;
            campaignsApi
              .pause(businessId, target.plan, idempotencyKey())
              .then(() => {
                setItems(old =>
                  old.map(c =>
                    c.id === target.id ? { ...c, status: 'Paused' } : c,
                  ),
                );
                toast.success('Pause requested');
              })
              .catch(e =>
                toast.error(
                  'Could not pause the campaign',
                  e instanceof Error ? e.message : undefined,
                ),
              );
          }}
        />
        <Button
          variant="outline"
          label="Keep running"
          onPress={() => setConfirm(false)}
        />
      </Sheet>
    </SafeAreaView>
  );
}

function chipStyle(status: Status) {
  return status === 'Active'
    ? s.chipOn
    : status === 'Paused'
    ? s.chipWarm
    : s.chipMuted;
}
function Detail({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <View style={s.detail}>
      <Text style={s.cardTitle}>{title}</Text>
      {rows.map(([k, v]) => (
        <View key={k} style={s.kv}>
          <Text style={s.rowSub}>{k}</Text>
          <Text style={s.kvValue}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

const green = '#3A7A43';
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  eyebrow: {
    fontSize: 10,
    color: green,
    letterSpacing: 0.4,
    fontWeight: '600',
  },
  h1: { fontSize: 28, fontWeight: '700', color: colors.forest },
  copy: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: {
    width: '48.5%',
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 12,
    gap: 4,
  },
  statLabel: { fontSize: 11, color: colors.forest },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.forest },
  statNote: { fontSize: 10, color: colors.workspaceMuted },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.forest },
  search: {
    height: 46,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, color: colors.forest, fontSize: 14 },
  filters: { flexDirection: 'row', gap: 10 },
  filter: { fontSize: 12, color: colors.forest },
  row: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 12,
    gap: 8,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.forest },
  rowSub: { fontSize: 11, color: colors.workspaceMuted },
  rowLine: { flexDirection: 'row', justifyContent: 'space-between' },
  rowMeta: { fontSize: 12, color: colors.forest },
  track: { height: 5, borderRadius: 3, backgroundColor: '#E1E8E2' },
  fill: { height: 5, borderRadius: 3, backgroundColor: green },
  chip: {
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    overflow: 'hidden',
  },
  chipOn: { color: '#1F5E2B', backgroundColor: '#E1F0E4' },
  chipWarm: { color: '#885500', backgroundColor: '#F4E6C4' },
  chipMuted: { color: colors.forest, backgroundColor: '#EDF0EE' },
  option: { paddingVertical: 14 },
  optionText: { fontSize: 16, color: colors.forest },
  detail: { backgroundColor: '#F4F7F4', borderRadius: 10, padding: 12, gap: 8 },
  kv: { flexDirection: 'row', justifyContent: 'space-between' },
  kvValue: { fontSize: 13, fontWeight: '600', color: colors.forest },
});
