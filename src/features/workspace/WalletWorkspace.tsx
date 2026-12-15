import { useEffect, useState, type ReactNode } from 'react';
import { notify, toast } from '../../components/Toast';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import { authApi } from '../../lib/api/auth';
import { formatAmountInput, stripAmount } from '../../lib/amount';
import {
  billingApi,
  ordersApi,
  type CreditPackage,
} from '../../lib/api/billing';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { colors as c } from '../../theme';
import { Sheet } from '../onboarding/ui';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';

type Entry = {
  id: string;
  title: string;
  kind: 'Top-up' | 'Expense' | 'Credits';
  amount: number;
  detail: string;
  date: Date;
  failed?: boolean;
};
const money = (amount: number) =>
  '₦' +
  amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const date = (value: Date) =>
  value.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
const invoices = Array.from({ length: 6 }, (_, i) => 6 - i);
const invoiceId = (month: number) => `INV-2026-00${month}`;
const tabs = ['Wallet', 'Transactions', 'Billing & subscription'] as const;
const initial: Entry[] = [
  {
    id: 'TXN-00247',
    title: 'Summer Glow campaign',
    kind: 'Expense',
    amount: -5000,
    detail: 'Ad spend · Instagram',
    date: new Date(2026, 5, 21, 9, 5),
  },
  {
    id: 'TXN-00246',
    title: 'JUJO Growth subscription',
    kind: 'Expense',
    amount: -20000,
    detail: 'Monthly plan',
    date: new Date(2026, 5, 20, 9),
  },
  {
    id: 'TXN-00245',
    title: 'New clients campaign',
    kind: 'Expense',
    amount: -20000,
    detail: 'Ad spend · Facebook',
    date: new Date(2026, 5, 20, 8),
  },
  {
    id: 'TXN-00244',
    title: 'Wallet top-up',
    kind: 'Top-up',
    amount: 100000,
    detail: 'Bank transfer',
    date: new Date(2026, 5, 19),
  },
  {
    id: 'TXN-00243',
    title: 'Credit purchase',
    kind: 'Credits',
    amount: -5000,
    detail: 'Wallet payment',
    date: new Date(2026, 5, 18),
  },
  {
    id: 'TXN-00242',
    title: 'Credit purchase',
    kind: 'Credits',
    amount: -215000,
    detail: 'Wallet payment',
    date: new Date(2026, 5, 17),
    failed: true,
  },
];
const plans = [
  {
    name: 'Pro',
    price: 40000,
    copy: 'For busy, established businesses',
    items: [
      '600 AI credits per month',
      '10 business workspaces',
      'Business advice and content workspace',
      'Unlimited posts and campaigns',
      'Post scheduling tool',
      'Research and resources',
      'All social connections',
      'Unlimited branding templates',
      'Advanced analytics',
      '10 GB storage',
      '20 members',
    ],
  },
  {
    name: 'Growth',
    price: 20000,
    copy: 'Give your growing business more room to create.',
    items: [
      '350 AI credits per month',
      '5 business workspaces',
      'Business advice and content workspace',
      'Unlimited posts and campaigns',
      'Post scheduling tool',
      'Wallet access',
      'Research and resources',
      'All social connections',
      'Limited branding templates',
      'Advanced analytics',
      '5 GB storage',
      '10 members',
    ],
  },
  {
    name: 'Starter',
    price: 10000,
    copy: 'Build a consistent foundation for your business.',
    items: [
      '150 AI credits per month',
      '2 business workspaces',
      'Unlimited posts and campaigns',
      'Research and resources',
      'Wallet access',
      'Facebook and TikTok connections',
      'Limited branding templates',
      'General analytics',
      '2 GB storage',
      '5 members',
    ],
  },
  {
    name: 'Free',
    price: 0,
    copy: 'Start free',
    items: [
      '1 business workspace',
      'Business advice',
      'Research and resources',
      'Facebook connection',
      '50 MB storage',
      '1 member',
    ],
  },
];
type Plan = (typeof plans)[number];
export type WalletState = {
  balance: number;
  purchased: number;
  entries: Entry[];
  scheduled?: { plan: Plan; yearly: boolean };
  /** Real AI credit balance from the server; unset until it loads. */
  credits?: { available: number; subscription: number; purchased: number };
};
export const initialWallet: WalletState = {
  balance: 0,
  purchased: 0,
  entries: [],
};
type Panel =
  | 'topup'
  | 'credits'
  | 'quote'
  | 'done'
  | 'transaction'
  | 'period'
  | 'sort'
  | 'filter'
  | 'plan'
  | 'planDone'
  | null;
function Copy({
  children,
  light = false,
}: {
  children: ReactNode;
  light?: boolean;
}) {
  return <Text style={[s.copy, light && s.light]}>{children}</Text>;
}
function Button({
  label,
  press,
  outline = false,
  disabled = false,
}: {
  label: string;
  press: () => void;
  outline?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      disabled={disabled}
      style={[s.button, outline && s.outline, disabled && { opacity: 0.48 }]}
    >
      <Text style={outline ? s.green : s.white}>{label}</Text>
    </Pressable>
  );
}
function Card({
  children,
  tone,
}: {
  children: ReactNode;
  tone?: 'dark' | 'mint' | 'gray';
}) {
  return (
    <View
      style={[
        s.card,
        tone === 'dark' && s.dark,
        tone === 'mint' && s.mint,
        tone === 'gray' && s.gray,
      ]}
    >
      {children}
    </View>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row}>
      <Copy>{label}</Copy>
      <Text style={s.value}>{value}</Text>
    </View>
  );
}
function share(title: string, message: string) {
  void Share.share({ title, message }).catch(() =>
    notify('Could not open sharing'),
  );
}

