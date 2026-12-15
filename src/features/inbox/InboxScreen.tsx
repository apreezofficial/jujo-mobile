import { useEffect, useMemo, useRef, useState, type ElementRef } from 'react';
import { notify, toast } from '../../components/Toast';
import {
  inboxApi,
  type InboxConversation,
  type InboxMessage,
} from '../../lib/api/inbox';
import { contactsApi } from '../../lib/api/contacts';
import {
  pick,
  isErrorWithCode,
  errorCodes,
} from '@react-native-documents/picker';
import { SwipeSheet } from '../../components/SwipeSheet';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CountryCode } from 'libphonenumber-js';
import { Icon } from '../../components/Icon';
import { PhoneField } from '../../components/PhoneField';
import { normalizePhoneNumber } from '../../lib/phone';
import { colors } from '../../theme';
import {
  BottomNavigation,
  WorkspaceHeader,
  type WorkspaceTab,
} from '../home/WorkspaceChrome';

type Conversation = {
  id: string;
  first: string;
  name: string;
  initials: string;
  preview: string;
  time: string;
  unread: number;
  channel: 'instagram' | 'facebook';
  campaign: string;
};
const clock = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
};
const initialsOf = (n: string) =>
  n
    .replace(/[^A-Za-z ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || '#';
const fromApi = (c: InboxConversation): Conversation => {
  const name = c.contact.display_name || c.contact.phone || 'Customer';
  return {
    id: c.id,
    name,
    initials: initialsOf(name),
    preview: c.latest_message_preview ?? '',
    time: clock(c.last_message_at),
    unread: c.unread_count,
    channel: c.channel === 'instagram' ? 'instagram' : 'facebook',
    campaign: c.campaign?.name ?? '',
    first: c.first_message_at,
  };
};
type InboxView = 'list' | 'chat' | 'details';

export function InboxScreen({
  name,
  onOpenBusiness,
  onOpenCustomers,
  onSelectTab,
  businessId,
}: {
  businessId?: string | null;
  name: string;
  onOpenBusiness: () => void;
  onOpenCustomers: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
}) {
  const [view, setView] = useState<InboxView>('list');
  const composer = useRef<ElementRef<typeof TextInput>>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [rows, setRows] = useState<Conversation[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [thread, setThread] = useState<InboxMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [selected, setSelected] = useState<Conversation>({
    id: '',
    first: '',
    name: '',
    initials: '',
    preview: '',
    time: '',
    unread: 0,
    channel: 'facebook',
    campaign: '',
  });
  useEffect(() => {
    if (!businessId) return;
    let live = true;
    inboxApi
      .conversations(businessId)
      .then(r => live && setRows(r.conversations.map(fromApi)))
      .catch(e =>
        toast.error(
          'Could not load your inbox',
          e instanceof Error ? e.message : undefined,
        ),
      )
      .finally(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, [businessId]);
  async function sendReply() {
    const text = draft.trim();
    if (!text || !businessId || !selected.id || sending) return;
    setSending(true);
    try {
      const sent = await inboxApi.send(businessId, selected.id, text);
      setThread(old =>
        old.some(m => m.id === sent.id) ? old : [...old, sent],
      );
      setRows(old =>
        old.map(r =>
          r.id === selected.id
            ? { ...r, preview: text, time: 'Just now' }
            : r,
        ),
      );
      updateDraft('');
    } catch (e) {
      toast.error(
        'Could not send your reply',
        e instanceof Error ? e.message : undefined,
      );
    } finally {
      setSending(false);
    }
  }
  const refresh = usePullToRefresh(async () => {
    if (!businessId) return;
    try {
      const r = await inboxApi.conversations(businessId);
      setRows(r.conversations.map(fromApi));
    } catch (e) {
      toast.error(
        'Could not refresh',
        e instanceof Error ? e.message : undefined,
      );
    }
  });
  function openThread(row: Conversation) {
    setSelected(row);
    setThread([]);
    setView('chat');
    if (!businessId) return;
    inboxApi
      .thread(businessId, row.id)
      .then(r => {
        setThread(r.messages);
        if (row.unread > 0) {
          void inboxApi.markRead(businessId, row.id).catch(() => undefined);
          setRows(old =>
            old.map(x => (x.id === row.id ? { ...x, unread: 0 } : x)),
          );
        }
      })
      .catch(e =>
        toast.error(
          'Could not open the conversation',
          e instanceof Error ? e.message : undefined,
        ),
      );
  }
  const draft = drafts[selected.id] ?? '';
  function updateDraft(value: string) {
    setDrafts(old => ({ ...old, [selected.id]: value }));
  }
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | 'Unread' | 'Leads'>('All');
  const [contactOpen, setContactOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const filtered = useMemo(
    () =>
      rows.filter(
        row =>
          `${row.name} ${row.preview}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()) &&
          (filter !== 'Unread' || row.unread > 0) &&
          (filter !== 'Leads' || !!row.campaign),
      ),
    [rows, search, filter],
  );
  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {view === 'list' ? (
          <>
            <WorkspaceHeader name={name} onOpenBusiness={onOpenBusiness} />
            <View style={s.flex}>
              <PullToRefresh refresh={refresh}>
                <ScrollView
                  {...refresh.scrollProps}
                  contentContainerStyle={s.listContent}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={s.eyebrow}>PAID ADVERTISING</Text>
                  <Text style={s.title}>Inbox</Text>
                  <Text style={s.lead}>
                    Reply to everyone who messages you from a campaign, all in
                    one place.
                  </Text>
                  <View style={s.searchBox}>
                    <Icon name="search" size={18} color={colors.muted} />
                    <TextInput
                      placeholder="Search messages"
                      placeholderTextColor={colors.muted}
                      value={search}
                      onChangeText={setSearch}
                      style={s.searchInput}
                    />
                  </View>
                  <View style={s.filters}>
                    {(['All', 'Unread', 'Leads'] as const).map(label => (
                      <Pressable
                        key={label}
                        onPress={() => setFilter(label)}
                        style={[s.filter, filter === label && s.filterActive]}
                      >
                        <Text
                          style={[
                            s.filterText,
                            filter === label && s.filterTextActive,
                          ]}
                        >
                          {label}
                          {label === 'All'
                            ? ` · ${rows.length}`
                            : label === 'Unread'
                            ? ` · ${rows.filter(r => r.unread > 0).length}`
                            : ` · ${rows.filter(r => !!r.campaign).length}`}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  {!loaded || filtered.length ? (
                    <View style={s.threadList}>
                      {filtered.map(row => (
                        <Pressable
                          key={row.id}
                          onPress={() => openThread(row)}
                          style={s.threadRow}
                        >
                          <View style={s.contactAvatar}>
                            <Text style={s.contactInitials}>
                              {row.initials}
                            </Text>
                          </View>
                          <View style={s.threadCopy}>
                            <View style={s.threadHeader}>
                              <Text style={s.threadName}>{row.name}</Text>
                              <Text style={s.threadTime}>{row.time}</Text>
                            </View>
                            <Text numberOfLines={2} style={s.threadPreview}>
                              {row.preview}
                            </Text>
                            <View style={s.threadMeta}>
                              <SocialIcon channel={row.channel} />
                              <Text style={s.campaignLabel}>
                                {row.campaign}
                              </Text>
                              <View style={s.metaSpacer} />
                              {row.unread > 0 && (
                                <Text style={s.unread}>{row.unread}</Text>
                              )}
                            </View>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <EmptyInbox
                      onAdd={() => setContactOpen(true)}
                      onImport={async () => {
                        if (!businessId) return;
                        try {
                          const [file] = await pick({
                            allowMultiSelection: false,
                            mode: 'import',
                            type:
                              Platform.OS === 'ios'
                                ? ['public.comma-separated-values-text', 'public.plain-text']
                                : ['text/csv', 'text/plain', 'application/vnd.ms-excel'],
                          });
                          const res = await fetch(file.uri);
                          const csv_text = await res.text();
                          if (!csv_text.trim()) {
                            toast.error('Empty CSV file', 'Choose a CSV with at least a full_name column.');
                            return;
                          }
                          const imported = await contactsApi.importCsv(
                            businessId,
                            {
                              csv_text,
                              dry_run: false,
                              duplicate_policy: 'skip',
                              phone_country: 'NG',
                            },
                          );
                          toast.success(
                            'Contacts imported',
                            `${imported.counts.created} added · ${imported.counts.updated} updated · ${imported.counts.skipped} skipped`,
                          );
                          onOpenCustomers();
                        } catch (err) {
                          if (
                            isErrorWithCode(err) &&
                            (err.code === errorCodes.OPERATION_CANCELED ||
                              err.code === errorCodes.IN_PROGRESS)
                          ) {
                            return;
                          }
                          toast.error(
                            'Could not import contacts',
                            err instanceof Error ? err.message : undefined,
                          );
                        }
                      }}
                    />
                  )}
                </ScrollView>
              </PullToRefresh>
            </View>
            <BottomNavigation selected="Inbox" onSelect={onSelectTab} />
          </>
        ) : view === 'chat' ? (
          <>
            <View style={s.detailHeader}>
              <Pressable onPress={() => setView('list')} style={s.backCircle}>
                <Icon name="back" size={20} />
              </Pressable>
              <Text style={s.detailHeaderTitle}>{selected.name}</Text>
              <Pressable
                onPress={() => setView('details')}
                style={s.backCircle}
              >
                <Text style={s.dots}>•••</Text>
              </Pressable>
            </View>
            <View style={s.flex}>
              <ScrollView contentContainerStyle={s.chatContent}>
                <Pressable
                  onPress={() => setView('details')}
                  style={s.campaignCard}
                >
                  <View style={s.smallAvatar}>
                    <Text style={s.contactInitials}>{selected.initials}</Text>
                  </View>
                  <View style={s.flex}>
                    <Text style={s.threadName}>{selected.name}</Text>
                    <View style={s.inlineMeta}>
                      <SocialIcon channel={selected.channel} />
                      <Text style={s.campaignLabel}>{selected.campaign}</Text>
                    </View>
                  </View>
                  <Text style={s.detailsLink}>Details</Text>
                </Pressable>
                {thread.map((m, idx) => (
                  <Message
                    key={m.id || `msg-${idx}`}
                    incoming={m.direction === 'inbound'}
                    text={
                      m.text ||
                      (Array.isArray(m.attachments) && m.attachments.length
                        ? 'Sent an attachment'
                        : '')
                    }
                    time={clock(m.sent_at ?? m.created_at)}
                  />
                ))}
              </ScrollView>
            </View>
            <View style={s.composer}>
              <TextInput
                ref={composer}
                value={draft}
                onChangeText={updateDraft}
                placeholder="Enter a reply..."
                placeholderTextColor={colors.muted}
                style={s.composerInput}
              />
              <Pressable style={s.attach}>
                <Image
                  source={require('../../assets/figma/image.png')}
                  style={s.attachIcon}
                  resizeMode="contain"
                />
              </Pressable>
              <Pressable onPress={() => void sendReply()} style={s.send}>
                <Text style={s.sendText}>Send</Text>
                <Image
                  source={require('../../assets/figma/send-2.png')}
                  style={s.sendIcon}
                  resizeMode="contain"
                />
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={s.detailHeader}>
              <Pressable onPress={() => setView('chat')} style={s.backCircle}>
                <Icon name="back" size={20} />
              </Pressable>
              <Text style={s.detailHeaderTitle}>Contact details</Text>
            </View>
            <ScrollView contentContainerStyle={s.contactDetailContent}>
              <View style={s.detailCard}>
                <View style={s.bigAvatar}>
                  <Text style={s.bigInitials}>{selected.initials}</Text>
                </View>
                <Text style={s.bigName}>{selected.name}</Text>

                <View style={s.rule} />
                <DetailRow
                  label="Channel"
                  value={
                    selected.channel === 'instagram' ? 'Instagram' : 'Facebook'
                  }
                />
                <DetailRow label="Campaign" value={selected.campaign} />
                <DetailRow
                  label="First message"
                  value={new Date(
                    selected.first || Date.now(),
                  ).toLocaleDateString('en-NG', { dateStyle: 'medium' })}
                />
              </View>
            </ScrollView>
            <View style={s.detailsFooter}>
              <Pressable
                onPress={() =>
                  isSaved ? onOpenCustomers() : setContactOpen(true)
                }
                style={s.saveContact}
              >
                <Image
                  source={require('../../assets/icons/add-circle.png')}
                  style={s.saveContactIcon}
                  resizeMode="contain"
                />
                <Text style={s.sendText}>
                  {isSaved ? 'Saved to Contacts' : 'Save to Contacts'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onSelectTab('Campaign')}
                style={s.viewCampaign}
              >
                <Text style={s.viewCampaignText}>View campaign</Text>
              </Pressable>
            </View>
          </>
        )}
        <ContactSheet
          visible={contactOpen}
          businessId={businessId}
          initialName={view !== 'list' && selected ? selected.name : ''}
          initialHandle=""
          onClose={() => setContactOpen(false)}
          onSaved={() => {
            setIsSaved(true);
            setContactOpen(false);
          }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function EmptyInbox({
  onAdd,
  onImport,
}: {
  onAdd: () => void;
  onImport: () => void;
}) {
  return (
    <View style={s.empty}>
      <Image
        source={require('../../assets/inbox/conversation-empty.png')}
        style={s.emptyImage}
        resizeMode="contain"
      />
      <Text style={s.emptyTitle}>No messages yet</Text>
      <Text style={s.emptyCopy}>
        When someone messages you from a campaign on Instagram, Facebook or
        WhatsApp, the conversation shows up here.
      </Text>
      <Pressable onPress={onAdd} style={s.addContact}>
        <Image
          source={require('../../assets/icons/create.png')}
          style={s.contactAddIcon}
          resizeMode="contain"
        />
        <Text style={s.sendText}>Add a contact</Text>
      </Pressable>
      <Pressable onPress={onImport} style={s.importContact}>
        <Image
          source={require('../../assets/figma/users-01.png')}
          style={s.importIcon}
          resizeMode="contain"
        />
        <Text style={s.importText}>Import contacts</Text>
      </Pressable>
    </View>
  );
}
function SocialIcon({ channel }: { channel: 'instagram' | 'facebook' }) {
  return (
    <Image
      source={
        channel === 'instagram'
          ? require('../../assets/social/instagram.png')
          : require('../../assets/social/facebook.png')
      }
      style={s.socialIcon}
    />
  );
}
function Message({
  incoming,
  text,
  time,
}: {
  incoming: boolean;
  text: string;
  time: string;
}) {
  return (
    <View style={[s.message, incoming ? s.messageIn : s.messageOut]}>
      <Text style={[s.messageText, !incoming && s.messageTextOut]}>{text}</Text>
      <Text style={[s.messageTime, !incoming && s.messageTimeOut]}>{time}</Text>
    </View>
  );
}
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.detailRow}>
      <Text style={s.detailLabel}>{label}</Text>
      <Text style={s.detailValue}>{value}</Text>
    </View>
  );
}
function ContactSheet({
  visible,
  businessId,
  initialName = '',
  initialHandle = '',
  onClose,
  onSaved,
}: {
  visible: boolean;
  businessId?: string | null;
  initialName?: string;
  initialHandle?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState(initialName);
  const [handle, setHandle] = useState(initialHandle);
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<CountryCode>('NG');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (visible) {
      setFullName(initialName);
      setHandle(initialHandle);
      setPhone('');
      setSaving(false);
    }
  }, [visible, initialName, initialHandle]);
  async function save() {
    if (saving) return;
    const normalized = phone.trim() ? normalizePhoneNumber(phone, country) : null;
    if (!fullName.trim()) {
      notify('Add a name', 'Enter the contact’s full name.');
      return;
    }
    if (phone.trim() && !normalized) {
      notify('Check the phone number', 'Enter a valid phone number.');
      return;
    }
    if (!businessId) {
      toast.error('No business selected');
      return;
    }
    setSaving(true);
    try {
      await contactsApi.create(businessId, {
        full_name: fullName.trim(),
        handle: handle.trim() || null,
        phone: normalized,
        phone_country: country,
        is_lead: true,
      });
      toast.success('Contact saved');
      onSaved();
    } catch (err) {
      toast.error(
        'Could not save contact',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={s.modalBackdrop}
      >
        <SwipeSheet onClose={onClose}>
          <View style={s.contactSheet}>
            <View style={s.sheetHandle} />
            <View style={s.sheetHeader}>
              <Text style={s.sheetTitle}>Add new contact</Text>
              <Pressable onPress={onClose} style={s.sheetClose}>
                <Icon name="close" size={19} />
              </Pressable>
            </View>
            <Text style={s.sheetIntro}>
              Save customer details to your business contacts so you can follow
              up easily.
            </Text>
            <Text style={s.formLabel}>Full name</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              style={s.formInput}
              placeholder="Enter full name"
              placeholderTextColor={colors.muted}
            />
            <Text style={s.formLabel}>Handle</Text>
            <TextInput
              value={handle}
              onChangeText={setHandle}
              style={s.formInput}
              placeholder="@username"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
            />
            <PhoneField
              label="Phone"
              value={phone}
              country={country}
              onChange={setPhone}
              onCountryChange={setCountry}
            />
            <Pressable
              disabled={saving}
              onPress={() => void save()}
              style={[s.addContact, saving && { opacity: 0.6 }]}
            >
              <Image
                source={require('../../assets/figma/users-01.png')}
                style={s.contactActionIcon}
                resizeMode="contain"
              />
              <Text style={s.sendText}>
                {saving ? 'Saving…' : 'Save contact'}
              </Text>
            </Pressable>
          </View>
        </SwipeSheet>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  flex: { flex: 1 },
  listContent: { flexGrow: 1, padding: 16, paddingBottom: 24 },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.workspaceGreen,
    marginBottom: 6,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: colors.forest,
  },
  lead: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.workspaceMuted,
    marginTop: 3,
    marginBottom: 17,
  },
  searchBox: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 9,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink, paddingVertical: 0 },
  filters: { flexDirection: 'row', gap: 8, marginVertical: 14 },
  filter: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  filterActive: {
    backgroundColor: colors.workspaceGreen,
    borderColor: colors.workspaceGreen,
  },
  filterText: { fontSize: 13, color: '#514A47' },
  filterTextActive: { color: colors.white },
  threadList: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  threadRow: {
    minHeight: 88,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  contactAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.workspaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  contactInitials: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.workspaceGreen,
  },
  threadCopy: { flex: 1 },
  threadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  threadName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  threadTime: { fontSize: 11, color: colors.workspaceMuted },
  threadPreview: {
    fontSize: 12,
    lineHeight: 18,
    color: '#625B57',
    marginTop: 4,
  },
  threadMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  socialIcon: { width: 16, height: 16 },
  campaignLabel: { fontSize: 11, color: colors.workspaceMuted },
  metaSpacer: { flex: 1 },
  unread: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: colors.workspaceGreen,
    color: colors.white,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 18,
  },
  empty: {
    flexGrow: 1,
    minHeight: 390,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  emptyImage: { width: 112, height: 94, marginBottom: 8 },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#193328',
    textAlign: 'center',
  },
  emptyCopy: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.workspaceMuted,
    textAlign: 'center',
    maxWidth: 300,
    marginTop: 4,
    marginBottom: 44,
  },
  addContact: {
    height: 52,
    borderRadius: 11,
    backgroundColor: colors.workspaceGreen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 15,
    alignSelf: 'stretch',
    marginTop: 18,
  },
  importContact: {
    height: 50,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    alignSelf: 'stretch',
    marginTop: 12,
  },
  importText: { color: colors.workspaceGreen, fontSize: 14 },
  detailHeader: {
    height: 62,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  backCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
    flex: 1,
  },
  dots: { fontSize: 17, color: colors.ink },
  chatContent: { padding: 16, gap: 12, paddingBottom: 18 },
  campaignCard: {
    minHeight: 60,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  smallAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.workspaceMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  detailsLink: { fontSize: 13, color: colors.workspaceGreen },
  today: {
    alignSelf: 'center',
    backgroundColor: '#EDF0EE',
    color: '#6B6461',
    fontSize: 11,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 13,
    overflow: 'hidden',
  },
  message: {
    maxWidth: '82%',
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 5,
  },
  messageIn: { alignSelf: 'flex-start', backgroundColor: colors.white },
  messageOut: {
    alignSelf: 'flex-end',
    backgroundColor: colors.workspaceGreen,
    borderColor: colors.workspaceGreen,
  },
  messageText: { fontSize: 14, lineHeight: 20, color: colors.ink },
  messageTextOut: { color: colors.white },
  messageTime: { fontSize: 11, color: colors.workspaceMuted },
  messageTimeOut: { color: '#D6EADF' },
  suggested: {
    backgroundColor: colors.workspaceMint,
    borderWidth: 1,
    borderColor: '#B9D8C3',
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  suggestedEyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.workspaceGreen,
  },
  suggestedText: { fontSize: 13, lineHeight: 19, color: colors.ink },
  replyActions: { flexDirection: 'row', gap: 8 },
  useReply: {
    backgroundColor: colors.workspaceGreen,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  useReplyText: { fontSize: 13, color: colors.white },
  editReply: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editReplyText: { fontSize: 13, color: colors.workspaceGreen },
  inlineFigmaIcon: { width: 15, height: 15 },
  composer: {
    minHeight: 68,
    padding: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  composerInput: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    flex: 1,
    fontSize: 13,
  },
  attach: { padding: 5 },
  attachIcon: { width: 20, height: 20 },
  sendIcon: { width: 18, height: 18, tintColor: colors.white },
  contactActionIcon: { width: 19, height: 19, tintColor: colors.white },
  saveContactIcon: { width: 19, height: 19, tintColor: colors.white },
  contactAddIcon: { width: 20, height: 20 },
  importIcon: { width: 20, height: 20, tintColor: colors.workspaceGreen },
  send: {
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.workspaceGreen,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sendText: { fontSize: 14, color: colors.white },
  contactDetailContent: { flexGrow: 1, padding: 16 },
  detailCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  bigAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.workspaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  bigInitials: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.workspaceGreen,
  },
  bigName: { fontSize: 18, fontWeight: '600', color: '#193328', marginTop: 8 },
  handle: {
    fontSize: 12,
    color: colors.workspaceMuted,
    marginTop: 4,
    marginBottom: 10,
  },
  rule: {
    height: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
    marginVertical: 3,
  },
  detailRow: {
    minHeight: 42,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailLabel: { fontSize: 13, color: colors.workspaceMuted },
  detailValue: {
    fontSize: 13,
    color: colors.ink,
    textAlign: 'right',
    flexShrink: 1,
  },
  detailsFooter: {
    padding: 14,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  saveContact: {
    height: 54,
    borderRadius: 11,
    backgroundColor: colors.workspaceGreen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  viewCampaign: {
    height: 50,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.workspaceGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewCampaignText: { fontSize: 14, color: colors.workspaceGreen },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,35,22,0.42)',
    justifyContent: 'flex-end',
  },
  contactSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    paddingBottom: 28,
    gap: 8,
  },
  sheetHandle: {
    height: 5,
    width: 42,
    borderRadius: 4,
    backgroundColor: '#D4D9DF',
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: { fontSize: 18, fontWeight: '600', color: colors.ink },
  sheetClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F5F6F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetIntro: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.workspaceMuted,
    marginBottom: 4,
  },
  formLabel: { fontSize: 13, color: colors.ink, marginTop: 4 },
  formInput: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
  },
});
