import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import { toast } from '../../components/Toast';
import { catalogueApi } from '../../lib/api/catalogue';
import { formatAmountInput } from '../../lib/amount';
import {
  goalsApi,
  type BusinessGoal,
  type GoalMetric,
  type GoalSuggestion,
} from '../../lib/api/goals';
import { colors } from '../../theme';
import { BottomNavigation, type WorkspaceTab } from '../home/WorkspaceChrome';
import { Sheet } from '../onboarding/ui';

/* Mobile "Grow" from the Figma frames: goal card, opportunities, and the Set a new goal sheet. Local preview data. */

type Kind = 'NEW CUSTOMERS' | 'SALES IN NAIRA' | 'ENQUIRIES' | 'SELL A PRODUCT';
type NewGoal = { kind: Kind; target: string; days: number };
const METRIC: Record<Kind, GoalMetric> = {
  'NEW CUSTOMERS': 'customers',
  'SALES IN NAIRA': 'revenue_ngn',
  ENQUIRIES: 'whatsapp_enquiries',
  'SELL A PRODUCT': 'sales',
};
const TITLE: Record<Kind, string> = {
  'NEW CUSTOMERS': 'Win new customers',
  'SALES IN NAIRA': 'Reach a sales target',
  ENQUIRIES: 'Get more enquiries',
  'SELL A PRODUCT': 'Sell a product',
};
const kinds: Kind[] = [
  'NEW CUSTOMERS',
  'SALES IN NAIRA',
  'ENQUIRIES',
  'SELL A PRODUCT',
];
const placeholders: Record<Kind, string> = {
  'NEW CUSTOMERS': 'New customers',
  'SALES IN NAIRA': '₦',
  ENQUIRIES: 'Enquiries',
  'SELL A PRODUCT': '',
};
const durations = [7, 14, 30, 60, 90];

