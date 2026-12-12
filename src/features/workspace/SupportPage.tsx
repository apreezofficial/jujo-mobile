import { useMemo, useState, type ReactNode } from 'react';
import {
  Alert,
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
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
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
const CATEGORIES = [
  'Billing and payments',
  'My account',
  'Create and publish',
  'Campaigns and ads',
  'Something is not working',
  'Other',
];
const FILTERS: Array<'All' | Status> = [
  'All',
  'open',
  'in_progress',
  'awaiting_response',
  'resolved',
  'closed',
];

const SAMPLE: Ticket[] = [
  {
    id: 't1',
    reference: 'JUJO-1042',
    subject: 'Top-up did not show in my wallet',
    category: 'Billing and payments',
    status: 'awaiting_response',
    created: 'Today, 9:12am',
    messages: [
      {
        id: 'm1',
        from: 'you',
        text: 'I topped up ₦20,000 an hour ago but my balance has not changed.',
        at: 'Today, 9:12am',
      },
      {
        id: 'm2',
        from: 'support',
        text: 'Thanks for flagging this. Can you share the time of the payment and the last four digits of the card?',
        at: 'Today, 9:40am',
      },
    ],
  },
  {
    id: 't2',
    reference: 'JUJO-1019',
    subject: 'Instagram post is stuck on scheduled',
    category: 'Create and publish',
    status: 'in_progress',
    created: 'Yesterday',
    messages: [
      {
        id: 'm3',
        from: 'you',
        text: 'My post was meant to go out at 10am but still shows as scheduled.',
        at: 'Yesterday, 11:05am',
      },
      {
        id: 'm4',
        from: 'support',
        text: 'We are checking the connection to your Instagram account and will update you here.',
        at: 'Yesterday, 2:30pm',
      },
    ],
  },
  {
    id: 't3',
    reference: 'JUJO-0987',
    subject: 'Change my business phone number',
    category: 'My account',
    status: 'resolved',
    created: 'Jun 18',
    messages: [
      {
        id: 'm5',
        from: 'you',
        text: 'How do I change the phone number on my business?',
        at: 'Jun 18, 3:15pm',
      },
      {
        id: 'm6',
        from: 'support',
        text: 'You can update it from Business, then Business profile. It is now done for you.',
        at: 'Jun 18, 4:02pm',
      },
    ],
  },
];

export function SupportPage({
  onBack,
  onTab,
}: {
  onBack: () => void;
  onTab: (tab: WorkspaceTab) => void;
}) {
  const [tickets, setTickets] = useState<Ticket[]>(SAMPLE);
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

  function sendReply() {
    if (!active || reply.trim().length < 1) return;
    const text = reply.trim();
    setTickets(old =>
      old.map(t =>
        t.id === active.id
          ? {
              ...t,
              status:
                t.status === 'awaiting_response'
                  ? 'in_progress'
                  : t.status === 'resolved'
                  ? 'reopened'
                  : t.status,
              messages: [
                ...t.messages,
                { id: `m${Date.now()}`, from: 'you', text, at: 'Just now' },
              ],
            }
          : t,
      ),
    );
    setReply('');
  }
  function setStatus(id: string, status: Status) {
    setTickets(old => old.map(t => (t.id === id ? { ...t, status } : t)));
  }
  function createTicket() {
    const ticket: Ticket = {
      id: `t${Date.now()}`,
      reference: `JUJO-${1043 + tickets.length}`,
      subject: subject.trim(),
      category,
      status: 'open',
      created: 'Just now',
      messages: [
        {
          id: `m${Date.now()}`,
          from: 'you',
          text: message.trim(),
          at: 'Just now',
        },
      ],
    };
    setTickets(old => [ticket, ...old]);
    setSubject('');
    setMessage('');
    setCategory('');
    setActiveId(ticket.id);
    setView('detail');
  }
  const validNew =
    !!category && subject.trim().length >= 4 && message.trim().length >= 10;
  const back = () => {
    if (view === 'home') onBack();
    else setView(view === 'new' ? 'home' : 'home');
  };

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
      <KeyboardFormScroll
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
                  setActiveId(t.id);
                  setView('detail');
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
                No tickets match. Create one and we’ll look into it.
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
              <Button
                variant="outline"
                label="Reopen this ticket"
                onPress={() => setStatus(active.id, 'reopened')}
              />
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
                  onPress={sendReply}
                />
                <Button
                  variant="outline"
                  label="Mark as resolved"
                  onPress={() =>
                    Alert.alert(
                      'Mark as resolved?',
                      'You can reopen it later if the problem comes back.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Resolve',
                          onPress: () => setStatus(active.id, 'resolved'),
                        },
                      ],
                    )
                  }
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
              onPress={createTicket}
            />
          </>
        )}
      </KeyboardFormScroll>
      <BottomNavigation selected="More" onSelect={onTab} />

      <Sheet
        visible={pick !== null}
        onClose={() => setPick(null)}
        title={pick === 'filter' ? 'Status' : 'Category'}
      >
        {(pick === 'filter' ? FILTERS : CATEGORIES).map(o => {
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
