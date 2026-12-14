import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { notify, toast } from '../../components/Toast';
import { contactsApi, type ApiContact } from '../../lib/api/contacts';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import {
  PullToRefresh,
  usePullToRefresh,
} from '../../components/PullToRefresh';
import { FilterPill } from '../../components/FilterPill';
import { Icon } from '../../components/Icon';
import { StatCard } from '../../components/StatCard';
import { colors } from '../../theme';
import { BottomNavigation, type WorkspaceTab } from '../home/WorkspaceChrome';
import { Sheet } from '../onboarding/ui';

/* Mobile Customers pages from the Figma frames: empty, list, details and add contact. Local preview data only. */

type Stage = 'New lead' | 'Contacted' | 'Customer';
type Contact = {
  id: string;
  name: string;
  handle: string;
  phone: string;
  stage: Stage;
  source: string;
  campaign: string;
  activity: string;
  firstContact: string;
  location: string;
  note: string;
};

const stageOf = (c: ApiContact): Stage =>
  c.tags.includes('customer')
    ? 'Customer'
    : c.tags.includes('contacted')
    ? 'Contacted'
    : 'New lead';
const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-NG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';
const fromApi = (c: ApiContact): Contact => ({
  id: c.id,
  name: c.full_name,
  handle: c.handle ?? '',
  phone: c.phone ?? '',
  stage: stageOf(c),
  source: c.channel
    ? c.channel.charAt(0).toUpperCase() + c.channel.slice(1)
    : 'Added by you',
  campaign: c.source ?? '',
  activity: c.last_message_at
    ? `Messaged ${when(c.last_message_at)}`
    : `Added ${when(c.created_at)}`,
  firstContact: when(c.first_message_at ?? c.created_at),
  location: c.location ?? '',
  note: '',
});
const toTags = (stage: Stage) =>
  stage === 'Customer'
    ? ['customer']
    : stage === 'Contacted'
    ? ['contacted']
    : [];
const stages: Stage[] = ['New lead', 'Contacted', 'Customer'];
const sources = ['Instagram', 'Facebook', 'WhatsApp', 'Post'];

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0])
      .join('')
      .toUpperCase() || '?'
  );
}

function TopBar({ onBack }: { onBack: () => void }) {
  return (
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
  );
}

