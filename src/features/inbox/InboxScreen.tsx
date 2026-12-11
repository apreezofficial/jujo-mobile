import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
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
  name: string;
  initials: string;
  preview: string;
  time: string;
  unread: number;
  channel: 'instagram' | 'facebook';
  campaign: string;
};
const seed: Conversation[] = [
  {
    name: 'Amaka Obi',
    initials: 'AO',
    preview: 'Yes please, indigo. How much is delivery to Lekki?',
    time: '10:06 AM',
    unread: 1,
    channel: 'instagram',
    campaign: 'Summer Glow campaign',
  },
  {
    name: 'Tunde Bakare',
    initials: 'TB',
    preview: 'Do you have this in XL?',
    time: '9:41 AM',
    unread: 2,
    channel: 'facebook',
    campaign: 'New clients campaign',
  },
  {
    name: 'Chidimma Eze',
    initials: 'CE',
    preview: 'Payment sent. Thank you!',
    time: 'Yesterday',
    unread: 0,
    channel: 'instagram',
    campaign: 'Summer Glow campaign',
  },
  {
    name: 'Fatima Bello',
    initials: 'FB',
    preview: 'Where is your shop located?',
    time: 'Yesterday',
    unread: 1,
    channel: 'facebook',
    campaign: 'New clients campaign',
  },
  {
    name: 'Zainab Musa',
    initials: 'ZM',
    preview: 'You: We deliver nationwide.',
    time: 'Jun 22',
    unread: 0,
    channel: 'instagram',
    campaign: 'Summer Glow campaign',
  },
  {
    name: 'Kelechi Okafor',
    initials: 'KO',
    preview: 'Not right now, thanks.',
    time: 'Jun 21',
    unread: 0,
    channel: 'facebook',
    campaign: 'New clients campaign',
  },
  {
    name: 'Seyi Adeyemi',
    initials: 'SA',
    preview: 'The gift set is ₦18,000',
    time: 'Jun 9',
    unread: 0,
    channel: 'instagram',
    campaign: 'Summer Glow campaign',
  },
];
type InboxView = 'list' | 'chat' | 'details';

