import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Icon, type IconName } from '../../components/Icon';
import { colors } from '../../theme';

const modes = [
  { title: 'Ask Jujo', hint: 'Work through a business question', icon: 'chat' },
  {
    title: 'Create a post',
    hint: 'Write content for your social accounts',
    icon: 'edit',
  },
  {
    title: 'Create a visual',
    hint: 'Prepare an image or video brief',
    icon: 'picture',
  },
  {
    title: 'Plan a campaign',
    hint: 'Outline a goal and promotion',
    icon: 'campaign',
  },
] as const satisfies readonly { title: string; hint: string; icon: IconName }[];

export function StudioHome({
  initialMode = 0,
  onCompose,
}: {
  initialMode?: number;
  onCompose: (brief: string) => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useState('');
  return (
    <View style={s.stack}>
      <View style={s.hero}>
        <Image source={require('../../assets/jujo-mark.png')} style={s.logo} />
        <Text style={s.accent}>JUJO STUDIO</Text>
        <Text style={s.title}>What are we working on?</Text>
        <Text style={s.copy}>
          Start with a question, a post or a brief for your business.
        </Text>
      </View>
      <View style={s.grid}>
        {modes.map((item, i) => (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === i }}
            style={[s.card, s.tile, mode === i && s.active]}
            onPress={() => {
              setMode(i);
              setSaved('');
            }}
          >
            <Icon name={item.icon} color={colors.workspaceGreen} size={19} />
            <Text style={s.label}>{item.title}</Text>
            <Text style={s.copy}>{item.hint}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.card}>
        <Text style={s.label}>{modes[mode].title}</Text>
        <TextInput
          accessibilityLabel="Studio brief"
          value={draft}
          onChangeText={setDraft}
          multiline
          placeholder={modes[mode].hint}
          style={s.input}
        />
        {mode !== 1 && (
          <Text style={s.copy}>Save your brief to come back to it.</Text>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={mode !== 1 && !draft.trim()}
          style={[s.button, mode !== 1 && !draft.trim() && { opacity: 0.45 }]}
          onPress={() =>
            mode === 1 ? onCompose(draft.trim()) : setSaved(draft.trim())
          }
        >
          <Text style={s.buttonText}>
            {mode === 1 ? 'Open post composer' : 'Save preview brief'}
          </Text>
        </Pressable>
      </View>
      {!!saved && (
        <View style={s.card}>
          <Text style={s.accent}>SAVED BRIEF</Text>
          <Text style={s.label}>{saved}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onCompose(saved)}
          >
            <Text style={s.accent}>Use in post composer</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export function StudioShimmer({ label }: { label: string }) {
  const opacity = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    let active = true;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 470,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 470,
          useNativeDriver: true,
        }),
      ]),
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (active && !reduced) animation.start();
      })
      .catch(() => {});
    return () => {
      active = false;
      animation.stop();
    };
  }, [opacity]);
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={s.card}
    >
      <Text style={s.copy}>{label}</Text>
      <Animated.View style={[s.stack, { opacity }]}>
        {['62%', '100%', '80%'].map(width => (
          <View key={width} style={[s.bar, { width: width as `${number}%` }]} />
        ))}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  stack: { gap: 12 },
  hero: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.workspaceMint,
    gap: 8,
  },
  logo: { width: 44, height: 44 },
  title: { fontSize: 27, fontWeight: '800', color: colors.forest },
  accent: { fontSize: 12, fontWeight: '700', color: colors.workspaceGreen },
  copy: { fontSize: 13, lineHeight: 18, color: colors.workspaceMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  tile: { flexBasis: '48%', flexGrow: 1 },
  active: {
    backgroundColor: colors.workspaceMint,
    borderColor: colors.workspaceGreen,
  },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink },
  input: {
    minHeight: 86,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    padding: 10,
    textAlignVertical: 'top',
    color: colors.ink,
  },
  button: {
    minHeight: 44,
    borderRadius: 9,
    backgroundColor: colors.workspaceGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: colors.white, fontWeight: '600' },
  bar: { height: 12, borderRadius: 6, backgroundColor: '#DAE8DE' },
});
