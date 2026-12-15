import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSwipeDismiss } from '../../components/SwipeSheet';
import { GlassBackdrop, useGlass } from '../../components/Glass';
import { Button } from '../../components/Button';
import { ToastHost } from '../../components/Toast';
import { Sheet } from '../onboarding/ui';
import { Icon, type IconName } from '../../components/Icon';
import { colors } from '../../theme';

export type SheetBusiness = {
  id: string;
  name: string;
  sub: string;
  selected: boolean;
};
export type NavAction =
  | 'catalogue'
  | 'performance'
  | 'grow'
  | 'customers'
  | 'wallet'
  | 'business-profile'
  | 'brand'
  | 'template'
  | 'registration'
  | 'user-profile'
  | 'team'
  | 'billing'
  | 'socials'
  | 'security'
  | 'preferences'
  | 'support'
  | 'sign-out'
  | 'add-business'
  | 'upgrade'
  | 'switch-business';

type Row = { label: string; icon: IconName; action: NavAction };
type View_ = 'root' | 'business' | 'settings';

const businessRows: Row[] = [
  { label: 'Business profile', icon: 'building', action: 'business-profile' },
  { label: 'Brand', icon: 'building', action: 'brand' },
  { label: 'Catalogue', icon: 'picture', action: 'catalogue' },
  { label: 'Template', icon: 'folder', action: 'template' },
  { label: 'Customers', icon: 'phoneCall', action: 'customers' },
  { label: 'Business registration', icon: 'idCard', action: 'registration' },
];
const settingsRows: Row[] = [
  { label: 'User profile', icon: 'user', action: 'user-profile' },
  { label: 'Team', icon: 'team', action: 'team' },
  { label: 'Plan and billing', icon: 'billing', action: 'billing' },
  { label: 'Socials', icon: 'facebook', action: 'socials' },
  { label: 'Security', icon: 'security', action: 'security' },
  { label: 'Preferences', icon: 'toggles', action: 'preferences' },
  { label: 'Support', icon: 'headset', action: 'support' },
];

