import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { notify } from '../../components/Toast';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { FilterPill } from '../../components/FilterPill';
import { Icon } from '../../components/Icon';
import { toast } from '../../components/Toast';
import {
  supportApi,
  type SupportCategory,
  type SupportMessage,
  type SupportTicket,
} from '../../lib/api/support';
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import { colors } from '../../theme';
import { BottomNavigation, type WorkspaceTab } from '../home/WorkspaceChrome';
import { Sheet } from '../onboarding/ui';

/*
 * Mobile Support and tickets, mirroring the web support area: contact details, my tickets, a ticket conversation with reply,
 * resolve / reopen, and a new-ticket form. Local preview data only until the support API is connected.
 */

type Status =
  | 'open'
  | 'in_progress'
  | 'awaiting_response'
  | 'resolved'
  | 'closed'
  | 'reopened';
type Message = {
  id: string;
  from: 'you' | 'support';
  text: string;
  at: string;
};
type Ticket = {
  version: number;
  slug: string;
  id: string;
  reference: string;
  subject: string;
  category: string;
  status: Status;
  created: string;
  messages: Message[];
};

const STATUS_LABEL: Record<Status, string> = {
  open: 'Open',
  in_progress: 'In progress',
  awaiting_response: 'Awaiting your reply',
  resolved: 'Resolved',
  closed: 'Closed',
  reopened: 'Reopened',
};
const FILTERS: Array<'All' | Status> = [
  'All',
  'open',
  'in_progress',
  'awaiting_response',
  'resolved',
  'closed',
];

const toMessage = (m: SupportMessage): Message => ({
  id: m.id,
  from: m.kind === 'customer' ? 'you' : 'support',
  text: m.body,
  at: new Date(m.created_at).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }),
});

