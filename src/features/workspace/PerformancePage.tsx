import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import { toast } from '../../components/Toast';
import { formatGoalValue } from './goalFormat';
import {
  COLOR,
  ORDER,
  average,
  byFormat,
  byPlatform,
  cap,
  change,
  dayMonth,
  fmt,
  goalState,
  loadPerformance,
  nameOf,
  rate,
  timePassed,
  weekly,
  type Bundle,
  type Platform,
  type Range,
} from '../../lib/api/performance';
import { colors } from '../../theme';
import { BottomNavigation, type WorkspaceTab } from '../home/WorkspaceChrome';

/*
 * Mobile Performance analytics: Overview, Posts, Campaigns, Audience and platform.
 * Everything comes from the API; anything a platform didn't report says "Not measured" instead of a made-up zero.
 */
const TABS = ['Overview', 'Posts', 'Campaigns', 'Audience'] as const;
type Tab = (typeof TABS)[number];
const RANGES: Range[] = ['7', '30', '90'];
const green = '#2F6A34';

export function PerformancePage({
  businessId,
  onBack,
  onTab,
}: {
  businessId?: string | null;
  onBack: () => void;
  onTab: (tab: WorkspaceTab) => void;
}) {
  const [tab, setTab] = useState<Tab>('Overview');
  const [range, setRange] = useState<Range>('30');
  const [platform, setPlatform] = useState<Platform>('all');
  const [data, setData] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!businessId) return;
    let live = true;
    setLoading(true);
    loadPerformance(businessId, range, platform)
      .then(r => live && setData(r))
      .catch(e => {
        if (!live) return;
        setData(null);
        toast.error(
          'Could not load performance',
          e instanceof Error ? e.message : undefined,
        );
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [businessId, range, platform, attempt]);

  const refresh = usePullToRefresh(async () => {
    if (!businessId) return;
    try {
      setData(await loadPerformance(businessId, range, platform));
    } catch (e) {
      toast.error(
        'Could not refresh',
        e instanceof Error ? e.message : undefined,
      );
    }
  });
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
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
      <PullToRefresh refresh={refresh}>
        <ScrollView
          {...refresh.scrollProps}
          contentContainerStyle={s.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.h1}>Performance analytics</Text>
          <Text style={s.copy}>
            Turn a post or product into a campaign in four short steps.
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.tabs}
          >
            {TABS.map(t => (
              <Pressable
                key={t}
                onPress={() => setTab(t)}
                style={[s.tab, tab === t && s.tabOn]}
              >
                <Text style={[s.tabText, tab === t && s.tabTextOn]}>
                  {t === 'Audience' ? 'Audience and platform' : t}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={s.row}>
            {RANGES.map(r => (
              <Pressable
                key={r}
                onPress={() => setRange(r)}
                style={[s.chip, range === r && s.chipOn]}
              >
                <Text style={[s.chipText, range === r && s.chipTextOn]}>
                  {r === '7' ? '7 days' : r === '30' ? '30 days' : '90 days'}
                </Text>
              </Pressable>
            ))}
          </View>
          {tab !== 'Campaigns' && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.pills}
            >
              {(['all', ...ORDER] as Platform[]).map(p => (
                <Pressable
                  key={p}
                  onPress={() => setPlatform(p)}
                  style={[s.pill, platform === p && s.pillOn]}
                >
                  <Text style={[s.pillText, platform === p && s.pillTextOn]}>
                    {p === 'all' ? 'All platforms' : nameOf(p)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          {loading ? (
            <Text style={s.copy}>Loading your numbers…</Text>
          ) : !data ? (
            <Card>
              <Text style={s.cardTitle}>Performance is unavailable</Text>
              <Text style={s.copy}>
                The analytics service did not return verified totals.
              </Text>
              <Pressable onPress={() => setAttempt(n => n + 1)} style={s.btn}>
                <Text style={s.btnText}>Try again</Text>
              </Pressable>
            </Card>
          ) : tab === 'Overview' ? (
            <Overview d={data} />
          ) : tab === 'Posts' ? (
            <Posts d={data} />
          ) : tab === 'Campaigns' ? (
            <Campaigns d={data} />
          ) : (
            <Audience d={data} />
          )}
        </ScrollView>
      </PullToRefresh>
      <BottomNavigation selected="More" onSelect={onTab} />
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ pieces */
function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}
function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <View style={[s.card, s.stat]}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {!!note && <Text style={s.note}>{note}</Text>}
    </View>
  );
}
function Empty({ children }: { children: string }) {
  return <Text style={s.empty}>{children}</Text>;
}
function Legend() {
  return (
    <View style={s.legend}>
      {ORDER.map(p => (
        <View key={p} style={s.legendItem}>
          <View style={[s.dot, { backgroundColor: COLOR[p] }]} />
          <Text style={s.legendText}>{nameOf(p)}</Text>
        </View>
      ))}
    </View>
  );
}
function Stacked({
  weeks,
}: {
  weeks: {
    label: string;
    total: number;
    parts: { platform: string; value: number }[];
  }[];
}) {
  const max = Math.max(1, ...weeks.map(w => w.total));
  return (
    <View style={s.stack}>
      {weeks.map(w => (
        <View key={w.label} style={s.col}>
          <Text style={s.colTotal}>
            {w.total ? w.total.toLocaleString('en-NG') : '–'}
          </Text>
          <View
            style={[s.colBar, { height: Math.max(2, (w.total / max) * 120) }]}
          >
            {[...w.parts].reverse().map(p =>
              p.value ? (
                <View
                  key={p.platform}
                  style={{
                    flexGrow: p.value,
                    backgroundColor: COLOR[p.platform],
                  }}
                />
              ) : null,
            )}
          </View>
          <Text style={s.colLabel}>{w.label}</Text>
        </View>
      ))}
    </View>
  );
}
function HBars({ rows }: { rows: { name: string; value: number | null }[] }) {
  const max = Math.max(1, ...rows.map(r => r.value ?? 0));
  return (
    <View style={s.hbars}>
      {rows.map(r => (
        <View key={r.name} style={s.hrow}>
          <View style={s.hhead}>
            <Text style={s.hname} numberOfLines={1}>
              {r.name}
            </Text>
            <Text style={s.hvalue}>
              {r.value === null
                ? '–'
                : Math.round(r.value).toLocaleString('en-NG')}
            </Text>
          </View>
          <View style={s.htrack}>
            <View
              style={[s.hfill, { width: `${((r.value ?? 0) / max) * 100}%` }]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <View>
      <View style={s.thead}>
        {head.map((h, i) => (
          <Text key={h} style={[s.th, i === 0 && s.cellFirst]}>
            {h}
          </Text>
        ))}
      </View>
      {rows.map((r, i) => (
        <View key={i} style={s.tr}>
          {r.map((c, j) => (
            <Text
              key={j}
              style={[s.td, j === 0 && s.cellFirst]}
              numberOfLines={2}
            >
              {c}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

/* ----------------------------------------------------------------- Overview */
function Overview({ d }: { d: Bundle }) {
  const n = d.now;
  const er = rate(n);
  const perPost =
    n.reported_views_total !== null && n.reported_views_coverage
      ? Math.round(n.reported_views_total / n.reported_views_coverage)
      : null;
  const weeks = useMemo(() => weekly(n), [n]);
  const views = ORDER.map(p => ({
    platform: p,
    value: n.views_by_platform
      .filter(v => v.platform === p)
      .reduce((a, v) => a + v.views_count, 0),
  })).filter(v => v.value > 0);
  const formats = byFormat(n).filter(f => average(f) !== null);
  const best = [...formats].sort(
    (a, b) => (average(b) ?? 0) - (average(a) ?? 0),
  )[0];
  const other = formats
    .filter(f => f !== best)
    .sort((a, b) => b.deliveries - a.deliveries)[0];
  const plats = byPlatform(n).filter(p => p.interactions !== null);
  const bestPlat = [...plats].sort(
    (a, b) => (b.interactions ?? 0) - (a.interactions ?? 0),
  )[0];
  const soon = [...d.goals]
    .filter(g => g.status === 'active')
    .sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at))[0];
  const learn = [...d.posts]
    .filter(p => p.interactions !== null || p.views !== null)
    .sort((a, b) => (b.interactions ?? 0) - (a.interactions ?? 0))
    .slice(0, 5);
  return (
    <>
      <Text style={s.h2}>
        {best && other
          ? `People responded more, mostly to your ${best.format}s.`
          : n.total_posts_created
          ? 'Here is how your posts are doing.'
          : 'Create your first post to start seeing results.'}
      </Text>
      <View style={s.two}>
        <Stat
          label="Engagement rate"
          value={er === null ? 'Not measured' : `${er.toFixed(1)}%`}
          note="Interactions per view"
        />
        <Stat
          label="Average views per post"
          value={
            perPost === null ? 'Not measured' : perPost.toLocaleString('en-NG')
          }
        />
      </View>
      <Card>
        <Text style={s.cardTitle}>Views by channel</Text>
        {views.length ? (
          <HBars
            rows={views.map(v => ({
              name: nameOf(v.platform),
              value: v.value,
            }))}
          />
        ) : (
          <Empty>No views have been reported for these posts yet.</Empty>
        )}
      </Card>
      <Card>
        <Text style={s.cardTitle}>Interactions over time</Text>
        <Legend />
        {weeks.some(w => w.total) ? (
          <Stacked weeks={weeks} />
        ) : (
          <Empty>
            No interaction measurements have been saved in this period yet.
          </Empty>
        )}
        <Text style={s.fine}>
          Bars show the latest observed totals for your posts, not new
          interactions that week.
        </Text>
      </Card>
      <View style={s.two}>
        <Stat
          label="Views"
          value={fmt(n.reported_views_total)}
          note={change(
            n.reported_views_total,
            d.before?.reported_views_total ?? null,
            d.days,
          )}
        />
        <Stat
          label="Interactions"
          value={fmt(n.known_interactions_min)}
          note={change(
            n.known_interactions_min,
            d.before?.known_interactions_min ?? null,
            d.days,
          )}
        />
        <Stat
          label="New followers"
          value="Not measured"
          note="Your accounts don’t report followers yet"
        />
        <Stat
          label="Posts published"
          value={String(n.total_published_posts)}
          note={change(
            n.total_published_posts,
            d.before?.total_published_posts ?? null,
            d.days,
          )}
        />
      </View>
      <Text style={s.h3}>What to do next</Text>
      <View style={s.tip}>
        <Text style={s.tipTitle}>
          {best && other ? `Post another ${best.format}` : 'Measure more posts'}
        </Text>
        <Text style={s.tipCopy}>
          {best && other
            ? `Your ${best.deliveries} ${
                best.format
              } posts averaged ${Math.round(
                average(best) ?? 0,
              )} interactions. Your ${other.deliveries} ${
                other.format
              } posts averaged ${Math.round(average(other) ?? 0)}.`
            : 'Sync your connected posts so Jujo can compare formats and tell you what to post next.'}
        </Text>
      </View>
      <View style={s.tip}>
        <Text style={s.tipTitle}>
          {bestPlat
            ? `Try ${nameOf(bestPlat.platform)} first`
            : 'Connect a channel'}
        </Text>
        <Text style={s.tipCopy}>
          {bestPlat && n.known_interactions_min
            ? `It brought ${(bestPlat.interactions ?? 0).toLocaleString(
                'en-NG',
              )} of your ${n.known_interactions_min.toLocaleString(
                'en-NG',
              )} interactions from ${bestPlat.deliveries} of your ${
                n.total_published_posts
              } posts.`
            : 'Connect Instagram, Facebook, TikTok or X to see which one works best for you.'}
        </Text>
      </View>
      <Card>
        <Text style={s.cardTitle}>Posts to learn from</Text>
        {learn.length ? (
          <Table
            head={['Post', 'Channel', 'Views', 'Interactions']}
            rows={learn.map(p => [
              p.title,
              p.channels.map(c => nameOf(c, false)).join(', ') || '–',
              fmt(p.views),
              fmt(p.interactions),
            ])}
          />
        ) : (
          <Empty>None of your posts have measurements yet.</Empty>
        )}
      </Card>
      {soon ? (
        <Card>
          <Text style={s.badge}>
            {Date.parse(soon.due_at) - Date.now() < 14 * 86_400_000
              ? 'Soon ending campaign'
              : 'Next goal'}
          </Text>
          <Text style={s.cardTitle}>{soon.title}</Text>
          <Text style={s.copy}>Due {dayMonth(soon.due_at)}</Text>
          <Text style={s.big}>
            {formatGoalValue(soon.current_value, soon.metric)} of{' '}
            {formatGoalValue(soon.target_value, soon.metric)}
          </Text>
          <View style={s.track}>
            <View
              style={[
                s.fill,
                { width: `${Math.min(100, soon.progress_percent)}%` },
              ]}
            />
          </View>
        </Card>
      ) : null}
    </>
  );
}

/* -------------------------------------------------------------------- Posts */
function Posts({ d }: { d: Bundle }) {
  const n = d.now;
  const [page, setPage] = useState(0);
  const per = 7;
  const formats = byFormat(n).filter(f => average(f) !== null);
  const top = [...d.posts]
    .filter(p => p.interactions)
    .sort((a, b) => (b.interactions ?? 0) - (a.interactions ?? 0))
    .slice(0, 5);
  const avgPer =
    n.known_interactions_min !== null && n.known_interactions_coverage
      ? Math.round(n.known_interactions_min / n.known_interactions_coverage)
      : null;
  const er = rate(n);
  const sorted = [...formats].sort(
    (a, b) => (average(b) ?? 0) - (average(a) ?? 0),
  );
  const pages = Math.max(1, Math.ceil(d.posts.length / per));
  const rows = d.posts.slice(page * per, page * per + per);
  return (
    <>
      <Text style={s.h2}>
        {sorted.length > 1
          ? `${cap(sorted[0].format)}s are doing better than ${
              sorted[1].format
            }s.`
          : 'Here is how your posts are doing.'}
      </Text>
      <View style={s.two}>
        <Stat
          label="Average interactions per post"
          value={
            avgPer === null ? 'Not measured' : avgPer.toLocaleString('en-NG')
          }
        />
        <Stat
          label="Engagement rate"
          value={er === null ? 'Not measured' : `${er.toFixed(1)}%`}
        />
      </View>
      <Card>
        <Text style={s.cardTitle}>Top 5 posts by interactions</Text>
        {top.length ? (
          <HBars
            rows={top.map(p => ({ name: p.title, value: p.interactions }))}
          />
        ) : (
          <Empty>No post has reported interactions yet.</Empty>
        )}
      </Card>
      <Card>
        <Text style={s.cardTitle}>Average interactions by format</Text>
        {formats.length ? (
          <HBars
            rows={formats.map(f => ({
              name: `${cap(f.format)} (${f.deliveries} posts)`,
              value: average(f),
            }))}
          />
        ) : (
          <Empty>Formats appear here once a few posts have measurements.</Empty>
        )}
      </Card>
      <Card>
        <Text style={s.cardTitle}>All posts</Text>
        {d.posts.length ? (
          <>
            <Table
              head={['Post', 'Channel', 'Views', 'Interactions']}
              rows={rows.map(p => [
                p.title,
                p.channels.map(c => nameOf(c, false)).join(', ') || '–',
                fmt(p.views),
                fmt(p.interactions),
              ])}
            />
            <View style={s.pager}>
              <Text style={s.fine}>
                {page * per + 1} - {Math.min(d.posts.length, page * per + per)}{' '}
                of {d.posts.length}
              </Text>
              <Pressable
                disabled={page === 0}
                onPress={() => setPage(p => p - 1)}
              >
                <Text style={[s.pg, page === 0 && s.dim]}>‹ Prev</Text>
              </Pressable>
              <Pressable
                disabled={page >= pages - 1}
                onPress={() => setPage(p => p + 1)}
              >
                <Text style={[s.pg, page >= pages - 1 && s.dim]}>Next ›</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <Empty>You haven’t created any posts yet.</Empty>
        )}
      </Card>
    </>
  );
}

/* ---------------------------------------------------------------- Campaigns */
function Campaigns({ d }: { d: Bundle }) {
  const active = d.goals.filter(g => g.status === 'active');
  const done = d.goals.filter(
    g => g.status === 'completed' || g.status === 'archived',
  );
  const states = active.map(g => ({ g, state: goalState(g) }));
  const behind = states.filter(x => x.state === 'Behind').length;
  const ending = active.filter(
    g =>
      Date.parse(g.due_at) > Date.now() &&
      Date.parse(g.due_at) - Date.now() < 14 * 86_400_000,
  ).length;
  return (
    <>
      <Text style={s.h2}>
        {behind
          ? `${behind} of your campaigns ${behind === 1 ? 'is' : 'are'} behind.`
          : active.length
          ? 'Your campaigns are on track.'
          : 'Start a campaign to track it here.'}
      </Text>
      <View style={s.two}>
        <Stat label="Active campaigns" value={String(active.length)} />
        <Stat
          label="On track or ahead"
          value={String(states.length - behind)}
        />
        <Stat label="Behind" value={String(behind)} />
        <Stat label="Ending in 14 days" value={String(ending)} />
      </View>
      <Card>
        <Text style={s.cardTitle}>Active campaigns and goals</Text>
        <Text style={s.copy}>
          A campaign is behind when the share of its goal reached is lower than
          the share of time passed.
        </Text>
        {states.length ? (
          states.map(({ g, state }) => {
            const reached = Math.min(100, Math.round(g.progress_percent));
            const passed = Math.round(timePassed(g));
            return (
              <View key={g.id} style={s.goal}>
                <View style={s.goalHead}>
                  <Text style={s.goalName} numberOfLines={2}>
                    {g.title}
                  </Text>
                  <Text style={[s.state, state === 'Behind' ? s.bad : s.good]}>
                    {state}
                  </Text>
                </View>
                <Text style={s.note}>
                  {formatGoalValue(g.current_value, g.metric)} of{' '}
                  {formatGoalValue(g.target_value, g.metric)} · ends{' '}
                  {dayMonth(g.due_at)}
                </Text>
                <Text style={s.note}>Goal reached {reached}%</Text>
                <View style={s.track}>
                  <View
                    style={[
                      s.fill,
                      state === 'Behind' && { backgroundColor: '#A0432A' },
                      { width: `${reached}%` },
                    ]}
                  />
                </View>
                <Text style={s.note}>Time passed {passed}%</Text>
                <View style={s.track}>
                  <View
                    style={[
                      s.fill,
                      { backgroundColor: '#9AA59D', width: `${passed}%` },
                    ]}
                  />
                </View>
              </View>
            );
          })
        ) : (
          <Empty>You have no active campaigns or goals.</Empty>
        )}
      </Card>
      <Card>
        <Text style={s.cardTitle}>Completed campaigns</Text>
        {done.length ? (
          <Table
            head={['Campaign', 'Result', 'Outcome']}
            rows={done.map(g => [
              g.title,
              `${formatGoalValue(
                g.current_value,
                g.metric,
              )} of ${formatGoalValue(g.target_value, g.metric)} (${Math.round(
                g.progress_percent,
              )}%)`,
              g.current_value >= g.target_value ? 'Reached' : 'Missed',
            ])}
          />
        ) : (
          <Empty>Finished campaigns will be listed here.</Empty>
        )}
      </Card>
      <Text style={s.h3}>Suggested campaign ideas to try next</Text>
      {d.ideas.length ? (
        d.ideas.slice(0, 3).map(i => (
          <View key={i.code} style={s.tip}>
            <Text style={s.tipTitle}>{i.title}</Text>
            <Text style={s.tipCopy}>{i.description}</Text>
          </View>
        ))
      ) : (
        <Empty>
          Jujo will suggest campaign ideas once your goals have some progress.
        </Empty>
      )}
    </>
  );
}

/* ----------------------------------------------------------------- Audience */
function Audience({ d }: { d: Bundle }) {
  const plats = byPlatform(d.now);
  const withRate = plats.map(p => ({
    ...p,
    rate:
      p.views && p.interactions !== null
        ? (p.interactions / p.views) * 100
        : null,
  }));
  const best = [...withRate]
    .filter(p => p.rate !== null)
    .sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))[0];
  const perPost = plats.map(p => ({
    name: `${nameOf(p.platform)} (${p.deliveries} post${
      p.deliveries === 1 ? '' : 's'
    })`,
    value: p.measured ? (p.interactions ?? 0) / p.measured : null,
  }));
  const top = [...plats]
    .filter(p => p.measured)
    .sort(
      (a, b) =>
        (b.interactions ?? 0) / b.measured - (a.interactions ?? 0) / a.measured,
    )[0];
  return (
    <>
      <Text style={s.h2}>
        {top
          ? `${nameOf(top.platform)} gives you the most for each post.`
          : 'Here is how your channels compare.'}
      </Text>
      <View style={s.two}>
        <Stat
          label={`New followers (${d.days} days)`}
          value="Not measured"
          note="Accounts don’t report followers yet"
        />
        <Stat
          label="Best engagement rate"
          value={
            best
              ? `${nameOf(best.platform)}, ${(best.rate ?? 0).toFixed(1)}%`
              : 'Not measured'
          }
        />
      </View>
      <Card>
        <Text style={s.cardTitle}>Average interactions per post</Text>
        {perPost.some(p => p.value !== null) ? (
          <HBars rows={perPost} />
        ) : (
          <Empty>No interactions have been reported yet.</Empty>
        )}
      </Card>
      <Card>
        <Text style={s.cardTitle}>New followers over time, by platform</Text>
        <Empty>
          Follower history isn’t reported by your connected accounts, so there
          is nothing to chart yet.
        </Empty>
      </Card>
      <Card>
        <Text style={s.cardTitle}>Platforms</Text>
        {plats.length ? (
          <Table
            head={['Platform', 'Posts', 'Views', 'Per post']}
            rows={plats.map(p => [
              nameOf(p.platform, false),
              String(p.deliveries),
              fmt(p.views),
              p.measured
                ? Math.round((p.interactions ?? 0) / p.measured).toLocaleString(
                    'en-NG',
                  )
                : 'Not measured',
            ])}
          />
        ) : (
          <Empty>No published posts in this period.</Empty>
        )}
      </Card>
    </>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  top: {
    height: 52,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: { paddingHorizontal: 16, paddingBottom: 28, gap: 12 },
  h1: { fontSize: 28, fontWeight: '700', color: colors.forest },
  h2: { fontSize: 17, fontWeight: '700', color: colors.forest, marginTop: 4 },
  h3: { fontSize: 15, fontWeight: '700', color: colors.forest, marginTop: 6 },
  copy: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  tabs: { gap: 22, paddingVertical: 4 },
  tab: { paddingVertical: 8 },
  tabOn: { borderBottomWidth: 2, borderBottomColor: green },
  tabText: { fontSize: 13, color: '#3F4B44' },
  tabTextOn: { color: green, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E8EFE9',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.forest },
  chipText: { fontSize: 12, color: '#3F4B44' },
  chipTextOn: { color: '#fff', fontWeight: '600' },
  pills: { gap: 8, paddingVertical: 2 },
  pill: {
    paddingHorizontal: 16,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: green,
    backgroundColor: '#fff',
    justifyContent: 'center',
  },
  pillOn: { backgroundColor: green },
  pillText: { fontSize: 12.5, color: green },
  pillTextOn: { color: '#fff' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E1E7E2',
    padding: 16,
    gap: 8,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.forest },
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: '45%', minWidth: 140 },
  statLabel: { fontSize: 12, color: '#56635B' },
  statValue: { fontSize: 24, fontWeight: '700', color: colors.forest },
  note: { fontSize: 11.5, color: '#56635B' },
  fine: { fontSize: 11, color: '#77837B' },
  empty: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#5D6A62',
    backgroundColor: '#F4F7F4',
    borderRadius: 10,
    padding: 14,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { fontSize: 10.5, color: '#3F4B44' },
  dot: { width: 8, height: 8, borderRadius: 2 },
  stack: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 170,
    gap: 8,
    paddingTop: 6,
  },
  col: { flex: 1, alignItems: 'stretch', justifyContent: 'flex-end' },
  colTotal: {
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 3,
    color: colors.forest,
  },
  colBar: { borderRadius: 3, overflow: 'hidden', flexDirection: 'column' },
  colLabel: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 5,
    color: '#3F4B44',
  },
  hbars: { gap: 12 },
  hrow: { gap: 5 },
  hhead: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  hname: { flex: 1, fontSize: 12, color: colors.forest },
  hvalue: { fontSize: 12, fontWeight: '700', color: colors.forest },
  htrack: {
    height: 9,
    borderRadius: 5,
    backgroundColor: '#E8EFE9',
    overflow: 'hidden',
  },
  hfill: { height: 9, borderRadius: 5, backgroundColor: green },
  tip: {
    backgroundColor: '#EDF5EE',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DFEADF',
    padding: 14,
    gap: 4,
  },
  tipTitle: { fontSize: 13.5, fontWeight: '700', color: colors.forest },
  tipCopy: { fontSize: 12, lineHeight: 18, color: '#3F4B44' },
  thead: {
    flexDirection: 'row',
    backgroundColor: '#E8F1E9',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  th: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#2A6A35',
    textTransform: 'uppercase',
  },
  tr: {
    flexDirection: 'row',
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF1ED',
  },
  td: { flex: 1, fontSize: 12, color: colors.forest },
  cellFirst: { flex: 1.6 },
  pager: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 16,
    paddingTop: 8,
  },
  pg: { fontSize: 12.5, color: green, fontWeight: '600' },
  dim: { opacity: 0.3 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F6E9C8',
    color: '#6B4D0D',
    fontSize: 10.5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  big: { fontSize: 20, fontWeight: '700', color: colors.forest },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E8EFE9',
    overflow: 'hidden',
  },
  fill: { height: 8, borderRadius: 4, backgroundColor: green },
  goal: {
    borderTopWidth: 1,
    borderTopColor: '#EDF1ED',
    paddingTop: 12,
    gap: 4,
  },
  goalHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  goalName: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.forest,
  },
  state: { fontSize: 12.5, fontWeight: '700' },
  good: { color: '#1F7A38' },
  bad: { color: '#B4432B' },
  btn: {
    alignSelf: 'flex-start',
    backgroundColor: green,
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 36,
    justifyContent: 'center',
  },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