export function InboxScreen({
  name,
  onOpenBusiness,
  onSelectTab,
}: {
  name: string;
  onOpenBusiness: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
}) {
  const [view, setView] = useState<InboxView>('list');
  const [selected, setSelected] = useState<Conversation>(seed[0]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | 'Unread' | 'Leads'>('All');
  const [contactOpen, setContactOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const filtered = useMemo(
    () =>
      seed.filter(
        row =>
          `${row.name} ${row.preview}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()) &&
          (filter !== 'Unread' || row.unread > 0) &&
          (filter !== 'Leads' || row.unread > 0 || row.name === 'Amaka Obi'),
      ),
    [search, filter],
  );
  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
      <StatusBar barStyle="dark-content" />
      {view === 'list' ? (
        <>
          <WorkspaceHeader name={name} onOpenBusiness={onOpenBusiness} />
          <View style={s.flex}>
            <ScrollView
              contentContainerStyle={s.listContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={s.eyebrow}>PAID ADVERTISING</Text>
              <Text style={s.title}>Inbox</Text>
              <Text style={s.lead}>
                Reply to everyone who messages you from a campaign, all in one
                place.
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
                        ? ' · 12'
                        : label === 'Unread'
                        ? ' · 4'
                        : ' · 5'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {filtered.length ? (
                <View style={s.threadList}>
                  {filtered.map(row => (
                    <Pressable
                      key={row.name}
                      onPress={() => {
                        setSelected(row);
                        setView('chat');
                      }}
                      style={s.threadRow}
                    >
                      <View style={s.contactAvatar}>
                        <Text style={s.contactInitials}>{row.initials}</Text>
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
                          <Text style={s.campaignLabel}>{row.campaign}</Text>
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
                  onImport={() =>
                    Alert.alert(
                      'Import contacts',
                      'Contact import will be connected in a later step.',
                    )
                  }
                />
              )}
            </ScrollView>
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
            <Pressable onPress={() => setView('details')} style={s.backCircle}>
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
              <Text style={s.today}>Today</Text>
              <Message
                incoming
                text="Hi, I saw your ad. Is the Adire two-piece still available in size 12?"
                time="10:02 AM"
              />
              <Message
                incoming={false}
                text="Hi Amaka! Yes, it is. Size 12 is available in indigo and wine. Would you like to place an order?"
                time="10:05 AM"
              />
              <Message
                incoming
                text={
                  selected.name === 'Amaka Obi'
                    ? 'Yes please, indigo. How much is delivery to Lekki?'
                    : selected.preview
                }
                time={selected.time}
              />
              <View style={s.suggested}>
                <Text style={s.suggestedEyebrow}>SUGGESTED REPLY</Text>
                <Text style={s.suggestedText}>
                  Delivery to Lekki is ₦2,500 and arrives in 1–2 days. Shall I
                  send you the payment details?
                </Text>
                <View style={s.replyActions}>
                  <Pressable
                    onPress={() =>
                      Alert.alert(
                        'Reply ready',
                        'Replies are a local preview and are not sent to social accounts.',
                      )
                    }
                    style={s.useReply}
                  >
                    <Text style={s.useReplyText}>Use reply</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      Alert.alert(
                        'Edit suggested reply',
                        'Reply editing will be added next.',
                      )
                    }
                    style={s.editReply}
                  >
                    <Text style={s.editReplyText}>Edit</Text>
                    <Image
                      source={require('../../assets/figma/edit.png')}
                      style={s.inlineFigmaIcon}
                      resizeMode="contain"
                    />
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </View>
          <View style={s.composer}>
            <TextInput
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
            <Pressable
              onPress={() =>
                Alert.alert(
                  'Send reply',
                  'Replies are not connected to Instagram or Facebook yet.',
                )
              }
              style={s.send}
            >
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
              <Text style={s.handle}>@amaka.styles</Text>
              <View style={s.rule} />
              <DetailRow
                label="Channel"
                value={
                  selected.channel === 'instagram' ? 'Instagram' : 'Facebook'
                }
              />
              <DetailRow label="Campaign" value={selected.campaign} />
              <DetailRow label="First message" value="Jun 26, 2026" />
              <DetailRow label="Location" value="Lagos" />
            </View>
          </ScrollView>
          <View style={s.detailsFooter}>
            <Pressable
              onPress={() =>
                isSaved
                  ? Alert.alert('Contact saved', 'Amaka is in your contacts.')
                  : setContactOpen(true)
              }
              style={s.saveContact}
            >
              <Icon name="plusCircle" color={colors.white} size={19} />
              <Text style={s.sendText}>
                {isSaved ? 'Saved to Contacts' : 'Save to Contacts'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                Alert.alert(
                  'View campaign',
                  'Campaign details will be connected in a later step.',
                )
              }
              style={s.viewCampaign}
            >
              <Text style={s.viewCampaignText}>View campaign</Text>
            </Pressable>
          </View>
        </>
      )}
      <ContactSheet
        visible={contactOpen}
        onClose={() => setContactOpen(false)}
        onSave={() => {
          setIsSaved(true);
          setContactOpen(false);
        }}
      />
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
        <Icon name="plus" color={colors.white} size={20} />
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
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
}) {
  const [fullName, setFullName] = useState('Amaka Nwaigwe');
  const [handle, setHandle] = useState('@amaka.styles');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<CountryCode>('NG');
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.modalBackdrop}>
        <View style={s.contactSheet}>
          <View style={s.sheetHandle} />
          <View style={s.sheetHeader}>
            <Text style={s.sheetTitle}>Add new contact</Text>
            <Pressable onPress={onClose} style={s.sheetClose}>
              <Icon name="close" size={19} />
            </Pressable>
          </View>
          <Text style={s.sheetIntro}>
            Keep Amaka's details so you can follow up after this conversation.
          </Text>
          <Text style={s.formLabel}>Full name</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            style={s.formInput}
            placeholder="Enter full name"
          />
          <Text style={s.formLabel}>Handle</Text>
          <TextInput
            value={handle}
            onChangeText={setHandle}
            style={s.formInput}
            placeholder="@username"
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
            onPress={() => {
              const normalized = normalizePhoneNumber(phone, country);
              if (!fullName.trim()) {
                Alert.alert('Add a name', 'Enter the contact’s full name.');
                return;
              }
              if (phone && !normalized) {
                Alert.alert(
                  'Check the phone number',
                  'Enter a valid phone number.',
                );
                return;
              }
              onSave();
            }}
            style={s.addContact}
          >
            <Image
              source={require('../../assets/figma/users-01.png')}
              style={s.contactActionIcon}
              resizeMode="contain"
            />
            <Text style={s.sendText}>Save contact</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  listContent: { flexGrow: 1, padding: 16, paddingBottom: 24 },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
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
    color: '#71847A',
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
    backgroundColor: colors.primary,
    borderColor: colors.primary,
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
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  contactInitials: { fontSize: 13, fontWeight: '600', color: colors.primary },
  threadCopy: { flex: 1 },
  threadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  threadName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  threadTime: { fontSize: 11, color: '#78877F' },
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
  campaignLabel: { fontSize: 11, color: '#71847A' },
  metaSpacer: { flex: 1 },
  unread: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: colors.primary,
    color: colors.white,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 18,
  },
  empty: {
    flexGrow: 1,
    minHeight: 460,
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
    color: '#71847A',
    textAlign: 'center',
    maxWidth: 300,
    marginTop: 4,
    marginBottom: 28,
  },
  addContact: {
    height: 52,
    borderRadius: 11,
    backgroundColor: colors.primary,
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
    borderColor: colors.primary,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    alignSelf: 'stretch',
    marginTop: 12,
  },
  importText: { color: colors.primary, fontSize: 14 },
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
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  detailsLink: { fontSize: 13, color: colors.primary },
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
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  messageText: { fontSize: 14, lineHeight: 20, color: colors.ink },
  messageTextOut: { color: colors.white },
  messageTime: { fontSize: 11, color: '#71847A' },
  messageTimeOut: { color: '#D6EADF' },
  suggested: {
    backgroundColor: colors.mint,
    borderWidth: 1,
    borderColor: '#B9D8C3',
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  suggestedEyebrow: { fontSize: 11, fontWeight: '600', color: colors.primary },
  suggestedText: { fontSize: 13, lineHeight: 19, color: colors.ink },
  replyActions: { flexDirection: 'row', gap: 8 },
  useReply: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  useReplyText: { fontSize: 13, color: colors.white },
  editReply: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editReplyText: { fontSize: 13, color: colors.primary },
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
  importIcon: { width: 20, height: 20, tintColor: colors.primary },
  send: {
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.primary,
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
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  bigInitials: { fontSize: 20, fontWeight: '600', color: colors.primary },
  bigName: { fontSize: 18, fontWeight: '600', color: '#193328', marginTop: 8 },
  handle: { fontSize: 12, color: '#71847A', marginTop: 4, marginBottom: 10 },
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
  detailLabel: { fontSize: 13, color: '#71847A' },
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
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  viewCampaign: {
    height: 50,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewCampaignText: { fontSize: 14, color: colors.primary },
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
    color: '#71847A',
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