export function WalletWorkspace({
  name,
  business,
  businessId,
  close: _close,
  onBusiness,
  onTab,
  wallet,
  update,
  initialTab = 'Wallet',
}: {
  initialTab?: (typeof tabs)[number];
  name: string;
  business: string;
  businessId?: string | null;
  close: () => void;
  onBusiness: () => void;
  onTab: (tab: WorkspaceTab) => void;
  wallet: WalletState;
  update: (value: WalletState) => void;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>(initialTab);
  const [screen, setScreen] = useState<
    'main' | 'plans' | 'invoices' | 'invoice'
  >('main');
  const [panel, setPanel] = useState<Panel>(null);
  const [input, setInput] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [creditPackages, setCreditPackages] = useState<CreditPackage[]>([]);
  useEffect(() => {
    let live = true;
    authApi
      .me()
      .then(u => {
        if (live && u.email) setBillingEmail(u.email);
      })
      .catch(() => undefined);
    billingApi
      .creditPackages()
      .then(res => {
        if (!live) return;
        const list = res.packages ?? res.items ?? [];
        setCreditPackages(list);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  const [selected, setSelected] = useState<Entry>();
  const [invoice, setInvoice] = useState(6);
  const [year, setYear] = useState(2026);
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState('Last 7 days');
  const [chartPeriod, setChartPeriod] = useState('Last 30 days');
  const [kind, setKind] = useState('All');
  const [sort, setSort] = useState('Latest');
  const [yearly, setYearly] = useState(false);
  const [plan, setPlan] = useState<Plan>();
  const [report, setReport] = useState(false);
  const [note, setNote] = useState('');
  const [savedReport, setSavedReport] = useState(false);
  const amount = Number(input);
  const topupValid =
    /^\d+(\.\d{1,2})?$/.test(input) && amount >= 5000 && amount <= 2000000;
  const creditsValid =
    /^\d+$/.test(input) &&
    Number.isSafeInteger(amount) &&
    amount > 0 &&
    amount * 10 <= wallet.balance;
  const price = (p: Plan) => (yearly ? p.price * 12 * 0.8 : p.price);
  const cycle = yearly ? 'year' : 'month';
  const go = (next: typeof tab) => {
    setTab(next);
    setScreen('main');
  };
  async function refreshFromServer() {
    const [w, cr] = await Promise.allSettled([
      billingApi.wallet(),
      billingApi.credits(),
    ]);
    update({
      ...wallet,
      balance:
        w.status === 'fulfilled'
          ? w.value.available_minor / 100
          : wallet.balance,
      credits: cr.status === 'fulfilled' ? cr.value : wallet.credits,
      purchased:
        cr.status === 'fulfilled' ? cr.value.purchased : wallet.purchased,
    });
  }
  async function buy(type: 'Top-up' | 'Credits') {
    if (type === 'Top-up' ? !topupValid : !creditsValid) return;
    try {
      let order;
      if (type === 'Top-up') {
        const email = billingEmail.trim();
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
          throw new Error('Enter a valid billing email for Paystack checkout.');
        }
        order = await ordersApi.fundWallet(String(amount), email);
      } else {
        const matched = creditPackages.find(p => p.credits === amount);
        const pkg = matched ?? creditPackages[0];
        const expectedMinor = pkg ? pkg.amount_minor : Math.round(amount * 1000);
        const expectedCredits = pkg ? pkg.credits : amount;
        order = await ordersApi.buyCredits(expectedCredits, {
          packageId: pkg?.id,
          expectedAmountMinor: expectedMinor,
        });
      }
      if (type === 'Top-up') {
        if (!order.checkout_url)
          throw new Error(
            order.checkout_error || 'Payment could not be started.',
          );
        // The payment page belongs to the payment provider; we only read the result afterwards.
        await InAppBrowser.open(order.checkout_url);
        const result = await ordersApi.verify(order.id);
        await refreshFromServer();
        if (result.status === 'paid' || result.status === 'succeeded') {
          setSelected({
            id: order.id,
            title: 'Wallet top-up',
            kind: 'Top-up',
            amount,
            detail: 'Paystack checkout',
            date: new Date(),
          });
          toast.success('Wallet funded');
          setPanel('done');
        } else
          toast.info(
            'Payment not confirmed yet',
            'It will show here once it clears.',
          );
      } else {
        await refreshFromServer();
        setSelected({
          id: order.id,
          title: 'AI credits purchase',
          kind: 'Credits',
          amount: amount * 10,
          detail: `${amount.toLocaleString('en-NG')} AI credits`,
          date: new Date(),
        });
        toast.success('Credits added');
        setPanel('done');
      }
    } catch (e) {
      toast.error(
        'Could not complete that',
        e instanceof Error ? e.message : undefined,
      );
    }
  }
  async function changePlan() {
    if (!plan) return;
    try {
      if (plan.name.toLowerCase() === 'free') {
        await ordersApi.cancelPlan();
      } else {
        const email = billingEmail.trim();
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
          throw new Error('Enter a valid billing email for Paystack checkout.');
        }
        const order = await ordersApi.subscribe(
          plan.name.toLowerCase(),
          yearly ? 'yearly' : 'monthly',
          businessId ? [businessId] : [],
          email,
        );
        if (order.checkout_url) {
          await InAppBrowser.open(order.checkout_url);
          await ordersApi.verify(order.id);
        }
      }
      update({ ...wallet, scheduled: { plan, yearly } });
      setPanel('planDone');
    } catch (e) {
      toast.error(
        'Could not change your plan',
        e instanceof Error ? e.message : undefined,
      );
    }
  }
  function receipt(entry: Entry) {
    share(
      'Jujo preview receipt',
      `JUJO · RECEIPT\n${entry.id}\n${entry.title}\n${date(
        entry.date,
      )}\n${money(Math.abs(entry.amount))}`,
    );
  }
  function invoiceText(month: number) {
    return `${invoiceId(month)} · JUJO Growth · Monthly\nIssued ${
      months[month - 1]
    } 20, 2026\nBilled to ${business || name}\nTotal paid ${money(20000)}`;
  }
  const demoEnd = Math.max(
    new Date(2026, 5, 21).getTime(),
    ...wallet.entries.map(entry => entry.date.getTime()),
  );
  const inPeriod =
    period === 'All time'
      ? wallet.entries
      : wallet.entries.filter(
          entry =>
            demoEnd - entry.date.getTime() <
              (period === 'Last 7 days' ? 7 : 30) * 86400000 ||
            (entry.id.startsWith('TXN-') &&
              new Date(2026, 5, 21).getTime() - entry.date.getTime() <
                (period === 'Last 7 days' ? 7 : 30) * 86400000),
        );
  const shown = inPeriod
    .filter(
      entry =>
        (kind === 'All' || entry.kind === kind) &&
        [entry.title, entry.id, entry.detail]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'Highest amount'
        ? Math.abs(b.amount) - Math.abs(a.amount)
        : sort === 'Oldest'
        ? a.date.getTime() - b.date.getTime()
        : b.date.getTime() - a.date.getTime(),
    );
  const openEntry = (entry: Entry) => {
    setSelected(entry);
    setReport(false);
    setNote('');
    setSavedReport(false);
    setPanel('transaction');
  };
  const openInvoice = (month: number) => {
    setInvoice(month);
    setScreen('invoice');
  };
  const screenTitle =
    screen === 'plans'
      ? 'Change plan'
      : screen === 'invoices'
      ? 'Invoices'
      : 'Invoice';
  const sheetTitle =
    panel === 'topup'
      ? 'Top-up wallet'
      : panel === 'credits' || panel === 'quote'
      ? 'Purchase AI credits'
      : panel === 'done'
      ? selected?.kind === 'Credits'
        ? 'Credits added'
        : 'Wallet funded'
      : panel === 'transaction'
      ? 'Transaction details'
      : panel === 'plan'
      ? `Switch to JUJO ${plan?.name}`
      : panel === 'planDone'
      ? 'Plan updated'
      : panel === 'period'
      ? 'Filter by date'
      : panel === 'filter'
      ? 'Filter transactions'
      : panel === 'sort'
      ? 'Sort transactions'
      : '';
  return (
    <SafeAreaView style={s.safe}>
      {screen === 'main' ? (
        <WorkspaceHeader name={name} onOpenBusiness={onBusiness} />
      ) : (
        <View style={s.header}>
          <Pressable
            accessibilityLabel="Back"
            style={s.back}
            onPress={() =>
              setScreen(screen === 'invoice' ? 'invoices' : 'main')
            }
          >
            <Icon name="back" size={20} />
          </Pressable>
          <Text style={s.heading}>{screenTitle}</Text>
        </View>
      )}
      <ScrollView
        key={screen + tab}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {screen === 'main' && (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.chips}
            >
              {tabs.map(label => (
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === label }}
                  key={label}
                  style={[s.pill, tab === label && s.dark]}
                  onPress={() => go(label)}
                >
                  <Text style={tab === label ? s.white : s.label}>{label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={s.group}>
              <Text style={s.title}>
                {tab === 'Wallet' ? 'Wallet overview' : tab}
              </Text>
              <Copy>
                {tab === 'Wallet'
                  ? 'Fund your Naira wallet and buy AI credits for your business.'
                  : tab === 'Transactions'
                  ? 'Every top-up, payment and AI credit purchase across your JUJO wallet.'
                  : 'Manage your plan and invoices.'}
              </Copy>
            </View>
            {tab === 'Wallet' && (
              <>
                <Card tone="dark">
                  <View style={s.row}>
                    <Text style={s.white}>Naira wallet</Text>
                    <Text style={s.lightPill}>NGN</Text>
                  </View>
                  <Text style={[s.amount, s.white]}>
                    {money(wallet.balance)}
                  </Text>
                  <Copy light>
                    Money available for AI credits, campaigns and your plan.
                  </Copy>
                  <Button
                    label="+  Add money"
                    press={() => {
                      setInput('');
                      setPanel('topup');
                    }}
                  />
                </Card>
                <Card tone="mint">
                  <View style={s.row}>
                    <Text style={s.green}>AI credits</Text>
                    <Text style={s.badge}>Available</Text>
                  </View>
                  <Text style={s.amount}>
                    {(wallet.credits
                      ? wallet.credits.available
                      : 120 + wallet.purchased
                    ).toLocaleString()}{' '}
                    <Text style={s.copy}>credits</Text>
                  </Text>
                  <Copy>
                    {(wallet.credits?.subscription ?? 120).toLocaleString()}{' '}
                    from your plan ·{' '}
                    {(
                      wallet.credits?.purchased ?? wallet.purchased
                    ).toLocaleString()}{' '}
                    purchased
                  </Copy>
                  <Button
                    label="+  Add credits"
                    press={() => {
                      setInput('');
                      setPanel('credits');
                    }}
                  />
                </Card>
                <Card>
                  <View style={s.row}>
                    <View>
                      <Text style={s.heading}>Spending overview</Text>
                      <Copy>{chartPeriod}</Copy>
                    </View>
                    <Pressable
                      style={s.pill}
                      onPress={() => setPanel('period')}
                    >
                      <Text>{chartPeriod} ⌄</Text>
                    </Pressable>
                  </View>
                  <View style={s.chart} accessibilityLabel="Spending chart">
                    {(chartPeriod === 'Last 7 days'
                      ? [36, 50, 41, 65, 56, 80, 100]
                      : [34, 47, 38, 61, 49, 73, 67, 53, 85, 76, 95, 104]
                    ).map((height, i) => (
                      <View
                        key={i}
                        style={[
                          s.bar,
                          {
                            height,
                            backgroundColor: i % 2 ? '#2BC343' : '#439560',
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={s.row}>
                    {(chartPeriod === 'Last 7 days'
                      ? ['Jun 15', 'Jun 18', 'Jun 21']
                      : ['Jun 1', 'Jun 8', 'Jun 15', 'Jun 22', 'Jun 30']
                    ).map(label => (
                      <Copy key={label}>{label}</Copy>
                    ))}
                  </View>
                </Card>
                <Card>
                  <View style={s.row}>
                    <Text style={s.heading}>Recent transactions</Text>
                    <Pressable onPress={() => go('Transactions')}>
                      <Text style={s.green}>View all</Text>
                    </Pressable>
                  </View>
                  {wallet.entries.slice(0, 4).map(entry => (
                    <Pressable
                      key={entry.id}
                      style={[s.row, s.divider]}
                      onPress={() => openEntry(entry)}
                    >
                      <View style={s.flex}>
                        <Text style={s.value}>{entry.title}</Text>
                        <Copy>
                          {date(entry.date)} · {entry.detail}
                        </Copy>
                      </View>
                      <Text style={entry.amount > 0 ? s.green : s.value}>
                        {money(entry.amount)}
                      </Text>
                    </Pressable>
                  ))}
                </Card>
              </>
            )}
            {tab === 'Transactions' && (
              <>
                <View style={[s.row, s.right]}>
                  <Copy>Filter by:</Copy>
                  <Pressable style={s.pill} onPress={() => setPanel('period')}>
                    <Text>{period} ⌄</Text>
                  </Pressable>
                </View>
                <Button
                  label="Download statement"
                  outline
                  press={() =>
                    share(
                      'Jujo preview statement',
                      `JUJO · STATEMENT · ${period}\n` +
                        inPeriod
                          .map(
                            entry =>
                              `${date(entry.date)} · ${entry.title} · ${money(
                                entry.amount,
                              )}`,
                          )
                          .join('\n'),
                    )
                  }
                />
                <View style={s.stats}>
                  {(['Top-up', 'Expense', 'Credits'] as const).map(label => (
                    <View style={s.stat} key={label}>
                      <Copy>
                        {label === 'Credits' ? 'Credit purchased' : label}
                      </Copy>
                      <Text
                        style={s.value}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {money(
                          inPeriod
                            .filter(
                              entry => entry.kind === label && !entry.failed,
                            )
                            .reduce(
                              (sum, entry) => sum + Math.abs(entry.amount),
                              0,
                            ),
                        )}
                      </Text>
                    </View>
                  ))}
                </View>
                <View style={s.row}>
                  <View style={s.search}>
                    <Icon name="search" size={17} />
                    <TextInput
                      accessibilityLabel="Search transactions"
                      value={query}
                      onChangeText={setQuery}
                      placeholder="Search"
                      style={s.searchInput}
                    />
                  </View>
                  <Pressable
                    accessibilityLabel="Filter transactions"
                    style={s.pill}
                    onPress={() => setPanel('filter')}
                  >
                    <Text>{kind === 'All' ? 'Filter' : kind}</Text>
                  </Pressable>
                </View>
                <Pressable
                  style={[s.pill, s.start]}
                  onPress={() => setPanel('sort')}
                >
                  <Text>Sort by: {sort} ⌄</Text>
                </Pressable>
                {shown.map(entry => (
                  <Pressable key={entry.id} onPress={() => openEntry(entry)}>
                    <Card>
                      <View style={s.row}>
                        <View style={s.mark}>
                          <Text style={s.green}>
                            {entry.kind === 'Top-up'
                              ? '↓'
                              : entry.kind === 'Credits'
                              ? '✦'
                              : '↗'}
                          </Text>
                        </View>
                        <View style={s.flex}>
                          <Text style={s.value}>{entry.title}</Text>
                          <Copy>{entry.detail}</Copy>
                        </View>
                        <View style={s.end}>
                          <Text style={s.value}>
                            {money(Math.abs(entry.amount))}
                          </Text>
                          <Text style={[s.badge, entry.failed && s.failed]}>
                            {entry.failed ? 'Failed' : 'Successful'}
                          </Text>
                        </View>
                      </View>
                      <View style={[s.row, s.divider]}>
                        <Copy>{entry.id}</Copy>
                        <Copy>{date(entry.date)}</Copy>
                      </View>
                    </Card>
                  </Pressable>
                ))}
                {!shown.length && (
                  <Card>
                    <Copy>No matching transactions</Copy>
                  </Card>
                )}
              </>
            )}
            {tab === 'Billing & subscription' && (
              <>
                <Card tone="dark">
                  <View style={s.row}>
                    <Copy light>Current plan</Copy>
                    <Text style={s.badge}>● Active</Text>
                  </View>
                  <Text style={[s.title, s.white]}>Growth</Text>
                  <Copy light>₦20,000 / month · Renews Jul 20, 2026</Copy>
                  {wallet.scheduled && (
                    <Copy light>
                      {wallet.scheduled.plan.name} scheduled ·{' '}
                      {wallet.scheduled.yearly ? 'Yearly' : 'Monthly'}
                    </Copy>
                  )}
                  <Button
                    label="⇄  Change plan"
                    press={() => setScreen('plans')}
                  />
                </Card>
                <Card tone="mint">
                  <Copy>Next payment</Copy>
                  <Text style={s.title}>
                    {money(
                      wallet.scheduled
                        ? wallet.scheduled.yearly
                          ? wallet.scheduled.plan.price * 12 * 0.8
                          : wallet.scheduled.plan.price
                        : 20000,
                    )}
                  </Text>
                  <Copy>Jul 20, 2026 · Naira wallet</Copy>
                  <Button label="View invoice" press={() => openInvoice(6)} />
                </Card>
                <Card>
                  <Text style={s.heading}>This month’s usage</Text>
                  {[
                    ['Credit usage', 230, 350],
                    ['Team members', 3, 5],
                    ['Connected social accounts', 4, 6],
                  ].map(([label, used, total]) => (
                    <View key={label} style={s.group}>
                      <Row
                        label={String(label)}
                        value={`${used} of ${total}`}
                      />
                      <View style={s.track}>
                        <View
                          style={[
                            s.progress,
                            {
                              width: `${(Number(used) / Number(total)) * 100}%`,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ))}
                  <Copy>AI credits reset on July 1.</Copy>
                </Card>
                <Card>
                  <View style={s.row}>
                    <Text style={s.heading}>Recent invoices</Text>
                    <Pressable onPress={() => setScreen('invoices')}>
                      <Text style={s.green}>View all</Text>
                    </Pressable>
                  </View>
                  {invoices.slice(0, 3).map(month => (
                    <Pressable
                      key={month}
                      onPress={() => openInvoice(month)}
                      style={[s.row, s.divider]}
                    >
                      <View style={s.flex}>
                        <Text style={s.value}>{invoiceId(month)}</Text>
                        <Copy>
                          {months[month - 1]} 20, 2026 · JUJO Growth · Monthly
                        </Copy>
                      </View>
                      <View style={s.end}>
                        <Text style={s.value}>{money(20000)}</Text>
                        <Text style={s.badge}>Paid</Text>
                      </View>
                    </Pressable>
                  ))}
                </Card>
              </>
            )}
          </>
        )}
        {screen === 'plans' && (
          <>
            <View style={s.group}>
              <Text style={s.title}>Choose your plan</Text>
              <Copy>Choose a change for the next billing date.</Copy>
            </View>
            <View style={s.chips}>
              {['Monthly', 'Yearly · Save 20%'].map((label, i) => (
                <Pressable
                  key={label}
                  style={[s.period, yearly === !!i && s.activePeriod]}
                  onPress={() => setYearly(!!i)}
                >
                  <Text style={yearly === !!i ? s.green : s.label}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {plans.map(item => (
              <Card
                key={item.name}
                tone={item.name === 'Growth' ? 'mint' : undefined}
              >
                <Text style={s.heading}>{item.name}</Text>
                <Text style={s.green}>{item.copy}</Text>
                <Text style={s.heading}>
                  {money(price(item))}
                  <Text style={s.copy}> / {cycle}</Text>
                </Text>
                {item.items.map(feature => (
                  <Copy key={feature}>✓ {feature}</Copy>
                ))}
                <Button
                  outline={item.name === 'Starter' || item.name === 'Free'}
                  disabled={item.name === 'Growth' && !yearly}
                  label={
                    item.name === 'Growth' && !yearly
                      ? 'Your current plan'
                      : item.name === 'Pro'
                      ? 'Upgrade to Pro'
                      : `Switch to ${item.name}`
                  }
                  press={() => {
                    setPlan(item);
                    setPanel('plan');
                  }}
                />
              </Card>
            ))}
            <Card>
              <Text style={s.heading}>
                Wallet funds and AI credits are separate
              </Text>
              <Copy>Plan changes leave both balances unchanged.</Copy>
            </Card>
          </>
        )}
        {screen === 'invoices' && (
          <>
            <View style={s.row}>
              <Text style={s.title}>Invoices</Text>
              <Pressable
                style={s.pill}
                onPress={() =>
                  notify(
                    'Invoice year',
                    undefined,
                    [2026, 2025].map(value => ({
                      text: String(value),
                      onPress: () => setYear(value),
                    })),
                  )
                }
              >
                <Text>{year} ⌄</Text>
              </Pressable>
            </View>
            <Copy>Receipts for every subscription payment.</Copy>
            <Button
              outline
              disabled={year !== 2026}
              label="Share all invoices"
              press={() =>
                share(
                  'Jujo preview invoices',
                  invoices.map(invoiceText).join('\n\n'),
                )
              }
            />
            {year === 2026 ? (
              invoices.map(month => (
                <Pressable key={month} onPress={() => openInvoice(month)}>
                  <Card>
                    <View style={s.row}>
                      <Text style={s.value}>{invoiceId(month)}</Text>
                      <Text style={s.badge}>Paid</Text>
                    </View>
                    <Copy>
                      {months[month - 1]} 20 – {months[month]} 19, 2026 · JUJO
                      Growth · Monthly
                    </Copy>
                    <Row
                      label={`Issued ${months[month - 1]} 20, 2026`}
                      value={money(20000)}
                    />
                  </Card>
                </Pressable>
              ))
            ) : (
              <Card>
                <Copy>No invoices in {year}</Copy>
              </Card>
            )}
            <Copy>
              {year === 2026
                ? `Showing 6 of 6 invoices · Total paid ${money(120000)}`
                : 'Showing 0 invoices'}
            </Copy>
          </>
        )}
        {screen === 'invoice' && (
          <>
            <Text style={s.title}>Invoice {invoiceId(invoice)}</Text>
            <Copy>
              JUJO Growth · Monthly · {months[invoice - 1]} 20 –{' '}
              {months[invoice]} 19, 2026
            </Copy>
            <Button
              label="Share invoice"
              press={() => share('Jujo preview invoice', invoiceText(invoice))}
            />
            <Card>
              <Text style={s.heading}>Payment</Text>
              <Row label={invoiceId(invoice)} value="Paid" />
              <Row
                label="Paid on"
                value={`${months[invoice - 1]} 20, 2026 · 9:00 AM`}
              />
              <Row label="Issued" value={`${months[invoice - 1]} 20, 2026`} />
              <Row label="Payment method" value="Naira wallet · NGN" />
              {invoice === 6 && (
                <Row label="Transaction ID" value="TXN-00246" />
              )}
            </Card>
            <View style={s.stats}>
              <View style={s.stat}>
                <Copy>BILLED TO</Copy>
                <Text style={s.value}>
                  {business || name || 'Your business'}
                </Text>
              </View>
              <View style={s.stat}>
                <Copy>ISSUED BY</Copy>
                <Text style={s.value}>JUJO</Text>
              </View>
            </View>
            <Card>
              <Text style={s.heading}>Items</Text>
              <Row label="JUJO Growth · Monthly" value={money(20000)} />
              <View style={s.divider} />
              <Row label="Subtotal" value={money(20000)} />
              <Row label="Tax" value={money(0)} />
              <View style={s.divider} />
              <Row label="Total paid" value={money(20000)} />
            </Card>
            <Copy>Issued by JUJO</Copy>
          </>
        )}
      </ScrollView>
      {screen === 'main' && (
        <BottomNavigation
          selected="More"
          onSelect={next => {
            onTab(next);
          }}
        />
      )}
      <Sheet
        visible={panel !== null}
        title={sheetTitle}
        onClose={() => setPanel(null)}
      >
        <View style={s.group}>
          {(panel === 'topup' || panel === 'credits' || panel === 'quote') && (
            <>
              <Copy>
                {panel === 'topup'
                  ? `Available balance · ${money(wallet.balance)}`
                  : 'Choose how many credits you need. Review the quote before paying from your Naira wallet.'}
              </Copy>
              <View style={s.inputBox}>
                <Text style={s.label}>
                  {panel === 'topup' ? 'AMOUNT (NGN)' : 'CREDITS TO PURCHASE'}
                </Text>
                <TextInput
                  accessibilityLabel={
                    panel === 'topup'
                      ? 'Amount in Naira'
                      : 'Credits to purchase'
                  }
                  style={s.input}
                  keyboardType={
                    panel === 'topup' ? 'decimal-pad' : 'number-pad'
                  }
                  value={formatAmountInput(input, panel === 'topup')}
                  placeholder={panel === 'topup' ? '₦0.00' : '0'}
                  onChangeText={value => {
                    const clean = stripAmount(value)
                      .replace(panel === 'topup' ? /[^\d.]/g : /\D/g, '')
                      .slice(0, 12);
                    setInput(clean);
                    if (panel === 'quote') setPanel('credits');
                  }}
                />
              </View>
              <View style={s.stats}>
                {(panel === 'topup'
                  ? [10000, 25000, 50000]
                  : [200, 500, 800]
                ).map(preset => (
                  <Pressable
                    key={preset}
                    style={[s.stat, amount === preset && s.mint]}
                    onPress={() => {
                      setInput(String(preset));
                      if (panel === 'quote') setPanel('credits');
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={s.value}
                    >
                      {panel === 'topup'
                        ? '₦' + preset.toLocaleString()
                        : preset + ' credits'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {panel === 'topup' ? (
                <>
                  <View style={s.inputBox}>
                    <Text style={s.label}>BILLING EMAIL (PAYSTACK RECEIPT)</Text>
                    <TextInput
                      accessibilityLabel="Billing email"
                      style={s.input}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      value={billingEmail}
                      placeholder="you@yourbusiness.com"
                      onChangeText={setBillingEmail}
                    />
                  </View>
                  <Copy>Minimum top-up ₦5,000 · Maximum ₦2,000,000.</Copy>
                  <Button
                    label="Top up →"
                    disabled={!topupValid || !billingEmail.trim()}
                    press={() => buy('Top-up')}
                  />
                </>
              ) : panel === 'quote' ? (
                <>
                  <Card tone="mint">
                    <Text style={s.value}>◉ Pay from Naira wallet</Text>
                    <Copy>{money(wallet.balance)} available</Copy>
                  </Card>
                  <Card tone="gray">
                    <Copy>PURCHASE SUMMARY</Copy>
                    <Row
                      label={`${amount} credits × ₦10.00`}
                      value={money(amount * 10)}
                    />
                    <Row
                      label="Balance after purchase"
                      value={money(wallet.balance - amount * 10)}
                    />
                    <Row label="Total to pay" value={money(amount * 10)} />
                  </Card>
                  <Button
                    label={`Buy ${amount} credits`}
                    disabled={!creditsValid}
                    press={() => buy('Credits')}
                  />
                </>
              ) : (
                <>
                  <Copy>
                    {amount * 10 > wallet.balance
                      ? 'Insufficient Naira wallet balance.'
                      : '₦10 per credit.'}
                  </Copy>
                  <Button
                    label="Continue →"
                    disabled={!creditsValid}
                    press={() => setPanel('quote')}
                  />
                </>
              )}
            </>
          )}
          {panel === 'done' && (
            <>
              <View style={s.success}>
                <Text style={s.check}>✓</Text>
                <Text style={s.heading}>
                  {selected?.kind === 'Credits'
                    ? 'Credit purchase successful'
                    : 'Wallet top-up successful'}
                </Text>
                <Copy>
                  {selected?.kind === 'Credits'
                    ? `${amount.toLocaleString('en-NG')} AI credits added to your account.`
                    : `${money(selected?.amount ?? amount)} added to your Naira wallet.`}
                </Copy>
              </View>
              <Button label="Continue" press={() => setPanel(null)} />
              {selected && (
                <Button
                  label="Share receipt"
                  outline
                  press={() => receipt(selected)}
                />
              )}
            </>
          )}
          {panel === 'transaction' && selected && (
            <>
              <Copy>{date(selected.date)}</Copy>
              <Text style={s.amount}>{money(selected.amount)}</Text>
              <Card tone="gray">
                <Row label="Type" value={selected.kind} />
                <Row label="Details" value={selected.detail} />
                <Row
                  label="Status"
                  value={selected.failed ? 'Failed' : 'Successful'}
                />
                <Row label="Transaction ID" value={selected.id} />
              </Card>
              <Button
                label="Share receipt"
                disabled={selected.failed}
                press={() => receipt(selected)}
              />
              {report ? (
                <>
                  <TextInput
                    accessibilityLabel="Describe the issue"
                    style={s.inputBox}
                    multiline
                    value={note}
                    onChangeText={setNote}
                    placeholder="Describe the issue"
                  />
                  <Button
                    label="Save report draft"
                    outline
                    disabled={!note.trim()}
                    press={() => {
                      setSavedReport(true);
                      setReport(false);
                    }}
                  />
                </>
              ) : (
                <Button
                  outline
                  label={savedReport ? 'Edit report draft' : 'Report a problem'}
                  press={() => setReport(true)}
                />
              )}{' '}
              {savedReport && <Copy>Report draft is ready in this sheet.</Copy>}
            </>
          )}
          {panel === 'period' &&
            (tab === 'Wallet'
              ? ['Last 7 days', 'Last 30 days']
              : ['Last 7 days', 'Last 30 days', 'All time']
            ).map(option => (
              <Button
                key={option}
                outline
                label={option}
                press={() => {
                  if (tab === 'Wallet') setChartPeriod(option);
                  else setPeriod(option);
                  setPanel(null);
                }}
              />
            ))}
          {panel === 'filter' &&
            ['All', 'Top-up', 'Expense', 'Credits'].map(option => (
              <Button
                key={option}
                outline={kind !== option}
                label={option}
                press={() => {
                  setKind(option);
                  setPanel(null);
                }}
              />
            ))}
          {panel === 'sort' &&
            ['Latest', 'Oldest', 'Highest amount'].map(option => (
              <Button
                key={option}
                outline={sort !== option}
                label={option}
                press={() => {
                  setSort(option);
                  setPanel(null);
                }}
              />
            ))}
          {panel === 'plan' && plan && (
            <>
              <Text style={s.green}>CHANGE PLAN</Text>
              <Copy>{plan.copy}</Copy>
              <Card tone="gray">
                <Row
                  label="Current plan"
                  value="JUJO Growth · ₦20,000 / month"
                />
                <Row
                  label="New plan"
                  value={`JUJO ${plan.name} · ${money(price(plan))} / ${cycle}`}
                />
                <Row
                  label="Billing cycle"
                  value={yearly ? 'Yearly' : 'Monthly'}
                />
                <Row label="Starts" value="Jul 20, 2026" />
                <Row label="Due today" value={money(0)} />
              </Card>
              <Button
                label="Confirm plan change"
                press={() => void changePlan()}
              />
              <Button label="Cancel" outline press={() => setPanel(null)} />
            </>
          )}
          {panel === 'planDone' && plan && (
            <>
              <View style={s.success}>
                <Text style={s.check}>✓</Text>
                <Text style={s.heading}>You’re moving to JUJO {plan.name}</Text>
                <Copy>
                  Your plan change has been sent. It shows here once the payment
                  clears.
                </Copy>
              </View>
              <Card tone="gray">
                <Row label="New plan" value={plan.name} />
                <Row label="Price" value={`${money(price(plan))} / ${cycle}`} />
                <Row label="First payment" value="Jul 20, 2026" />
              </Card>
              <Button
                label="Back to billing"
                press={() => {
                  setPanel(null);
                  go('Billing & subscription');
                }}
              />
            </>
          )}
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.workspaceCanvas },
  content: { padding: 16, gap: 14, paddingBottom: 24 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    backgroundColor: c.white,
    borderBottomWidth: 1,
    borderColor: c.border,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: 26, fontWeight: '800', color: c.forest },
  amount: { fontSize: 29, fontWeight: '800', color: c.forest },
  heading: { fontSize: 16, fontWeight: '700', color: c.ink },
  copy: { fontSize: 12, lineHeight: 17, color: c.workspaceMuted },
  label: { fontSize: 12, color: c.ink },
  value: { fontSize: 13, fontWeight: '600', color: c.ink, flexShrink: 1 },
  preview: {
    fontSize: 10,
    letterSpacing: 0.4,
    color: c.workspaceGreen,
    fontWeight: '600',
  },
  white: { color: c.white, fontWeight: '600' },
  green: { color: c.workspaceGreen, fontWeight: '600', fontSize: 13 },
  light: { color: '#C5D8CD' },
  lightPill: {
    backgroundColor: '#254236',
    borderRadius: 12,
    color: '#D7E6DD',
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 11,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  right: { justifyContent: 'flex-end' },
  start: { alignSelf: 'flex-start' },
  end: { alignItems: 'flex-end', gap: 4 },
  flex: { flex: 1 },
  group: { gap: 9 },
  chips: { flexDirection: 'row', gap: 7 },
  card: {
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    backgroundColor: c.white,
  },
  dark: { backgroundColor: c.forest, borderColor: c.forest },
  mint: { backgroundColor: '#E7F8EB', borderColor: '#C7E9D0' },
  gray: { backgroundColor: '#F3F6F8', borderColor: '#F3F6F8' },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 20,
    backgroundColor: c.white,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: c.workspaceMint,
    color: c.workspaceGreen,
    fontSize: 11,
  },
  failed: { backgroundColor: '#FDE9ED', color: c.error },
  button: {
    minHeight: 47,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: c.workspaceGreen,
    borderColor: c.workspaceGreen,
    borderWidth: 1,
    borderRadius: 9,
  },
  outline: { backgroundColor: c.white },
  divider: { borderTopWidth: 1, borderColor: c.border, paddingTop: 8 },
  mark: {
    width: 36,
    height: 36,
    backgroundColor: c.workspaceMint,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: { flexDirection: 'row', gap: 7 },
  stat: {
    flex: 1,
    minWidth: 0,
    padding: 9,
    gap: 5,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 11,
    backgroundColor: c.white,
  },
  search: {
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 23,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, minHeight: 42, color: c.ink },
  inputBox: {
    borderWidth: 1,
    borderColor: c.workspaceGreen,
    borderRadius: 10,
    padding: 11,
    minHeight: 54,
  },
  input: { fontSize: 24, fontWeight: '700', paddingVertical: 4, color: c.ink },
  chart: { height: 128, flexDirection: 'row', alignItems: 'flex-end', gap: 5 },
  bar: { flex: 1, borderRadius: 4 },
  track: { height: 5, borderRadius: 4, backgroundColor: '#E3E8EC' },
  progress: { backgroundColor: c.workspaceGreen, height: 5, borderRadius: 4 },
  period: { paddingVertical: 8, paddingHorizontal: 6 },
  activePeriod: { borderBottomColor: c.workspaceGreen, borderBottomWidth: 2 },
  success: { gap: 9, alignItems: 'center', paddingVertical: 14 },
  check: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.workspaceGreen,
    color: c.white,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 44,
    fontWeight: '700',
  },
});