export function GrowGoalsPage({
  businessId,
  onBack,
  onTab,
  onCreatePost,
}: {
  businessId: string | null;
  onBack: () => void;
  onTab: (tab: WorkspaceTab) => void;
  onCreatePost: (suggestion?: GoalSuggestion) => void;
}) {
  const [goal, setGoal] = useState<BusinessGoal | null>(null);
  const [suggestions, setSuggestions] = useState<GoalSuggestion[]>([]);
  const [productNames, setProductNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const load = useCallback(async () => {
    if (!businessId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [g, r, cat] = await Promise.allSettled([
      goalsApi.list(businessId),
      goalsApi.recommendations(businessId),
      catalogueApi.list(businessId),
    ]);
    if (g.status === 'fulfilled') {
      const active = g.value.goals.filter(x => x.status === 'active');
      setGoal(active.find(x => x.featured) ?? active[0] ?? null);
    } else {
      toast.error(
        'Could not load your goal',
        g.reason instanceof Error ? g.reason.message : undefined,
      );
    }
    if (r.status === 'fulfilled') setSuggestions(r.value.items ?? []);
    if (cat.status === 'fulfilled') {
      setProductNames(
        (cat.value.items ?? []).map(item => item.name).filter(Boolean),
      );
    }
    setLoading(false);
  }, [businessId]);
  useEffect(() => {
    void load();
  }, [load]);
  async function createGoal(input: NewGoal) {
    if (!businessId) return;
    const due = new Date(Date.now() + input.days * 86400000).toISOString();
    try {
      await goalsApi.create(businessId, {
        title: TITLE[input.kind],
        description: '',
        metric: METRIC[input.kind],
        target_value: Number(input.target.replace(/[^\d]/g, '')) || 1,
        due_at: due,
        featured: true,
        tracking_mode: 'manual',
      });
      setOpen(false);
      toast.success('Goal created', 'Your progress will show here.');
      await load();
    } catch (error) {
      toast.error(
        'Could not create the goal',
        error instanceof Error ? error.message : undefined,
      );
    }
  }
  async function snooze(item: GoalSuggestion) {
    setSuggestions(old =>
      old.filter(x => !(x.code === item.code && x.goal_id === item.goal_id)),
    );
    if (!businessId) return;
    try {
      await goalsApi.snooze(businessId, item);
    } catch {
      /* the card is already hidden for this session */
    }
  }
  const refresh = usePullToRefresh(load);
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
          <Text style={s.h1}>Grow</Text>
          <Text style={s.copy}>
            Set a goal and find opportunities to grow your business.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(true)}
            style={s.add}
          >
            <Icon name="plus" size={20} color={colors.white} />
            <Text style={s.addText}>Add new goal</Text>
          </Pressable>
          <View style={s.goal}>
            <Text style={s.goalEyebrow}>THIS MONTH’S GOAL</Text>
            {goal ? (
              <>
                <Text style={s.goalDay}>{goal.title}</Text>
                <View style={s.track}>
                  <View
                    style={[
                      s.fill,
                      { width: `${Math.min(goal.progress_percent, 100)}%` },
                    ]}
                  />
                </View>
                <View style={s.goalFoot}>
                  <Text style={s.goalSmall}>
                    {goal.current_value.toLocaleString('en-NG')} of{' '}
                    {goal.target_value.toLocaleString('en-NG')}
                  </Text>
                  <Text style={s.goalSmall}>
                    {Math.max(goal.days_remaining, 0)} days left
                  </Text>
                </View>
              </>
            ) : (
              <Text style={s.goalSmall}>
                {loading
                  ? 'Loading your goal…'
                  : 'You have no goal yet. Add one to start tracking progress.'}
              </Text>
            )}
          </View>
          <Text style={s.h2}>Opportunities</Text>
          {suggestions.map(o => (
            <View key={`${o.goal_id}${o.code}`} style={s.card}>
              <Text style={[s.tag, s.tagGreen]}>FOR YOUR GOAL</Text>
              <Text style={s.cardTitle}>{o.title}</Text>
              <Text style={s.cardCopy}>{o.description || o.reason}</Text>
              <View style={s.pair}>
                <View style={s.flex}>
                  <Button
                    size="compact"
                    label="Create a post"
                    onPress={() => onCreatePost(o)}
                  />
                </View>
                <View style={s.flex}>
                  <Button
                    size="compact"
                    variant="outline"
                    label="Not now"
                    onPress={() => void snooze(o)}
                  />
                </View>
              </View>
            </View>
          ))}
          {!loading && suggestions.length === 0 && (
            <Text style={s.copy}>
              No opportunities right now. Check back soon.
            </Text>
          )}
        </ScrollView>
      </PullToRefresh>
      <BottomNavigation selected="Grow" onSelect={onTab} />
      <GoalSheet
        visible={open}
        products={productNames}
        onClose={() => setOpen(false)}
        onCreate={g => void createGoal(g)}
      />
    </SafeAreaView>
  );
}

