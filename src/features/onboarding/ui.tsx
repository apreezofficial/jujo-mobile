import { ToastHost } from '../../components/Toast';
import { useSwipeDismiss } from '../../components/SwipeSheet';
import { GlassBackdrop, useGlass } from '../../components/Glass';
import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import { useState, type ReactNode } from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgUri } from 'react-native-svg';
import { BrandLockup } from '../../components/BrandLockup';
import { Button } from '../../components/Button';
import { Icon, type IconName } from '../../components/Icon';
import { colors } from '../../theme';
import { stepCopy, type SetupStep, type LocalMedia } from './model';

export function SetupLayout({
  step,
  children,
  onBack,
  onNext,
  onHelp,
  onExit,
  description,
}: {
  step: SetupStep;
  children: ReactNode;
  onBack: () => void;
  onNext: () => void;
  onHelp: () => void;
  onExit: () => void;
  description?: string;
}) {
  const copy = stepCopy[step];
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
      <View style={s.header}>
        <BrandLockup />
        <View style={s.headerActions}>
          <CircleButton label="Setup help" icon="help" onPress={onHelp} />
          <CircleButton label="Exit setup" icon="logout" onPress={onExit} />
        </View>
      </View>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <KeyboardFormScroll
          key={step}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={s.step}>STEP {copy.number} OF 6</Text>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 6, now: copy.number }}
            style={s.progress}
          >
            {[1, 2, 3, 4, 5, 6].map(i => (
              <View key={i} style={[s.bar, i <= copy.number && s.barActive]} />
            ))}
          </View>
          <Text accessibilityRole="header" style={s.pageTitle}>
            {copy.title}
          </Text>
          <Text style={s.pageDescription}>
            {description ?? copy.description}
          </Text>
          <View style={s.stack}>{children}</View>
        </KeyboardFormScroll>
        <SafeAreaView edges={['bottom']} style={s.footer}>
          <View style={s.footerRow}>
            <View style={s.backButton}>
              <Button
                label="Back"
                size="compact"
                variant="outline"
                leadingIcon="arrowLeft"
                onPress={onBack}
                style={s.footerButton}
              />
            </View>
            <View style={s.nextButton}>
              <Button
                label={copy.next}
                size="compact"
                icon="arrow"
                onPress={onNext}
                style={s.footerButton}
              />
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function CircleButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={s.circleButton}
    >
      <Icon name={icon} size={21} color={colors.ink} />
    </Pressable>
  );
}
export function SectionCard({
  title,
  subtitle,
  action,
  children,
  style,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.card, style]}>
      {(title || action) && (
        <View style={s.cardHeader}>
          <View style={s.flex}>
            {title && (
              <Text accessibilityRole="header" style={s.cardTitle}>
                {title}
              </Text>
            )}
            {subtitle && <Text style={s.body}>{subtitle}</Text>}
          </View>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}
export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder,
  error,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{
          text: value || placeholder || 'Select an option',
        }}
        onPress={() => setOpen(true)}
        style={[s.select, !!error && s.invalid]}
      >
        <Text style={[s.selectValue, !value && s.muted]}>
          {value || placeholder || '~Select an option~'}
        </Text>
        <Icon name="down" size={21} />
      </Pressable>
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Sheet title={label} visible={open} onClose={() => setOpen(false)}>
        <View style={s.options}>
          {options.map(option => (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected: option === value }}
              onPress={() => {
                onChange(option);
                setOpen(false);
              }}
              style={[s.option, option === value && s.optionSelected]}
            >
              <Text style={s.selectValue}>{option}</Text>
              {option === value && (
                <Icon name="check" size={18} color={colors.primary} />
              )}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </View>
  );
}
export function Sheet({
  title,
  visible,
  onClose,
  children,
}: {
  title: string;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const swipe = useSwipeDismiss(onClose);
  const glass = useGlass();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={s.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          accessibilityLabel="Dismiss sheet"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={[s.swipeWrap, swipe.style]}>
          <SafeAreaView
            edges={['bottom']}
            style={[s.sheet, glass && s.sheetGlass]}
          >
            <GlassBackdrop tint="#FFFFFFB3" radius={24} />
            <View {...swipe.handlers} style={s.grab}>
              <View style={s.handle} />
            </View>
            <View {...swipe.handlers} style={s.sheetHeading}>
              <Text accessibilityRole="header" style={s.sheetTitle}>
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Close ${title.toLowerCase()}`}
                onPress={onClose}
                style={s.close}
              >
                <Icon name="close" size={20} color={colors.ink} />
              </Pressable>
            </View>
            <KeyboardFormScroll
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.sheetBody}
            >
              {children}
            </KeyboardFormScroll>
          </SafeAreaView>
        </Animated.View>
        <ToastHost />
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function CheckOption({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={s.checkOption}
    >
      <View style={[s.checkbox, checked && s.checked]}>
        {checked && <Icon name="check" color={colors.white} size={14} />}
      </View>
      <Text style={s.checkText}>{label}</Text>
    </Pressable>
  );
}
export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View style={s.empty}>
      <Image
        source={require('../../assets/empty-state.png')}
        style={s.emptyImage}
      />
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyDescription}>{description}</Text>
    </View>
  );
}
export function MediaThumbnail({
  media,
  initials = 'J',
  large = false,
}: {
  media?: LocalMedia;
  initials?: string;
  large?: boolean;
}) {
  if (!media) {
    return (
      <View style={[s.thumbnail, large && s.largeThumbnail]}>
        <Text style={s.initials}>{initials}</Text>
      </View>
    );
  }
  return media.type === 'image/svg+xml' ? (
    <View style={[s.thumbnail, large && s.largeThumbnail]}>
      <SvgUri uri={media.uri} width="100%" height="100%" />
    </View>
  ) : (
    <Image
      source={{ uri: media.uri }}
      accessibilityLabel={media.name}
      style={[s.thumbnail, large && s.largeThumbnail]}
      resizeMode="cover"
    />
  );
}
export function UploadTile({
  onPress,
  disabled = false,
}: {
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Choose image"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={s.upload}
    >
      <View style={s.uploadIcon}>
        <Image
          source={require('../../assets/figma/image.png')}
          style={s.uploadImageIcon}
          resizeMode="contain"
        />
      </View>
      <Text style={s.uploadText}>
        <Text style={s.link}>
          {disabled ? 'Opening picker…' : 'Click to upload'}
        </Text>{' '}
        or drag and drop
      </Text>
      <Text style={s.uploadHint}>
        SVG, PNG, JPG or GIF (max 5 MB. 400 x 400 px)
      </Text>
    </Pressable>
  );
}
export const setupStyles = StyleSheet.create({
  stack: { gap: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  twoColumns: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  body: { fontSize: 13, lineHeight: 19, color: '#71857B' },
  text: { fontSize: 14, color: colors.ink, lineHeight: 20 },
  link: { fontSize: 14, color: colors.primary },
  hint: { fontSize: 12, lineHeight: 17, color: '#71857B' },
  error: { fontSize: 12, color: colors.error },
  heading: { fontSize: 18, fontWeight: '600', color: colors.forest },
  note: {
    backgroundColor: '#F5F7F9',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    gap: 8,
  },
  smallButton: {
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 7,
  },
});
const s = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: { flexDirection: 'row', gap: 10 },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: 16,
    paddingBottom: 24,
  },
  step: {
    color: colors.primary,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  progress: { flexDirection: 'row', gap: 4, marginTop: 8, marginBottom: 16 },
  bar: { height: 4, borderRadius: 3, backgroundColor: '#E5E9ED', flex: 1 },
  barActive: { backgroundColor: colors.primary },
  pageTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    color: colors.forest,
    letterSpacing: -0.6,
  },
  pageDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: '#71857B',
    marginTop: 8,
    marginBottom: 16,
  },
  stack: { gap: 16 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 18,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    color: '#18332A',
  },
  body: { fontSize: 13, lineHeight: 19, color: '#71857B', marginTop: 4 },
  footer: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  backButton: { flex: 0.3 },
  nextButton: { flex: 0.7 },
  footerButton: { minHeight: 54, paddingHorizontal: 8, gap: 10 },
  field: { gap: 8 },
  label: { fontSize: 14, color: colors.ink },
  select: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    gap: 8,
  },
  selectValue: { fontSize: 14, color: colors.ink, flexShrink: 1 },
  muted: { color: colors.muted },
  invalid: { borderColor: colors.error },
  error: { fontSize: 12, color: colors.error },
  overlay: {
    flex: 1,
    backgroundColor: '#02231670',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    flexShrink: 1,
  },
  sheetGlass: { backgroundColor: 'transparent' },
  swipeWrap: { maxHeight: '92%', flexShrink: 1 },
  grab: { paddingBottom: 10 },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 3,
    backgroundColor: '#CDD3DC',
    alignSelf: 'center',
    marginTop: 8,
  },
  sheetHeading: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: { fontSize: 18, fontWeight: '600', color: colors.ink },
  close: {
    width: 32,
    height: 32,
    backgroundColor: '#F5F7F9',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: { paddingHorizontal: 16, paddingBottom: 16, gap: 16 },
  options: { gap: 4 },
  option: {
    padding: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionSelected: { backgroundColor: colors.mint },
  checkOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    minHeight: 32,
    paddingVertical: 4,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#C9CFD7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkText: { fontSize: 15, lineHeight: 21, color: colors.ink, flex: 1 },
  empty: { alignItems: 'center', paddingVertical: 30, gap: 5 },
  emptyImage: { height: 110, width: 110, marginBottom: 12 },
  emptyTitle: { fontSize: 14, fontWeight: '600', color: colors.forest },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: '#71857B',
    textAlign: 'center',
  },
  thumbnail: {
    width: 70,
    height: 70,
    borderRadius: 14,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  largeThumbnail: { width: '100%', height: 210 },
  initials: { fontSize: 22, fontWeight: '600', color: colors.white },
  upload: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    padding: 16,
    gap: 10,
  },
  uploadIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadImageIcon: { width: 25, height: 25, tintColor: colors.primary },
  uploadText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  link: { color: colors.primary },
  uploadHint: {
    fontSize: 11,
    lineHeight: 16,
    color: '#71857B',
    textAlign: 'center',
  },
});