/* Bottom sheet from the "Navigations" Figma frames: business switcher, main list, Business and Settings sub-lists */
export function NavigationSheet({
  visible,
  startExpanded,
  userName,
  businessName,
  planName,
  businessCount,
  businessLimit,
  businesses,
  onSwitch,
  onClose,
  onAction,
}: {
  visible: boolean;
  startExpanded: boolean;
  userName: string;
  businessName: string;
  planName: string;
  businessCount: number;
  /** null while the plan allowance is unknown */
  businessLimit: number | null;
  businesses: SheetBusiness[];
  onSwitch: (id: string) => void;
  onClose: () => void;
  onAction: (action: NavAction) => void;
}) {
  const swipe = useSwipeDismiss(onClose);
  const glass = useGlass();
  const [view, setView] = useState<View_>('root');
  const [open, setOpen] = useState(startExpanded);
  const [ask, setAsk] = useState<'add' | 'upgrade' | null>(null);
  const canAdd = businessLimit === null || businessCount < businessLimit;
  useEffect(() => {
    if (visible) {
      setView('root');
      setOpen(startExpanded);
    }
  }, [visible, startExpanded]);
  const selectedBusiness = businesses.find(b => b.selected);
  const current =
    selectedBusiness?.name ||
    businessName ||
    `${userName.split(/\s+/)[0] || 'My'} business`;
  const root: Row[] = [
    { label: 'Catalogue', icon: 'catalogue', action: 'catalogue' },
    { label: 'Performance', icon: 'performance', action: 'performance' },
    { label: 'Grow', icon: 'leaf', action: 'grow' },
    { label: 'Wallet', icon: 'wallet', action: 'wallet' },
  ];
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={s.scrim} onPress={onClose}>
        <Animated.View style={[s.swipe, swipe.style]}>
          <Pressable
            style={[s.sheet, glass && s.sheetGlass]}
            onPress={event => event.stopPropagation()}
          >
            <GlassBackdrop tint="#F7F9F6B3" radius={28} />
            <View {...swipe.handlers} style={s.grab}>
              <View style={s.handle} />
            </View>
            {view === 'root' ? (
              <>
                <View {...swipe.handlers} style={s.head}>
                  <Text style={s.title}>Navigations</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={onClose}
                    hitSlop={10}
                  >
                    <Icon name="close" size={22} color={colors.forest} />
                  </Pressable>
                </View>
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={s.body}
                >
                  {open && (
                    <Text style={s.hint}>
                      Switch between the businesses you manage on Jujo.
                    </Text>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={() => setOpen(value => !value)}
                    style={[s.biz, s.bizOn]}
                  >
                    <View style={s.tile}>
                      <Text style={s.tileText}>{initials(current)}</Text>
                    </View>
                    <View style={s.bizCopy}>
                      <Text style={s.bizName} numberOfLines={1}>
                        {current}
                      </Text>
                      <Text style={s.bizSub}>
                        {selectedBusiness?.sub ?? 'Your business'}
                      </Text>
                    </View>
                    <Icon
                      name={open ? 'chevronDown' : 'chevronUp'}
                      size={20}
                      color={colors.forest}
                    />
                  </Pressable>
                  {open && (
                    <>
                      {businesses
                        .filter(b => !b.selected)
                        .map(b => (
                          <Pressable
                            key={b.id}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: false }}
                            onPress={() => {
                              onSwitch(b.id);
                              onClose();
                            }}
                            style={s.biz}
                          >
                            <View style={s.tile}>
                              <Text style={s.tileText}>{initials(b.name)}</Text>
                            </View>
                            <View style={s.bizCopy}>
                              <Text style={s.bizName} numberOfLines={1}>
                                {b.name}
                              </Text>
                              <Text style={s.bizSub}>{b.sub}</Text>
                            </View>
                            <View style={s.radio} />
                          </Pressable>
                        ))}
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setAsk(canAdd ? 'add' : 'upgrade')}
                        style={s.add}
                      >
                        <Icon name="plusCircle" size={22} color="#3A7A43" />
                        <Text style={s.addText}>Add new business</Text>
                      </Pressable>
                    </>
                  )}
                  {root.map(r => (
                    <Item
                      key={r.label}
                      row={r}
                      onPress={() => onAction(r.action)}
                    />
                  ))}
                  <Item
                    row={{
                      label: 'Business',
                      icon: 'building',
                      action: 'business-profile',
                    }}
                    onPress={() => setView('business')}
                  />
                  <Item
                    row={{
                      label: 'Settings',
                      icon: 'settings',
                      action: 'user-profile',
                    }}
                    onPress={() => setView('settings')}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onAction('sign-out')}
                    style={s.item}
                  >
                    <Icon name="logout" size={24} color={colors.error} />
                    <Text style={[s.itemText, { color: colors.error }]}>
                      Sign out
                    </Text>
                  </Pressable>
                </ScrollView>
              </>
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  onPress={() => setView('root')}
                  style={s.backRow}
                >
                  <Icon name="arrowLeft" size={22} color={colors.forest} />
                  <Text style={s.title}>
                    {view === 'business' ? 'Business' : 'Settings'}
                  </Text>
                </Pressable>
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={s.body}
                >
                  {(view === 'business' ? businessRows : settingsRows).map(
                    r => (
                      <Item
                        key={r.label}
                        row={r}
                        onPress={() => onAction(r.action)}
                      />
                    ),
                  )}
                  {view === 'settings' && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onAction('sign-out')}
                      style={s.item}
                    >
                      <Icon name="logout" size={24} color={colors.error} />
                      <Text style={[s.itemText, { color: colors.error }]}>
                        Sign out
                      </Text>
                    </Pressable>
                  )}
                </ScrollView>
              </>
            )}
          </Pressable>
        </Animated.View>
      </Pressable>
      <Sheet
        visible={ask === 'add'}
        onClose={() => setAsk(null)}
        title="Add a new business?"
      >
        <Text style={s.askText}>
          You’ll be taken to set up a new business.
          {businessLimit !== null
            ? ` It uses 1 of the ${businessLimit} business workspaces on your ${planName} plan (${businessCount} used).`
            : ''}
        </Text>
        <Button
          label="Continue to set up"
          icon="arrow"
          onPress={() => {
            setAsk(null);
            onAction('add-business');
          }}
        />
        <Button
          variant="outline"
          label="Not now"
          onPress={() => setAsk(null)}
        />
      </Sheet>
      <Sheet
        visible={ask === 'upgrade'}
        onClose={() => setAsk(null)}
        title="Upgrade for more workspaces"
      >
        <Text style={s.askText}>
          Your {planName} plan includes {businessLimit} business workspace
          {businessLimit === 1 ? '' : 's'} and you’re using {businessCount}.
          Upgrade your plan to add more businesses.
        </Text>
        <Button
          label="See plans"
          icon="arrow"
          onPress={() => {
            setAsk(null);
            onAction('upgrade');
          }}
        />
        <Button
          variant="outline"
          label="Not now"
          onPress={() => setAsk(null)}
        />
      </Sheet>
      <ToastHost />
    </Modal>
  );
}

function Item({ row, onPress }: { row: Row; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.item}>
      <Icon name={row.icon} size={24} color={colors.forest} />
      <Text style={s.itemText}>{row.label}</Text>
    </Pressable>
  );
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase() || 'J'
  );
}

const s = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(2,35,22,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.workspaceCanvas,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    flexShrink: 1,
  },
  sheetGlass: { backgroundColor: 'transparent' },
  askText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.workspaceMuted,
    marginBottom: 12,
  },
  grab: {
    paddingTop: 4,
    paddingBottom: 14,
    marginTop: -4,
    alignItems: 'center',
  },
  swipe: { maxHeight: '92%', flexShrink: 1 },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.forest,
    alignSelf: 'center',
    marginBottom: 0,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: '700', color: colors.forest },
  body: { paddingBottom: 8 },
  hint: {
    fontSize: 15,
    color: colors.workspaceMuted,
    textAlign: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  biz: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E8E2',
    backgroundColor: colors.white,
    marginTop: 8,
    marginBottom: 4,
  },
  bizOn: { backgroundColor: '#E8F2EB', borderColor: '#3A7A43' },
  tile: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#0C2216',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  bizCopy: { flex: 1 },
  bizName: { fontSize: 17, fontWeight: '600', color: colors.forest },
  bizSub: { fontSize: 13, color: colors.workspaceMuted, marginTop: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5CD',
  },
  add: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3A7A43',
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 6,
  },
  addText: { fontSize: 16, color: '#3A7A43', fontWeight: '500' },
  item: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 4,
  },
  itemText: { fontSize: 18, color: colors.forest },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 8,
    paddingVertical: 4,
  },
});