export function SupportPage({
  onBack,
  onTab,
}: {
  onBack: () => void;
  onTab: (tab: WorkspaceTab) => void;
}) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [categories, setCategories] = useState<SupportCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const toTicket = useCallback(
    (x: SupportTicket, old?: Ticket): Ticket => ({
      id: x.id,
      reference: x.reference,
      subject: x.subject,
      slug: x.category_slug,
      category: x.category_slug.replace(/[-_]/g, ' '),
      status: x.status,
      version: x.version,
      created: new Date(x.last_activity_at || x.created_at).toLocaleDateString(
        'en-NG',
        { day: 'numeric', month: 'short' },
      ),
      messages: old?.messages ?? [],
    }),
    [],
  );
  const loadAll = useCallback(async () => {
    const [list, cats] = await Promise.allSettled([
      supportApi.tickets(),
      supportApi.categories(),
    ]);
    if (list.status === 'fulfilled')
      setTickets(list.value.items.map(x => toTicket(x)));
    else
      toast.error(
        'Could not load your tickets',
        list.reason instanceof Error ? list.reason.message : undefined,
      );
    if (cats.status === 'fulfilled')
      setCategories(cats.value.items.filter(c => c.is_active));
    setLoading(false);
  }, [toTicket]);
  useEffect(() => {
    void loadAll();
  }, [loadAll]);
  async function openTicket(id: string) {
    setActiveId(id);
    setView('detail');
    try {
      const res = await supportApi.messages(id);
      setTickets(old =>
        old.map(x =>
          x.id === id
            ? {
                ...x,
                messages: res.items
                  .filter(m => m.kind === 'customer' || m.kind === 'support')
                  .map(toMessage),
              }
            : x,
        ),
      );
    } catch (error) {
      toast.error(
        'Could not load the conversation',
        error instanceof Error ? error.message : undefined,
      );
    }
  }
  const [view, setView] = useState<'home' | 'detail' | 'new'>('home');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | Status>('All');
  const [query, setQuery] = useState('');
  const [reply, setReply] = useState('');
  const [pick, setPick] = useState<'filter' | 'category' | null>(null);
  const [category, setCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const active = tickets.find(t => t.id === activeId) ?? null;

  const shown = useMemo(
    () =>
      tickets.filter(
        t =>
          (filter === 'All' || t.status === filter) &&
          (!query.trim() ||
            `${t.subject} ${t.reference}`
              .toLowerCase()
              .includes(query.trim().toLowerCase())),
      ),
    [tickets, filter, query],
  );
  const openCount = tickets.filter(
    t => t.status !== 'resolved' && t.status !== 'closed',
  ).length;

  async function sendReply() {
    if (!active || reply.trim().length < 1) return;
    const text = reply.trim();
    try {
      const sent = await supportApi.send(active.id, text);
      const latestList = await supportApi.tickets().catch(() => null);
      const latestServer = latestList?.items.find(item => item.id === active.id);
      setTickets(old =>
        old.map(x =>
          x.id === active.id
            ? {
                ...(latestServer ? toTicket(latestServer, x) : x),
                version: latestServer ? latestServer.version : x.version + 1,
                messages: [...x.messages, toMessage(sent)],
              }
            : x,
        ),
      );
      setReply('');
    } catch (error) {
      toast.error(
        'Could not send your reply',
        error instanceof Error ? error.message : undefined,
      );
    }
  }
  async function setStatus(id: string, status: Status) {
    const current = tickets.find(x => x.id === id);
    if (!current) return;
    try {
      let version = current.version;
      const freshList = await supportApi.tickets().catch(() => null);
      const fresh = freshList?.items.find(item => item.id === id);
      if (fresh) version = fresh.version;
      const next =
        status === 'resolved'
          ? await supportApi.confirmResolution(id, version)
          : await supportApi.reopen(id, version);
      setTickets(old => old.map(x => (x.id === id ? toTicket(next, x) : x)));
      toast.success(
        status === 'resolved' ? 'Ticket marked as resolved' : 'Ticket reopened',
      );
    } catch (error) {
      toast.error(
        'Could not update the ticket',
        error instanceof Error ? error.message : undefined,
      );
    }
  }
  async function createTicket() {
    const cat = categories.find(c => c.name === category);
    if (!cat) return;
    try {
      const created = await supportApi.create({
        subject: subject.trim(),
        description: message.trim(),
        category_slug: cat.slug,
      });
      const ticket = toTicket(created);
      ticket.messages = [
        {
          id: `m${Date.now()}`,
          from: 'you',
          text: message.trim(),
          at: 'Just now',
        },
      ];
      setTickets(old => [ticket, ...old]);
      setSubject('');
      setMessage('');
      setCategory('');
      setActiveId(ticket.id);
      setView('detail');
      toast.success('Ticket sent', `We'll reply on ${created.reference}.`);
    } catch (error) {
      toast.error(
        'Could not create the ticket',
        error instanceof Error ? error.message : undefined,
      );
    }
  }
  const validNew =
    !!category && subject.trim().length >= 4 && message.trim().length >= 10;
  const back = () => {
    if (view === 'home') onBack();
    else setView(view === 'new' ? 'home' : 'home');
  };

  const refresh = usePullToRefresh(loadAll);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <View style={s.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={back}
          hitSlop={10}
        >
          <Icon name="arrowLeft" size={24} color={colors.forest} />
        </Pressable>
        <Icon name="bell" size={22} color={colors.forest} />
      </View>
      <PullToRefresh refresh={refresh}>
        <KeyboardFormScroll
          {...(view === 'home' ? refresh.scrollProps : {})}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          {view === 'home' && (
            <>
              <Text style={s.crumb}>SETTINGS / SUPPORT</Text>
              <Text style={s.h1}>We’re here to help</Text>
              <Text style={s.copy}>
                Need support or have a question? Reach out and we’ll get back to
                you.
              </Text>
              <Card>
                <ContactRow
                  icon="chat"
                  text="support@getjujo.com"
                  onPress={() =>
                    void Linking.openURL('mailto:support@getjujo.com')
                  }
                />
                <ContactRow
                  icon="phone"
                  text="(+234) 700 870 7411"
                  onPress={() => void Linking.openURL('tel:+2347008707411')}
                />
                <ContactRow icon="info" text="Monday to Friday, 9am to 5pm" />
              </Card>
              <Button
                label="Create a support ticket"
                leadingIcon="plus"
                onPress={() => setView('new')}
              />

              <View style={s.listHead}>
                <Text style={s.h2}>My tickets</Text>
                <Text style={s.copy}>{openCount} open</Text>
              </View>
              <View style={s.search}>
                <Icon name="search" size={18} color={colors.forest} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search tickets"
                  placeholderTextColor={colors.muted}
                  style={s.searchInput}
                />
              </View>
              <View style={s.filters}>
                <FilterPill
                  label="Status"
                  value={filter === 'All' ? 'All' : STATUS_LABEL[filter]}
                  onPress={() => setPick('filter')}
                />
              </View>
              {shown.map(t => (
                <Pressable
                  key={t.id}
                  accessibilityRole="button"
                  onPress={() => {
                    void openTicket(t.id);
                  }}
                  style={s.row}
                >
                  <View style={s.rowTop}>
                    <Text style={s.ref}>{t.reference}</Text>
                    <Text style={[s.chip, chipStyle(t.status)]}>
                      {STATUS_LABEL[t.status]}
                    </Text>
                  </View>
                  <Text style={s.rowTitle} numberOfLines={2}>
                    {t.subject}
                  </Text>
                  <Text style={s.help}>
                    {t.category} · {t.created}
                  </Text>
                </Pressable>
              ))}
              {!shown.length && (
                <Text style={s.copy}>
                  {loading
                    ? 'Loading your tickets…'
                    : 'No tickets match. Create one and we’ll look into it.'}
                </Text>
              )}
            </>
          )}

          {view === 'detail' && active && (
            <>
              <Text style={s.crumb}>SUPPORT / TICKET</Text>
              <Text style={s.h1}>{active.subject}</Text>
              <View style={s.rowTop}>
                <Text style={s.ref}>
                  {active.reference} · {active.category}
                </Text>
                <Text style={[s.chip, chipStyle(active.status)]}>
                  {STATUS_LABEL[active.status]}
                </Text>
              </View>
              {active.messages.map(m => (
                <View
                  key={m.id}
                  style={[
                    s.bubble,
                    m.from === 'you' ? s.bubbleYou : s.bubbleSupport,
                  ]}
                >
                  <Text
                    style={[s.bubbleText, m.from === 'you' && s.bubbleTextYou]}
                  >
                    {m.text}
                  </Text>
                  <Text style={[s.bubbleAt, m.from === 'you' && s.bubbleAtYou]}>
                    {m.from === 'you' ? 'You' : 'Jujo support'} · {m.at}
                  </Text>
                </View>
              ))}
              {active.status === 'resolved' || active.status === 'closed' ? (
                <>
                  {active.status === 'resolved' && (
                    <Button
                      label="Yes, it’s resolved"
                      onPress={() =>
                        notify(
                          'Confirm resolution?',
                          'This will close the ticket. You can still reopen it within the reopening window if needed.',
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Confirm',
                              onPress: () => setStatus(active.id, 'resolved'),
                            },
                          ],
                        )
                      }
                    />
                  )}
                  <Button
                    variant="outline"
                    label="Reopen this ticket"
                    onPress={() => setStatus(active.id, 'reopened')}
                  />
                </>
              ) : (
                <>
                  <TextInput
                    value={reply}
                    onChangeText={setReply}
                    placeholder="Write a reply"
                    placeholderTextColor={colors.muted}
                    multiline
                    maxLength={5000}
                    style={[s.input, s.area]}
                  />
                  <Button
                    label="Send reply"
                    icon="arrow"
                    disabled={!reply.trim()}
                    onPress={() => void sendReply()}
                  />
                </>
              )}
            </>
          )}

          {view === 'new' && (
            <>
              <Text style={s.crumb}>SUPPORT / NEW TICKET</Text>
              <Text style={s.h1}>Create a support ticket</Text>
              <Field label="What is it about?">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPick('category')}
                  style={[s.input, s.selectRow]}
                >
                  <Text style={category ? s.inputText : s.placeholder}>
                    {category || 'Choose a category'}
                  </Text>
                  <Icon name="down" size={16} color={colors.forest} />
                </Pressable>
              </Field>
              <Field label="Subject">
                <TextInput
                  value={subject}
                  onChangeText={setSubject}
                  maxLength={200}
                  placeholder="A short description of the issue"
                  placeholderTextColor={colors.muted}
                  style={s.input}
                />
              </Field>
              <Field label="How can we help?">
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  maxLength={5000}
                  multiline
                  placeholder="What were you trying to do? What happened instead? Include any error message."
                  placeholderTextColor={colors.muted}
                  style={[s.input, s.area]}
                />
                <Text style={s.help}>{message.length}/5000</Text>
              </Field>
              <Button
                label="Send ticket"
                icon="arrow"
                disabled={!validNew}
                onPress={() => void createTicket()}
              />
            </>
          )}
        </KeyboardFormScroll>
      </PullToRefresh>
      <BottomNavigation selected="More" onSelect={onTab} />

      <Sheet
        visible={pick !== null}
        onClose={() => setPick(null)}
        title={pick === 'filter' ? 'Status' : 'Category'}
      >
        {(pick === 'filter' ? FILTERS : categories.map(c => c.name)).map(o => {
          const label =
            pick === 'filter'
              ? o === 'All'
                ? 'All'
                : STATUS_LABEL[o as Status]
              : (o as string);
          return (
            <Pressable
              key={String(o)}
              accessibilityRole="button"
              onPress={() => {
                if (pick === 'filter') setFilter(o as 'All' | Status);
                else setCategory(o as string);
                setPick(null);
              }}
              style={s.option}
            >
              <Text style={s.optionText}>{label}</Text>
            </Pressable>
          );
        })}
      </Sheet>
    </SafeAreaView>
  );
}