function GoalSheet({
  visible,
  products,
  onClose,
  onCreate,
}: {
  visible: boolean;
  products: string[];
  onClose: () => void;
  onCreate: (goal: NewGoal) => void;
}) {
  const [kind, setKind] = useState<Kind>('NEW CUSTOMERS');
  const [target, setTarget] = useState('');
  const [days, setDays] = useState(30);
  const [product, setProduct] = useState('');
  const [pick, setPick] = useState<'days' | 'product' | null>(null);
  const sell = kind === 'SELL A PRODUCT';
  const valid = sell ? !!product : Number(target.replace(/[^\d]/g, '')) > 0;
  return (
    <Sheet visible={visible} onClose={onClose} title="Set a new goal">
      <Text style={s.copy}>
        Choose what you want to improve and set a target.
      </Text>
      <Text style={s.q}>What do you want to improve? *</Text>
      <View style={s.kinds}>
        {kinds.map(k => (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityState={{ selected: kind === k }}
            onPress={() => {
              setKind(k);
              setTarget('');
            }}
            style={[s.kind, kind === k && s.kindOn]}
          >
            <Text style={[s.kindText, kind === k && s.kindTextOn]}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.label}>{sell ? 'SELECT PRODUCT' : 'TARGET'}</Text>
      {sell ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setPick('product')}
          style={[s.field, s.fieldRow]}
        >
          <Text style={product ? s.fieldText : s.placeholder}>
            {product || 'Select from catalogue'}
          </Text>
          <Icon name="down" size={16} color={colors.forest} />
        </Pressable>
      ) : (
        <TextInput
          value={formatAmountInput(target, false)}
          onChangeText={v => setTarget(v.replace(/[^\d]/g, ''))}
          placeholder={placeholders[kind]}
          placeholderTextColor={colors.muted}
          keyboardType="number-pad"
          style={s.field}
        />
      )}
      <Text style={s.label}>DURATION</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setPick('days')}
        style={[s.field, s.fieldRow]}
      >
        <Text style={s.fieldText}>{days} days</Text>
        <Icon name="down" size={16} color={colors.forest} />
      </Pressable>
      <Button
        label="Create goal"
        disabled={!valid}
        onPress={() => onCreate({ kind, target: sell ? '1' : target, days })}
      />
      <Sheet
        visible={pick !== null}
        onClose={() => setPick(null)}
        title={pick === 'days' ? 'Duration' : 'Select product'}
      >
        {pick === 'product' && products.length === 0 ? (
          <Text style={s.copy}>
            No products in your catalogue yet. Add a product first.
          </Text>
        ) : (
          (pick === 'days' ? durations.map(d => `${d} days`) : products).map(
            o => (
              <Pressable
                key={o}
                accessibilityRole="button"
                onPress={() => {
                  if (pick === 'days') setDays(parseInt(o, 10));
                  else setProduct(o);
                  setPick(null);
                }}
                style={s.option}
              >
                <Text style={s.fieldText}>{o}</Text>
              </Pressable>
            ),
          )
        )}
      </Sheet>
    </Sheet>
  );
}

const green = '#147632';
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
  h1: { fontSize: 30, fontWeight: '700', color: colors.forest },
  h2: { fontSize: 20, fontWeight: '700', color: colors.forest, marginTop: 6 },
  copy: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  add: {
    height: 46,
    borderRadius: 8,
    backgroundColor: green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addText: { color: colors.white, fontSize: 14, fontWeight: '500' },
  goal: { backgroundColor: '#022316', borderRadius: 16, padding: 14, gap: 8 },
  goalEyebrow: { fontSize: 11, color: '#B6C9BE', letterSpacing: 0.4 },
  goalDay: { fontSize: 26, fontWeight: '700', color: colors.white },
  goalKind: { fontSize: 11, color: '#B6C9BE' },
  track: { height: 6, borderRadius: 3, backgroundColor: '#B9C4BE' },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#3FB05A' },
  goalFoot: { flexDirection: 'row', justifyContent: 'space-between' },
  goalSmall: { fontSize: 11, color: colors.white },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 14,
    gap: 8,
  },
  tag: {
    alignSelf: 'flex-start',
    fontSize: 10,
    color: colors.forest,
    borderWidth: 1,
    borderColor: '#D5DDD7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  tagGreen: {
    backgroundColor: '#E1F0E4',
    borderColor: '#E1F0E4',
    color: '#1F5E2B',
  },
  tagSand: {
    backgroundColor: '#F4E6C4',
    borderColor: '#F4E6C4',
    color: '#885500',
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.forest },
  cardCopy: { fontSize: 12, lineHeight: 18, color: colors.workspaceMuted },
  pair: { flexDirection: 'row', gap: 10, marginTop: 4 },
  q: { fontSize: 13, fontWeight: '700', color: colors.forest, marginTop: 10 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  kind: {
    width: '48%',
    height: 40,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindOn: { backgroundColor: green, borderColor: green },
  kindText: { fontSize: 11, color: colors.forest },
  kindTextOn: { color: colors.white },
  label: { fontSize: 11, color: colors.forest, marginTop: 12, marginBottom: 6 },
  field: {
    minHeight: 46,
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
  option: { paddingVertical: 14 },
});
