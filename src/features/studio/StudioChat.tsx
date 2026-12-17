import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/Icon';
import { StudioMarkdown } from '../../components/StudioMarkdown';
import { ToastHost } from '../../components/Toast';
import type {
  StudioPostDraft,
  StudioQuestion,
  StudioRecommendation,
  StudioReply,
} from '../../lib/api/aiChat';
import { colors } from '../../theme';
import { pickSetupImage } from '../onboarding/media';
import { Sheet } from '../onboarding/ui';

/*
 * Jujo: the AI chat from the web app (welcome, starter prompts, conversation, attachments, history).
 * Like the web Studio you can attach photos from your phone and assets from your media library. You can also attach
 * products and campaigns as context. Replies come from `ask`; until the studio API is connected a send shows a retry message.
 */

export type StudioAttachment = {
  id: string;
  kind: 'upload' | 'media' | 'product' | 'campaign';
  label: string;
  sub?: string;
  image?: ImageSourcePropType;
};
export type StudioSources = {
  media: StudioAttachment[];
  products: StudioAttachment[];
  campaigns: StudioAttachment[];
};
export type StudioMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  failed?: boolean;
  attachments?: StudioAttachment[];
  questions?: StudioQuestion[];
  recommendations?: StudioRecommendation[];
  posts?: StudioPostDraft[];
  campaignPlan?: boolean;
};
export type StudioConversation = {
  id: string;
  title: string;
  messages: StudioMessage[];
};