function chipStyle(status: Status) {
  return status === 'resolved' || status === 'closed'
    ? s.chipDone
    : status === 'awaiting_response'
    ? s.chipWarm
    : s.chipOn;
}
function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      {children}
    </View>
  );
}
function ContactRow({
  icon,
  text,
  onPress,
}: {
  icon: 'chat' | 'phone' | 'info';
  text: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'link' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={s.contact}
    >
      <View style={s.contactIcon}>
        <Icon name={icon} size={16} color={colors.forest} />
      </View>
      <Text style={[s.contactText, !!onPress && s.contactLink]}>{text}</Text>
    </Pressable>
  );
}

const green = '#3A7A43';
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  top: {
    height: 52,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  crumb: { fontSize: 10, color: green, letterSpacing: 0.4, fontWeight: '600' },
  h1: { fontSize: 26, fontWeight: '700', color: colors.forest },
  h2: { fontSize: 18, fontWeight: '700', color: colors.forest },
  copy: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  help: { fontSize: 11, lineHeight: 16, color: colors.workspaceMuted },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 14,
    gap: 12,
  },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  contactIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactText: { fontSize: 14, color: colors.forest },
  contactLink: { color: green, fontWeight: '600' },
  listHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 6,
  },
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
  row: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 12,
    gap: 6,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ref: { fontSize: 11, color: colors.workspaceMuted },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.forest },
  chip: {
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    overflow: 'hidden',
  },
  chipOn: { color: '#1F5E2B', backgroundColor: '#E1F0E4' },
  chipWarm: { color: '#885500', backgroundColor: '#F4E6C4' },
  chipDone: { color: colors.forest, backgroundColor: '#EDF0EE' },
  bubble: { maxWidth: '88%', borderRadius: 12, padding: 12, gap: 6 },
  bubbleYou: { alignSelf: 'flex-end', backgroundColor: green },
  bubbleSupport: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E8EEE9',
  },
  bubbleText: { fontSize: 14, lineHeight: 20, color: colors.forest },
  bubbleTextYou: { color: colors.white },
  bubbleAt: { fontSize: 10, color: colors.workspaceMuted },
  bubbleAtYou: { color: '#D5E8D8' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.forest },
  input: {
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    color: colors.forest,
    fontSize: 14,
    justifyContent: 'center',
  },
  area: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputText: { fontSize: 14, color: colors.forest },
  placeholder: { fontSize: 14, color: colors.muted },
  option: { paddingVertical: 14 },
  optionText: { fontSize: 16, color: colors.forest },
});