function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      {title ? <Text style={s.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.flex}>
      <Text style={s.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[s.field, s.fieldRow]}
      >
        <Text style={value ? s.fieldText : s.placeholder}>
          {value || `Select ${label.toLowerCase()}`}
        </Text>
        <Icon name="down" size={16} color={colors.forest} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map(o => (
          <Pressable
            key={o}
            accessibilityRole="button"
            onPress={() => {
              onChange(o);
              setOpen(false);
            }}
            style={s.optionRow}
          >
            <Text style={s.optionText}>{o}</Text>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

export function CustomersPage({
  onBack,
  onTab,
  onOpenChat,
  onSwitchPage,
  businessId,
}: {
  businessId?: string | null;
  onBack: () => void;
  onTab: (tab: WorkspaceTab) => void;
  onOpenChat: () => void;
  onSwitchPage: (
    page: 'business-profile' | 'brand' | 'catalogue' | 'template',
  ) => void;
}) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  useEffect(() => {
    if (!businessId) return;
    let live = true;
    contactsApi
      .list(businessId)
      .then(r => live && setContacts(r.contacts.map(fromApi)))
      .catch(e =>
        toast.error(
          'Could not load customers',
          e instanceof Error ? e.message : undefined,
        ),
      );
    return () => {
      live = false;
    };
  }, [businessId]);
  const [view, setView] = useState<'list' | 'details' | 'form'>('list');
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = contacts.find(c => c.id === activeId) ?? null;
  const patch = (id: string, change: Partial<Contact>) => {
    setContacts(old => old.map(c => (c.id === id ? { ...c, ...change } : c)));
    if (change.stage && businessId)
      contactsApi
        .patch(businessId, id, {
          tags: toTags(change.stage),
          is_lead: change.stage === 'New lead',
        })
        .catch(e =>
          toast.error(
            'Could not update the contact',
            e instanceof Error ? e.message : undefined,
          ),
        );
  };
  const [editing, setEditing] = useState<Contact | null>(null);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [source, setSource] = useState('All');
  const shown = useMemo(
    () =>
      contacts.filter(c => {
        const text = `${c.name} ${c.handle} ${c.phone}`.toLowerCase();
        return (
          (!query.trim() || text.includes(query.trim().toLowerCase())) &&
          (status === 'All' || c.stage === status) &&
          (source === 'All' || c.source === source)
        );
      }),
    [contacts, query, status, source],
  );
  const leads = contacts.filter(c => c.stage === 'New lead').length;
  const customers = contacts.filter(c => c.stage === 'Customer').length;
  const campaigns = new Set(
    contacts.map(c => c.campaign).filter(c => c !== 'Post'),
  ).size;

  const back = () => {
    if (view === 'list') onBack();
    else setView(view === 'form' && active ? 'details' : 'list');
  };
  const crumb =
    view === 'list' ? 'BUSINESS / WORKSPACE' : 'BUSINESS / CUSTOMERS';

  const refresh = usePullToRefresh(async () => {
    if (!businessId) return;
    try {
      const r = await contactsApi.list(businessId);
      setContacts(r.contacts.map(fromApi));
    } catch (e) {
      toast.error(
        'Could not refresh',
        e instanceof Error ? e.message : undefined,
      );
    }
  });
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <TopBar onBack={back} />
      <PullToRefresh refresh={refresh}>
        <KeyboardFormScroll
          {...(view === 'list' ? refresh.scrollProps : {})}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.crumb}>{crumb}</Text>
          {view === 'list' && (
            <>
              <Text style={s.h1}>Customers</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setMenu(m => !m)}
                style={s.dropdown}
              >
                <Icon name="customers" size={20} color={colors.forest} />
                <Text style={s.dropText}>Customers</Text>
                <Icon name="down" size={18} color={colors.forest} />
              </Pressable>
              {menu && (
                <View style={s.menu}>
                  {(
                    [
                      ['Business profile', 'business-profile'],
                      ['Brand', 'brand'],
                      ['Catalogue', 'catalogue'],
                      ['Template', 'template'],
                    ] as const
                  ).map(([label, key]) => (
                    <Pressable
                      key={key}
                      onPress={() => onSwitchPage(key)}
                      style={s.optionRow}
                    >
                      <Text style={s.optionText}>{label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <View style={s.grid}>
                <StatCard
                  icon="customers"
                  label="Total contacts"
                  value={String(contacts.length)}
                  note={`From ${campaigns} campaigns`}
                />
                <StatCard
                  icon="chat"
                  label="New leads"
                  value={String(leads)}
                  note="This month"
                  tone="blue"
                />
                <StatCard
                  icon="check"
                  label="Customers"
                  value={String(customers)}
                  note="Marked as customers"
                />
                <StatCard
                  icon="performance"
                  label="Reply rate"
                  value="—"
                  note="Not measured yet"
                  tone="sand"
                />
              </View>
              {contacts.length === 0 ? (
                <Card>
                  <View style={s.emptyIcon}>
                    <Icon name="chat" size={22} color={colors.forest} />
                  </View>
                  <Text style={s.cardTitle}>No messages yet</Text>
                  <Text style={s.copy}>
                    People who message you from a campaign or post can be saved
                    here, so you never lose a lead. You can also add contacts
                    yourself.
                  </Text>
                  <Button
                    label="Add new contact"
                    icon="arrow"
                    onPress={() => {
                      setEditing(null);
                      setView('form');
                    }}
                  />
                </Card>
              ) : (
                <>
                  <View style={s.search}>
                    <Icon name="search" size={18} color={colors.forest} />
                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      placeholder="Search customers"
                      placeholderTextColor={colors.muted}
                      style={s.searchInput}
                    />
                  </View>
                  <View style={s.filters}>
                    <FilterPill
                      label="Status"
                      value={status}
                      onPress={() =>
                        setStatus(next(status, ['All', ...stages]))
                      }
                    />
                    <FilterPill
                      label="Source"
                      value={source}
                      onPress={() =>
                        setSource(next(source, ['All', ...sources]))
                      }
                    />
                  </View>
                  <View style={s.listHead}>
                    <Text style={s.cardTitle}>Contacts</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        setEditing(null);
                        setView('form');
                      }}
                      style={s.addBtn}
                    >
                      <Text style={s.addBtnText}>Add new contact</Text>
                      <Icon name="arrow" size={16} color={colors.white} />
                    </Pressable>
                  </View>
                  {shown.map(c => (
                    <Pressable
                      key={c.id}
                      accessibilityRole="button"
                      onPress={() => {
                        setActiveId(c.id);
                        setView('details');
                      }}
                      style={s.row}
                    >
                      <View style={s.rowTop}>
                        <View style={s.avatar}>
                          <Text style={s.avatarText}>{initials(c.name)}</Text>
                        </View>
                        <View style={s.flex}>
                          <Text style={s.rowName}>{c.name}</Text>
                          <Text style={s.rowSub}>
                            {c.handle || c.phone || 'No handle'}
                          </Text>
                        </View>
                        <Text
                          style={[
                            s.stage,
                            c.stage === 'Contacted' && s.stageWarm,
                            c.stage === 'New lead' && s.stageLead,
                          ]}
                        >
                          {c.stage}
                        </Text>
                      </View>
                      <View style={s.rowLine}>
                        <Text style={s.rowCampaign}>{c.campaign}</Text>
                        <Text style={s.rowSource}>{c.source}</Text>
                      </View>
                      <Text style={s.rowSub}>{c.activity}</Text>
                    </Pressable>
                  ))}
                  {!shown.length && (
                    <Text style={s.copy}>No contacts match these filters.</Text>
                  )}
                  <View style={s.pager}>
                    <Text style={s.pagerText}>
                      1 - {shown.length} of {contacts.length}
                    </Text>
                    <Text style={s.pagerText}>
                      Items per page: {Math.max(shown.length, 1)}
                    </Text>
                  </View>
                </>
              )}
            </>
          )}

          {view === 'details' && active && (
            <>
              <Text style={s.h1}>Contact details</Text>
              <Card>
                <View style={s.rowTop}>
                  <View style={s.avatar}>
                    <Text style={s.avatarText}>{initials(active.name)}</Text>
                  </View>
                  <View style={s.flex}>
                    <Text style={s.detailName}>{active.name}</Text>
                    <Text style={s.rowSub}>
                      {active.handle || active.phone || 'No handle'}
                    </Text>
                  </View>
                </View>
                <View style={s.chips}>
                  <Text style={s.chip}>{active.stage}</Text>
                  <Text style={s.chip}>{active.source}</Text>
                </View>
                <Button label="Open chat" icon="arrow" onPress={onOpenChat} />
              </Card>
              <Card title="Contact details">
                {[
                  ['Phone number', active.phone || 'Not added'],
                  ['Location', active.location || 'Not added'],
                  ['Source campaign', active.campaign],
                  ['First contact', active.firstContact],
                ].map(([k, v]) => (
                  <View key={k} style={s.kv}>
                    <Text style={s.kvKey}>{k}</Text>
                    <Text style={s.kvValue}>{v}</Text>
                  </View>
                ))}
                <Picker
                  label="Stage"
                  value={active.stage}
                  options={stages}
                  onChange={v => patch(active.id, { stage: v as Stage })}
                />
              </Card>
              <Card title="Timeline">
                <View style={s.kv}>
                  <Text style={s.kvKey}>{active.firstContact}</Text>
                  <Text style={s.kvValue}>
                    Messaged you from {active.campaign}
                  </Text>
                </View>
              </Card>
              <Card title="Note">
                <TextInput
                  value={active.note}
                  onChangeText={v => patch(active.id, { note: v })}
                  placeholder="Placeholder"
                  placeholderTextColor={colors.muted}
                  multiline
                  style={[s.field, s.noteField]}
                />
                <View style={s.pair}>
                  <View style={s.flex}>
                    <Button
                      variant="outline"
                      label="Remove"
                      onPress={() =>
                        notify(
                          'Remove contact?',
                          `${active.name} will be removed from your contacts.`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Remove',
                              style: 'destructive',
                              onPress: () => {
                                const id = active.id;
                                setActiveId(null);
                                setView('list');
                                if (!businessId) return;
                                contactsApi
                                  .remove(businessId, id)
                                  .then(() =>
                                    setContacts(old =>
                                      old.filter(c => c.id !== id),
                                    ),
                                  )
                                  .catch(e =>
                                    toast.error(
                                      'Could not remove the contact',
                                      e instanceof Error
                                        ? e.message
                                        : undefined,
                                    ),
                                  );
                              },
                            },
                          ],
                        )
                      }
                    />
                  </View>
                  <View style={s.flex}>
                    <Button
                      variant="outline"
                      label="Edit"
                      onPress={() => {
                        setEditing(active);
                        setView('form');
                      }}
                    />
                  </View>
                </View>
              </Card>
            </>
          )}

          {view === 'form' && (
            <ContactForm
              key={editing?.id ?? 'new'}
              initial={editing}
              onSave={contact => {
                if (!businessId) return;
                const body = {
                  full_name: contact.name,
                  handle: contact.handle || null,
                  phone: contact.phone || null,
                  location: contact.location || null,
                  tags: toTags(contact.stage),
                  is_lead: contact.stage === 'New lead',
                };
                const request = editing
                  ? contactsApi.patch(businessId, contact.id, body)
                  : contactsApi.create(businessId, body);
                request
                  .then(saved => {
                    const next = { ...fromApi(saved), note: contact.note };
                    setContacts(old =>
                      editing
                        ? old.map(c => (c.id === next.id ? next : c))
                        : [next, ...old],
                    );
                    setView(editing ? 'details' : 'list');
                    setEditing(null);
                    toast.success(
                      editing ? 'Contact updated' : 'Contact added',
                    );
                  })
                  .catch(e =>
                    toast.error(
                      'Could not save the contact',
                      e instanceof Error ? e.message : undefined,
                    ),
                  );
              }}
            />
          )}
        </KeyboardFormScroll>
      </PullToRefresh>
      <BottomNavigation selected="More" onSelect={onTab} />
    </SafeAreaView>
  );
}

function next(value: string, list: string[]) {
  return list[(list.indexOf(value) + 1) % list.length];
}
function ContactForm({
  initial,
  onSave,
}: {
  initial: Contact | null;
  onSave: (c: Contact) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [handle, setHandle] = useState(initial?.handle ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [stage, setStage] = useState<string>(initial?.stage ?? 'New lead');
  const [source, setSource] = useState(initial?.source ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const valid = name.trim().length > 1;
  return (
    <>
      <Text style={s.h1}>{initial ? 'Edit contact' : 'Add new contact'}</Text>
      <Text style={s.copy}>
        Add someone you spoke to outside JUJO so all your leads live in one
        place.
      </Text>
      <Card>
        <Text style={s.label}>Full name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Enter full name"
          placeholderTextColor={colors.muted}
          style={s.field}
        />
        <Text style={s.label}>Instagram or Facebook handle (Optional)</Text>
        <TextInput
          value={handle}
          onChangeText={setHandle}
          placeholder="Enter handle"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          style={s.field}
        />
        <Text style={s.label}>Phone</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="+234 XXX XXXX XXX"
          placeholderTextColor={colors.muted}
          keyboardType="phone-pad"
          style={s.field}
        />
        <View style={s.pair}>
          <Picker
            label="Stage"
            value={stage}
            options={stages}
            onChange={setStage}
          />
          <Picker
            label="Source"
            value={source}
            options={sources}
            onChange={setSource}
          />
        </View>
        <Text style={s.label}>Note</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Placeholder"
          placeholderTextColor={colors.muted}
          multiline
          style={[s.field, s.noteField]}
        />
        <Button
          label="Save contact"
          disabled={!valid}
          onPress={() =>
            onSave({
              id: initial?.id ?? String(Date.now()),
              name: name.trim(),
              handle: handle.trim(),
              phone: phone.trim(),
              stage: stage as Stage,
              source: source || 'Instagram',
              campaign: initial?.campaign ?? 'Added by you',
              activity: initial?.activity ?? 'Added just now',
              firstContact:
                initial?.firstContact ?? new Date().toLocaleString(),
              location: initial?.location ?? '',
              note: note.trim(),
            })
          }
        />
      </Card>
    </>
  );
}

const green = '#3A7A43';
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
  crumb: { fontSize: 10, color: green, letterSpacing: 0.4, fontWeight: '600' },
  h1: { fontSize: 28, fontWeight: '700', color: colors.forest },
  dropdown: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropText: { flex: 1, fontSize: 15, color: colors.forest },
  menu: {
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E1E8E2',
  },
  optionRow: { paddingVertical: 14, paddingHorizontal: 14 },
  optionText: { fontSize: 16, color: colors.forest },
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
  statValue: { fontSize: 24, fontWeight: '700', color: colors.forest },
  statNote: { fontSize: 10, color: colors.workspaceMuted },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.forest },
  copy: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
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
  filter: { fontSize: 11, color: colors.forest },
  listHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: green,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtnText: { color: colors.white, fontSize: 13, fontWeight: '500' },
  row: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 12,
    gap: 8,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 12, fontWeight: '600', color: colors.forest },
  rowName: { fontSize: 15, fontWeight: '600', color: colors.forest },
  rowSub: { fontSize: 11, color: colors.workspaceMuted },
  stage: {
    fontSize: 11,
    color: '#1F5E2B',
    backgroundColor: '#E1F0E4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    overflow: 'hidden',
  },
  stageWarm: { color: '#885500', backgroundColor: '#F4E6C4' },
  stageLead: { color: colors.forest, backgroundColor: '#EDF0EE' },
  rowLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#EEF2EF',
    paddingTop: 8,
  },
  rowCampaign: { fontSize: 11, fontWeight: '600', color: colors.forest },
  rowSource: { fontSize: 11, color: green, fontWeight: '600' },
  pager: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  pagerText: { fontSize: 11, color: colors.forest },
  detailName: { fontSize: 20, fontWeight: '700', color: colors.forest },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    fontSize: 11,
    color: colors.forest,
    backgroundColor: '#E8F2EB',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    overflow: 'hidden',
  },
  kv: {
    gap: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2EF',
    paddingBottom: 8,
  },
  kvKey: { fontSize: 11, color: colors.workspaceMuted },
  kvValue: { fontSize: 14, fontWeight: '600', color: colors.forest },
  label: { fontSize: 13, color: colors.forest, marginTop: 2 },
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
  noteField: { minHeight: 64, paddingTop: 12, textAlignVertical: 'top' },
  pair: { flexDirection: 'row', gap: 10 },
});
