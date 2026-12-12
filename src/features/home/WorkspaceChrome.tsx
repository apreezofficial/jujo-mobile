import { SvgXml } from 'react-native-svg';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { GlassBackdrop, useGlass } from '../../components/Glass';
import { colors } from '../../theme';

export type WorkspaceTab =
  | 'Home'
  | 'Campaign'
  | 'Create'
  | 'Inbox'
  | 'Grow'
  | 'More';
const barTabs: Exclude<WorkspaceTab, 'Grow'>[] = [
  'Home',
  'Campaign',
  'Create',
  'Inbox',
  'More',
];
const icons: Record<Exclude<WorkspaceTab, 'Grow'>, string> = {
  Campaign: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 2.5a5 5 0 0 0-2.9 9.1c.5.4.9 1 .9 1.7v.4h4v-.4c0-.7.4-1.300.9-1.700A5 5 0 0 0 10 2.500Z M8 16h4 M8.800 17.800h2.400" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="white"/></svg>`,
  Home: `<svg preserveAspectRatio="none" overflow="visible" style="display: block;" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
<g id="home-2">
<path id="Vector" d="M7.51667 2.36667L3.025 5.86667C2.275 6.45 1.66667 7.69167 1.66667 8.63333V14.8083C1.66667 16.7417 3.24167 18.325 5.175 18.325H14.825C16.7583 18.325 18.3333 16.7417 18.3333 14.8167V8.75C18.3333 7.74167 17.6583 6.45 16.8333 5.875L11.6833 2.26667C10.5167 1.45 8.64167 1.49167 7.51667 2.36667Z" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
<path id="Vector_2" d="M10 14.9917V12.4917" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
<g id="Vector_3" opacity="0">
</g>
</g>
</svg>`,
  Inbox: `<svg preserveAspectRatio="none" overflow="visible" style="display: block;" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
<g id="messages">
<g id="Group">
<path id="Vector" d="M14.9833 8.99167V12.325C14.9833 12.5417 14.975 12.75 14.95 12.95C14.7583 15.2 13.4333 16.3167 10.9917 16.3167H10.6583C10.45 16.3167 10.25 16.4167 10.125 16.5833L9.12501 17.9167C8.68334 18.5083 7.96667 18.5083 7.525 17.9167L6.52499 16.5833C6.41666 16.4417 6.175 16.3167 5.99167 16.3167H5.65834C3.00001 16.3167 1.66667 15.6583 1.66667 12.325V8.99167C1.66667 6.55001 2.79167 5.22501 5.03334 5.03334C5.23334 5.00834 5.44167 5 5.65834 5H10.9917C13.65 5 14.9833 6.33334 14.9833 8.99167Z" stroke-width="1.25" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
</g>
<path id="Vector_2" d="M18.3167 5.65834V8.99167C18.3167 11.4417 17.1917 12.7583 14.95 12.95C14.975 12.75 14.9833 12.5417 14.9833 12.325V8.99167C14.9833 6.33334 13.65 5 10.9917 5H5.65834C5.44167 5 5.23334 5.00834 5.03334 5.03334C5.22501 2.79167 6.55001 1.66667 8.99167 1.66667H14.325C16.9833 1.66667 18.3167 3.00001 18.3167 5.65834Z" stroke-width="1.25" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
<g id="Vector_3" opacity="0">
</g>
<path id="Vector_4" d="M11.2462 11.0417H11.2537" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
<path id="Vector_5" d="M8.32958 11.0417H8.33708" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
<path id="Vector_6" d="M5.41292 11.0417H5.42042" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
</g>
</svg>`,
  Create: `<svg preserveAspectRatio="none" overflow="visible" style="display: block;" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
<g id="add">
<path id="Vector" d="M5 10H15" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="#FFFFFF"/>
<path id="Vector_2" d="M10 15V5" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="#FFFFFF"/>
<g id="Vector_3" opacity="0">
</g>
</g>
</svg>`,
  More: `<svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="1.6"><rect x="3" y="3" width="7" height="9" rx="1.7"/><rect x="14" y="3" width="7" height="5" rx="1.7"/><rect x="3" y="16" width="7" height="5" rx="1.7"/><rect x="14" y="12" width="7" height="9" rx="1.7"/></svg>`,
};

export function greetingNow(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function WorkspaceHeader({
  name,
  onOpenBusiness,
  greeting = 'Hello',
}: {
  name: string;
  onOpenBusiness: () => void;
  greeting?: string;
}) {
  const first = name.trim().split(/\s+/)[0] || 'there';
  return (
    <View style={s.topbar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch business"
        onPress={onOpenBusiness}
        style={s.avatar}
      >
        <Text style={s.avatarText}>{initials(name)}</Text>
      </Pressable>
      <Text style={s.hello} numberOfLines={1}>
        {greeting} {first},
      </Text>
      <View style={s.spacer} />
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel="Notifications"
        style={s.bell}
      >
        <Icon name="bell" size={22} color={colors.forest} />
      </View>
    </View>
  );
}

export function BottomNavigation({
  selected,
  onSelect,
}: {
  selected: WorkspaceTab;
  onSelect: (tab: WorkspaceTab) => void;
}) {
  const active: WorkspaceTab = selected === 'Grow' ? 'More' : selected;
  const glass = useGlass();
  return (
    <View style={[s.bottomNav, glass && s.bottomNavGlass]}>
      <GlassBackdrop tint="#F4F7F499" />
      {barTabs.map(item => {
        const on = active === item;
        const xml = icons[item].replace(
          /#FFFFFF|#fff|white/gi,
          on ? '#FFFFFF' : '#0C1A14',
        );
        return (
          <Pressable
            key={item}
            onPress={() => onSelect(item)}
            style={[s.navItem, on && s.navActive]}
            accessibilityRole="button"
            accessibilityLabel={item}
            accessibilityState={{ selected: on }}
          >
            <View style={s.navIcon} pointerEvents="none">
              <SvgXml xml={xml} width={24} height={24} />
            </View>
            <Text style={[s.navLabel, on && s.navLabelOn]}>{item}</Text>
          </Pressable>
        );
      })}
    </View>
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
  topbar: {
    height: 64,
    backgroundColor: colors.workspaceCanvas,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 10,
  },
  spacer: { flex: 1 },
  hello: { fontSize: 17, fontWeight: '600', color: colors.forest },
  bell: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#C9D7CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: colors.forest },
  bottomNav: {
    minHeight: 80,
    backgroundColor: colors.workspaceCanvas,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E1E8E2',
  },
  bottomNavGlass: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    marginTop: -24,
  },
  navItem: {
    flex: 1,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  navActive: { backgroundColor: '#3A7A43' },
  navIcon: { width: 24, height: 24, marginBottom: 2 },
  navLabel: { fontSize: 14, color: colors.forest },
  navLabelOn: { color: colors.white },
});
