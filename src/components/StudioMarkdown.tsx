import { Linking, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; url: string };

function tokenizeInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s)]+|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else if (raw.startsWith('[')) {
      const m = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(raw);
      if (m) tokens.push({ type: 'link', label: m[1], url: m[2] });
      else tokens.push({ type: 'text', value: raw });
    } else if (raw.startsWith('http://') || raw.startsWith('https://')) {
      tokens.push({ type: 'link', label: raw, url: raw });
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push({ type: 'italic', value: raw.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', value: raw });
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) });
  }
  return tokens;
}

function InlineText({
  text,
  style,
}: {
  text: string;
  style?: object;
}) {
  const tokens = tokenizeInline(text);
  return (
    <Text style={[s.body, style]}>
      {tokens.map((tok, idx) => {
        if (tok.type === 'bold') {
          return (
            <Text key={idx} style={s.bold}>
              {tok.value}
            </Text>
          );
        }
        if (tok.type === 'italic') {
          return (
            <Text key={idx} style={s.italic}>
              {tok.value}
            </Text>
          );
        }
        if (tok.type === 'code') {
          return (
            <Text key={idx} style={s.code}>
              {tok.value}
            </Text>
          );
        }
        if (tok.type === 'link') {
          return (
            <Text
              key={idx}
              style={s.link}
              onPress={() => void Linking.openURL(tok.url)}
            >
              {tok.label}
            </Text>
          );
        }
        return tok.value;
      })}
    </Text>
  );
}

export function StudioMarkdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return (
    <View style={s.wrap}>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return <View key={index} style={s.gap} />;
        if (/^---+$/.test(line) || /^\*\*\*+$/.test(line)) {
          return <View key={index} style={s.rule} />;
        }
        const hMatch = /^(#{1,3})\s+(.+)$/.exec(line);
        if (hMatch) {
          const level = hMatch[1].length;
          return (
            <InlineText
              key={index}
              text={hMatch[2]}
              style={level === 1 ? s.h1 : level === 2 ? s.h2 : s.h3}
            />
          );
        }
        const bulletMatch = /^[-*•]\s+(.+)$/.exec(line);
        if (bulletMatch) {
          return (
            <View key={index} style={s.listRow}>
              <View style={s.bulletDot} />
              <View style={s.listBody}>
                <InlineText text={bulletMatch[1]} />
              </View>
            </View>
          );
        }
        const numMatch = /^(\d+)[.)]\s+(.+)$/.exec(line);
        if (numMatch) {
          return (
            <View key={index} style={s.listRow}>
              <Text style={s.numBadge}>{numMatch[1]}.</Text>
              <View style={s.listBody}>
                <InlineText text={numMatch[2]} />
              </View>
            </View>
          );
        }
        return <InlineText key={index} text={line} />;
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 6 },
  gap: { height: 4 },
  rule: { height: 1, backgroundColor: '#E3EAE4', marginVertical: 4 },
  body: { fontSize: 15, lineHeight: 22.5, color: '#18281F' },
  bold: { fontWeight: '700', color: colors.forest },
  italic: { fontStyle: 'italic' },
  code: {
    fontFamily: 'Menlo',
    fontSize: 13,
    backgroundColor: '#EDF3EE',
    color: colors.forest,
  },
  link: {
    color: colors.primary,
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  h1: { fontSize: 18, lineHeight: 24, fontWeight: '800', color: colors.forest, marginTop: 4 },
  h2: { fontSize: 16.5, lineHeight: 22, fontWeight: '700', color: colors.forest, marginTop: 4 },
  h3: { fontSize: 15.5, lineHeight: 21, fontWeight: '700', color: '#1D4D2E', marginTop: 2 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingLeft: 2,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 8,
  },
  numBadge: {
    minWidth: 18,
    fontSize: 14,
    lineHeight: 22.5,
    fontWeight: '700',
    color: colors.primary,
  },
  listBody: { flex: 1 },
});