const STARTERS: Array<{
  label: string;
  hint: string;
  text: string;
  icon: IconName;
}> = [
  {
    label: 'Business advice',
    hint: 'Decide what to do next',
    text: 'What should I focus on to grow my business this week?',
    icon: 'chat',
  },
  {
    label: 'Social post',
    hint: 'Caption and prepare it',
    text: 'Draft an Instagram post for my most popular product.',
    icon: 'edit',
  },
  {
    label: 'Image',
    hint: 'Generate a visual',
    text: 'Create a polished product image for my business.',
    icon: 'picture',
  },
  {
    label: 'Video',
    hint: 'A short, scripted clip',
    text: 'Plan a 15-second social video for my next campaign.',
    icon: 'campaign',
  },
  {
    label: 'Customer replies',
    hint: 'Answer enquiries well',
    text: 'Help me reply to this week’s customer questions in a friendly, professional tone.',
    icon: 'customers',
  },
  {
    label: 'Campaign plan',
    hint: 'Budget, audience and creative',
    text: 'Plan a small paid campaign for my best seller, with budget, audience and creative ideas.',
    icon: 'campaign',
  },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
const MAX_ATTACHMENTS = 10;
const kindIcon = (kind: StudioAttachment['kind']): IconName =>
  kind === 'campaign'
    ? 'campaign'
    : kind === 'product'
    ? 'catalogue'
    : 'picture';

export function StudioChat({
  visible,
  firstName,
  onClose,
  ask,
  sources,
  initialPrompt,
  onNewChat,
  onAssistantReply,
  onOpenCampaign,
}: {
  visible: boolean;
  firstName: string;
  onClose: () => void;
  /** Sends the conversation to the studio API and resolves with the assistant's reply. */
  ask?: (messages: StudioMessage[]) => Promise<StudioReply>;
  initialPrompt?: string;
  onNewChat?: () => void;
  onAssistantReply?: () => void;
  /** Things from the business that can be attached to a message. */
  sources?: StudioSources;
  onOpenCampaign: () => void;
}) {
  const [history, setHistory] = useState<StudioConversation[]>([]);
  const [current, setCurrent] = useState<StudioConversation>({
    id: 'c0',
    title: 'New chat',
    messages: [],
  });
  const [draft, setDraft] = useState('');
  const [attached, setAttached] = useState<StudioAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, Record<number, string>>
  >({});
  const [drawer, setDrawer] = useState<
    'history' | 'add' | 'media' | 'products' | 'campaigns' | null
  >(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    scroll.current?.scrollToEnd({ animated: true });
  }, [current.messages.length, busy]);

  const has = (item: StudioAttachment) =>
    attached.some(x => x.id === item.id && x.kind === item.kind);
  function toggle(item: StudioAttachment) {
    setAttached(old =>
      old.some(x => x.id === item.id && x.kind === item.kind)
        ? old.filter(x => !(x.id === item.id && x.kind === item.kind))
        : [...old, item].slice(0, MAX_ATTACHMENTS),
    );
  }
  async function uploadFromPhone() {
    setDrawer(null);
    try {
      const file = await pickSetupImage();
      if (file)
        toggle({
          id: file.uri,
          kind: 'upload',
          label: file.name || 'Photo',
          image: { uri: file.uri },
        });
    } catch {
      /* the picker was closed */
    }
  }

  function startNew() {
    if (current.messages.length)
      setHistory(old => [current, ...old.filter(c => c.id !== current.id)]);
    setCurrent({ id: `c${Date.now()}`, title: 'New chat', messages: [] });
    setDraft('');
    setAttached([]);
    setDrawer(null);
    onNewChat?.();
  }

  useEffect(() => {
    if (visible && initialPrompt) {
      setDraft(initialPrompt);
    }
  }, [visible, initialPrompt]);

  async function send(textOverride?: string) {
    const text = (textOverride ?? draft).trim();
    if ((!text && !attached.length) || busy) return;
    const userMessage: StudioMessage = {
      id: `u${Date.now()}`,
      role: 'user',
      text,
      attachments: attached,
    };
    const messages = [...current.messages, userMessage];
    setCurrent(c => ({
      ...c,
      title: c.messages.length ? c.title : text.slice(0, 40) || 'New chat',
      messages,
    }));
    setDraft('');
    setAttached([]);
    setBusy(true);
    try {
      if (!ask) throw new Error('not-connected');
      const reply = await ask(messages);
      setCurrent(c => ({
        ...c,
        messages: [
          ...c.messages,
          {
            id: `a${Date.now()}`,
            role: 'assistant',
            text: reply.text,
            questions: reply.questions,
            recommendations: reply.recommendations,
            posts: reply.posts,
            campaignPlan: reply.campaignPlan,
          },
        ],
      }));
      onAssistantReply?.();
    } catch (err) {
      const detail =
        err instanceof Error && err.message && err.message !== 'not-connected'
          ? err.message
          : 'Jujo could not reply just now. Check your connection and try again.';
      setCurrent(c => ({
        ...c,
        messages: [
          ...c.messages,
          {
            id: `e${Date.now()}`,
            role: 'assistant',
            failed: true,
            text: detail,
          },
        ],
      }));
    } finally {
      setBusy(false);
    }
  }
  function retry() {
    const lastUser = [...current.messages]
      .reverse()
      .find(m => m.role === 'user');
    if (!lastUser) return;
    setCurrent(c => ({
      ...c,
      messages: c.messages.filter(m => !m.failed && m.id !== lastUser.id),
    }));
    setAttached(lastUser.attachments ?? []);
    void send(lastUser.text);
  }

  const empty = current.messages.length === 0;
  const canSend = !busy && (!!draft.trim() || attached.length > 0);
  const lists: Record<
    'media' | 'products' | 'campaigns',
    { title: string; items: StudioAttachment[]; empty: string }
  > = {
    media: {
      title: 'Media library',
      items: sources?.media ?? [],
      empty: 'Your uploaded and generated media will show here.',
    },
    products: {
      title: 'Products & services',
      items: sources?.products ?? [],
      empty: 'Add products to your catalogue to attach them here.',
    },
    campaigns: {
      title: 'Campaigns',
      items: sources?.campaigns ?? [],
      empty: 'Your campaigns will show here.',
    },
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="fullScreen"
    >
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.safe}>
        <View style={s.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close Jujo"
            onPress={onClose}
            hitSlop={10}
            style={s.topBtn}
          >
            <Icon name="chevronDown" size={22} color={colors.forest} />
          </Pressable>
          <Text style={s.topTitle}>Jujo</Text>
          <View style={s.topRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chat history"
              onPress={() => setDrawer('history')}
              hitSlop={8}
              style={s.topBtn}
            >
              <Icon name="performance" size={20} color={colors.forest} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New chat"
              onPress={startNew}
              hitSlop={8}
              style={s.topBtn}
            >
              <Icon name="edit" size={20} color={colors.forest} />
            </Pressable>
          </View>
        </View>

        <KeyboardAvoidingView
          style={s.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            ref={scroll}
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >
            {empty ? (
              <View style={s.welcome}>
                <Image
                  source={require('../../assets/jujo-mark.png')}
                  style={s.mark}
                  resizeMode="contain"
                />
                <Text style={s.overline}>
                  {greeting()}, {firstName}
                </Text>
                <Text style={s.h1}>What are we working on?</Text>
                <Text style={s.copy}>
                  Ask a question, plan a campaign, write a post or create media.
                  Jujo works with your business context and saves the
                  conversation.
                </Text>
                <View style={s.starters}>
                  {STARTERS.map(item => (
                    <Pressable
                      key={item.label}
                      accessibilityRole="button"
                      onPress={() => setDraft(item.text)}
                      style={s.starter}
                    >
                      <View style={s.starterIcon}>
                        <Icon
                          name={item.icon}
                          size={20}
                          color={colors.forest}
                        />
                      </View>
                      <View style={s.flex}>
                        <Text style={s.starterTitle}>{item.label}</Text>
                        <Text style={s.starterHint}>{item.hint}</Text>
                      </View>
                      <Icon
                        name="external"
                        size={16}
                        color={colors.workspaceMuted}
                      />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              <View style={s.thread}>
                {current.messages.map(m => (
                  <View
                    key={m.id}
                    style={[
                      s.msg,
                      m.role === 'user' ? s.msgUser : s.msgBot,
                      m.failed && s.msgFail,
                    ]}
                  >
                    {!!m.attachments?.length && (
                      <View style={s.chipRow}>
                        {m.attachments.map(a => (
                          <View key={`${a.kind}${a.id}`} style={s.msgChip}>
                            {a.image ? (
                              <Image source={a.image} style={s.msgChipImg} />
                            ) : (
                              <Icon
                                name={kindIcon(a.kind)}
                                size={14}
                                color={colors.forest}
                              />
                            )}
                            <Text style={s.msgChipText} numberOfLines={1}>
                              {a.label}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                    {!!m.text &&
                      (m.role === 'assistant' && !m.failed ? (
                        <StudioMarkdown text={m.text} />
                      ) : (
                        <Text
                          style={[
                            s.msgText,
                            m.role === 'user' && s.msgTextUser,
                            m.failed && s.msgTextFail,
                          ]}
                        >
                          {m.text}
                        </Text>
                      ))}
                    {!!m.questions?.length && (
                      <View style={s.qCard}>
                        <View style={s.qHeader}>
                          <View style={s.qIconBadge}>
                            <Text style={s.qIconText}>?</Text>
                          </View>
                          <View style={s.flex}>
                            <Text style={s.qTitle}>
                              {m.questions.length === 1
                                ? 'Quick question'
                                : 'Quick questions'}
                            </Text>
                            <Text style={s.qSubtitle}>
                              {m.questions.length === 1
                                ? 'Tap an option or reply below'
                                : `${m.questions.length} details to tailor your result`}
                            </Text>
                          </View>
                        </View>
                        <View style={s.qList}>
                          {m.questions.map((q, idx) => {
                            const pickedForQ = selectedAnswers[m.id]?.[idx];
                            const isMulti = m.questions!.length > 1;
                            return (
                              <Pressable
                                key={idx}
                                accessibilityRole="button"
                                onPress={() => {
                                  if (!q.options?.length) {
                                    if (isMulti && !draft.trim()) {
                                      setDraft(
                                        m
                                          .questions!.map((_, i) => `${i + 1}. `)
                                          .join('\n'),
                                      );
                                    }
                                    inputRef.current?.focus();
                                  }
                                }}
                                style={s.qItemCard}
                              >
                                <View style={s.qItemRow}>
                                  {isMulti && (
                                    <View style={s.qNumBadge}>
                                      <Text style={s.qNumText}>{idx + 1}</Text>
                                    </View>
                                  )}
                                  <View style={s.flex}>
                                    <StudioMarkdown text={q.text} />
                                  </View>
                                </View>
                                {!!q.options?.length && (
                                  <View style={s.qOptRow}>
                                    {q.options.map(opt => {
                                      const active = pickedForQ === opt;
                                      return (
                                        <Pressable
                                          key={opt}
                                          accessibilityRole="button"
                                          disabled={busy}
                                          onPress={() => {
                                            if (!isMulti) {
                                              void send(opt);
                                              return;
                                            }
                                            setSelectedAnswers(old => ({
                                              ...old,
                                              [m.id]: {
                                                ...(old[m.id] ?? {}),
                                                [idx]: active ? '' : opt,
                                              },
                                            }));
                                          }}
                                          style={[
                                            s.qOptChip,
                                            active && s.qOptChipActive,
                                          ]}
                                        >
                                          <Text
                                            style={[
                                              s.qOptText,
                                              active && s.qOptTextActive,
                                            ]}
                                          >
                                            {opt}
                                          </Text>
                                        </Pressable>
                                      );
                                    })}
                                  </View>
                                )}
                              </Pressable>
                            );
                          })}
                        </View>
                        <View style={s.qFooter}>
                          {m.questions.length > 1 &&
                          Object.values(selectedAnswers[m.id] ?? {}).some(
                            Boolean,
                          ) ? (
                            <Pressable
                              accessibilityRole="button"
                              disabled={busy}
                              onPress={() => {
                                const picks = selectedAnswers[m.id] ?? {};
                                const lines = m
                                  .questions!.map((q, i) =>
                                    picks[i] ? `${i + 1}. ${picks[i]}` : null,
                                  )
                                  .filter(Boolean);
                                if (lines.length) {
                                  void send(lines.join('\n'));
                                }
                              }}
                              style={s.qPrimaryBtn}
                            >
                              <Text style={s.qPrimaryBtnText}>
                                Send selected answers
                              </Text>
                            </Pressable>
                          ) : null}
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => {
                              if (m.questions!.length > 1 && !draft.trim()) {
                                setDraft(
                                  m
                                    .questions!.map((_, i) => `${i + 1}. `)
                                    .join('\n'),
                                );
                              }
                              inputRef.current?.focus();
                            }}
                            style={s.qReplyPill}
                          >
                            <Icon name="edit" size={14} color={green} />
                            <Text style={s.qReplyBtnText}>
                              {m.questions.length === 1
                                ? 'Reply in chat'
                                : 'Answer all in chat'}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    )}
                    {!!m.recommendations?.length && (
                      <View style={s.recStack}>
                        <Text style={s.sectionEyebrow}>RECOMMENDATIONS</Text>
                        {m.recommendations.map((rec, idx) => (
                          <View key={idx} style={s.recCard}>
                            {!!rec.title && (
                              <Text style={s.recTitle}>{rec.title}</Text>
                            )}
                            {!!rec.description && (
                              <StudioMarkdown text={rec.description} />
                            )}
                          </View>
                        ))}
                      </View>
                    )}
                    {!!m.posts?.length && (
                      <View style={s.recStack}>
                        <Text style={s.sectionEyebrow}>
                          {m.posts.length === 1 ? 'POST DRAFT' : 'POST DRAFTS'}
                        </Text>
                        {m.posts.map((post, idx) => (
                          <View key={idx} style={s.postCard}>
                            <View style={s.postHead}>
                              {!!post.title && (
                                <Text style={s.postTitle}>{post.title}</Text>
                              )}
                              {!!post.platform && (
                                <View style={s.postBadge}>
                                  <Text style={s.postBadgeText}>
                                    {post.platform}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {!!post.caption && (
                              <StudioMarkdown text={post.caption} />
                            )}
                          </View>
                        ))}
                      </View>
                    )}
                    {m.failed && (
                      <Pressable accessibilityRole="button" onPress={retry}>
                        <Text style={s.retry}>Try again</Text>
                      </Pressable>
                    )}
                    {m.campaignPlan && (
                      <View style={s.plan}>
                        <Text style={s.planTitle}>
                          Your campaign is ready to review
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            onClose();
                            onOpenCampaign();
                          }}
                          style={s.planBtn}
                        >
                          <Text style={s.planBtnText}>
                            Open full campaign editor
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                ))}
                {busy && (
                  <View
                    style={[
                      s.msg,
                      s.msgBot,
                      { flexDirection: 'row', alignItems: 'center', gap: 10 },
                    ]}
                  >
                    <Image
                      source={require('../../assets/jujo-mascot-thinking.png')}
                      style={{ width: 44, height: 44 }}
                      resizeMode="contain"
                    />
                    <Text style={s.typing}>Jujo is thinking it through…</Text>
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          <View style={s.composerWrap}>
            {!!attached.length && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.attachedRow}
              >
                {attached.map(a => (
                  <View key={`${a.kind}${a.id}`} style={s.attachChip}>
                    {a.image ? (
                      <Image source={a.image} style={s.attachThumb} />
                    ) : (
                      <View style={s.attachIcon}>
                        <Icon
                          name={kindIcon(a.kind)}
                          size={16}
                          color={colors.forest}
                        />
                      </View>
                    )}
                    <Text style={s.attachText} numberOfLines={1}>
                      {a.label}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${a.label}`}
                      onPress={() => toggle(a)}
                      hitSlop={8}
                    >
                      <Icon
                        name="close"
                        size={14}
                        color={colors.workspaceMuted}
                      />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            )}
            <View style={s.composer}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add to chat"
                onPress={() => setDrawer('add')}
                style={s.plus}
                hitSlop={6}
              >
                <Icon name="plus" size={20} color={colors.forest} />
              </Pressable>
              <TextInput
                ref={inputRef}
                value={draft}
                onChangeText={setDraft}
                placeholder="Ask Jujo anything…"
                placeholderTextColor={colors.muted}
                multiline
                maxLength={8000}
                style={s.input}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send"
                disabled={!canSend}
                onPress={() => void send()}
                style={[s.send, !canSend && s.sendOff]}
              >
                <Icon name="send" size={18} color={colors.white} />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>

        <Sheet
          visible={drawer === 'add'}
          onClose={() => setDrawer(null)}
          title="Add to chat"
        >
          <Text style={s.copyLeft}>
            Give Jujo something to work with. You can add up to{' '}
            {MAX_ATTACHMENTS}.
          </Text>
          {(
            [
              [
                'upload',
                'Upload from phone',
                'Choose a photo as a reference',
                'upload',
              ],
              [
                'media',
                'Media library',
                `${lists.media.items.length} items`,
                'picture',
              ],
              [
                'products',
                'Products & services',
                `${lists.products.items.length} items`,
                'catalogue',
              ],
              [
                'campaigns',
                'Campaigns',
                `${lists.campaigns.items.length} campaigns`,
                'campaign',
              ],
            ] as const
          ).map(([key, title, hint, icon]) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              onPress={() =>
                key === 'upload' ? void uploadFromPhone() : setDrawer(key)
              }
              style={s.addRow}
            >
              <View style={s.addIcon}>
                <Icon name={icon} size={20} color={colors.forest} />
              </View>
              <View style={s.flex}>
                <Text style={s.addTitle}>{title}</Text>
                <Text style={s.addHint}>{hint}</Text>
              </View>
              <Icon
                name="chevronRight"
                size={18}
                color={colors.workspaceMuted}
              />
            </Pressable>
          ))}
        </Sheet>

        {(['media', 'products', 'campaigns'] as const).map(key => (
          <Sheet
            key={key}
            visible={drawer === key}
            onClose={() => setDrawer('add')}
            title={lists[key].title}
          >
            {lists[key].items.length === 0 && (
              <Text style={s.copyLeft}>{lists[key].empty}</Text>
            )}
            {key === 'media' ? (
              <View style={s.grid}>
                {lists.media.items.map(item => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: has(item) }}
                    onPress={() => toggle(item)}
                    style={[s.tile, has(item) && s.tileOn]}
                  >
                    {!!item.image && (
                      <Image source={item.image} style={s.tileImg} />
                    )}
                    {has(item) && (
                      <View style={s.tick}>
                        <Icon name="check" size={12} color={colors.white} />
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
            ) : (
              lists[key].items.map(item => (
                <Pressable
                  key={item.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: has(item) }}
                  onPress={() => toggle(item)}
                  style={[s.pickRow, has(item) && s.pickRowOn]}
                >
                  {item.image ? (
                    <Image source={item.image} style={s.pickImg} />
                  ) : (
                    <View style={s.addIcon}>
                      <Icon
                        name={kindIcon(item.kind)}
                        size={18}
                        color={colors.forest}
                      />
                    </View>
                  )}
                  <View style={s.flex}>
                    <Text style={s.addTitle} numberOfLines={1}>
                      {item.label}
                    </Text>
                    {!!item.sub && (
                      <Text style={s.addHint} numberOfLines={1}>
                        {item.sub}
                      </Text>
                    )}
                  </View>
                  <View style={[s.box, has(item) && s.boxOn]}>
                    {has(item) && (
                      <Icon name="check" size={13} color={colors.white} />
                    )}
                  </View>
                </Pressable>
              ))
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => setDrawer(null)}
              style={s.doneBtn}
            >
              <Text style={s.doneText}>
                Done{attached.length ? ` (${attached.length})` : ''}
              </Text>
            </Pressable>
          </Sheet>
        ))}

        <Sheet
          visible={drawer === 'history'}
          onClose={() => setDrawer(null)}
          title="Chat history"
        >
          {history.length === 0 && (
            <Text style={s.copyLeft}>
              Your earlier conversations show up here.
            </Text>
          )}
          {history.map(c => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              onPress={() => {
                setCurrent(c);
                setHistory(old => old.filter(x => x.id !== c.id));
                setDrawer(null);
              }}
              style={s.histRow}
            >
              <Text style={s.histTitle} numberOfLines={1}>
                {c.title}
              </Text>
              <Text style={s.histSub}>{c.messages.length} messages</Text>
            </Pressable>
          ))}
        </Sheet>
        <ToastHost />
      </SafeAreaView>
    </Modal>
  );
}

const green = '#3A7A43';
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.workspaceCanvas },
  flex: { flex: 1 },
  top: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '700', color: colors.forest },
  topRight: { flexDirection: 'row' },
  content: { padding: 16, paddingBottom: 8, flexGrow: 1 },
  welcome: { alignItems: 'center', gap: 10, paddingTop: 12 },
  mark: { width: 60, height: 60 },
  overline: {
    fontSize: 12,
    color: green,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  h1: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.forest,
    textAlign: 'center',
  },
  copy: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.workspaceMuted,
    textAlign: 'center',
  },
  copyLeft: { fontSize: 13, lineHeight: 19, color: colors.workspaceMuted },
  starters: { alignSelf: 'stretch', gap: 8, marginTop: 10 },
  starter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E8EEE9',
  },
  starterIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starterTitle: { fontSize: 15, fontWeight: '600', color: colors.forest },
  starterHint: { fontSize: 12, color: colors.workspaceMuted, marginTop: 1 },
  thread: { gap: 10 },
  msg: { maxWidth: '88%', borderRadius: 14, padding: 12, gap: 8 },
  msgUser: { alignSelf: 'flex-end', backgroundColor: green },
  msgBot: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E8EEE9',
  },
  msgFail: { borderColor: '#F0C4CB', backgroundColor: '#FFF5F6' },
  msgText: { fontSize: 14, lineHeight: 21, color: colors.forest },
  msgTextUser: { color: colors.white },
  msgTextFail: { color: '#9A1B33' },
  retry: { fontSize: 13, fontWeight: '600', color: green },
  typing: { fontSize: 13, color: colors.workspaceMuted },
  chipRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  msgChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F2',
    borderRadius: 14,
    paddingRight: 10,
    paddingLeft: 4,
    paddingVertical: 4,
    maxWidth: 190,
  },
  msgChipImg: { width: 22, height: 22, borderRadius: 11 },
  msgChipText: { fontSize: 11, color: colors.forest, flexShrink: 1 },
  plan: { gap: 8, backgroundColor: '#EAF2EC', borderRadius: 10, padding: 10 },
  planTitle: { fontSize: 13, fontWeight: '700', color: colors.forest },
  planBtn: {
    height: 38,
    borderRadius: 8,
    backgroundColor: green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  qCard: {
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#D6E6DB',
    borderLeftWidth: 3.5,
    borderLeftColor: green,
    borderRadius: 14,
    padding: 13,
    marginTop: 6,
  },
  qHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  qIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E6F4EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qIconText: {
    fontSize: 15,
    fontWeight: '800',
    color: green,
  },
  qTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.forest,
  },
  qSubtitle: {
    fontSize: 11.5,
    color: colors.workspaceMuted,
    marginTop: 1,
  },
  qList: {
    gap: 8,
  },
  qItemCard: {
    gap: 8,
    backgroundColor: '#F4F9F6',
    borderRadius: 11,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E3EFE7',
  },
  qItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  qNumBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: green,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  qNumText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  qOptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  qOptChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#BDDDC6',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  qOptChipActive: {
    backgroundColor: green,
    borderColor: green,
  },
  qOptText: { fontSize: 12.5, fontWeight: '600', color: colors.forest },
  qOptTextActive: { color: colors.white },
  qFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  qPrimaryBtn: {
    backgroundColor: green,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  qPrimaryBtnText: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '700',
  },
  qReplyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EAF4EC',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  qReplyBtnText: { fontSize: 12.5, fontWeight: '600', color: green },
  sectionEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.workspaceMuted,
    marginTop: 4,
  },
  recStack: { gap: 8, marginTop: 4 },
  recCard: {
    gap: 4,
    backgroundColor: '#F7FAF8',
    borderWidth: 1,
    borderColor: '#E1EAE4',
    borderRadius: 12,
    padding: 11,
  },
  recTitle: { fontSize: 13.5, fontWeight: '700', color: colors.forest },
  postCard: {
    gap: 6,
    backgroundColor: '#FAFDFB',
    borderWidth: 1,
    borderColor: '#DDE8E0',
    borderRadius: 12,
    padding: 12,
  },
  postHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  postTitle: { fontSize: 13.5, fontWeight: '700', color: colors.forest, flex: 1 },
  postBadge: {
    backgroundColor: '#E7F3EB',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  postBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: green,
    textTransform: 'capitalize',
  },
  composerWrap: { paddingHorizontal: 12, paddingBottom: 10, gap: 8 },
  attachedRow: { gap: 8, paddingHorizontal: 2 },
  attachChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    borderRadius: 18,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
    maxWidth: 200,
  },
  attachThumb: { width: 28, height: 28, borderRadius: 14 },
  attachIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachText: { fontSize: 12, color: colors.forest, flexShrink: 1 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  plus: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EDF3EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 36,
    fontSize: 15,
    color: colors.forest,
    paddingTop: 8,
    paddingBottom: 8,
  },
  send: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: { opacity: 0.4 },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  addIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTitle: { fontSize: 15, fontWeight: '600', color: colors.forest },
  addHint: { fontSize: 12, color: colors.workspaceMuted, marginTop: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: '#EDF0EE',
  },
  tileOn: { borderColor: green },
  tileImg: { width: '100%', height: '100%' },
  tick: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8EEE9',
  },
  pickRowOn: { borderColor: green, backgroundColor: '#EAF2EC' },
  pickImg: { width: 40, height: 40, borderRadius: 8 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: green },
  doneBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: green,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  doneText: { color: colors.white, fontSize: 15, fontWeight: '600' },
  histRow: {
    paddingVertical: 12,
    gap: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2EF',
  },
  histTitle: { fontSize: 15, fontWeight: '600', color: colors.forest },
  histSub: { fontSize: 11, color: colors.workspaceMuted },
});
