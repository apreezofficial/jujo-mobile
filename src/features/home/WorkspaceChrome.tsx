import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandLockup } from '../../components/BrandLockup';
import { colors } from '../../theme';

export type WorkspaceTab = 'Home' | 'Inbox' | 'Create' | 'Grow' | 'More';
const icons: Record<WorkspaceTab, number> = {
  Home: require('../../assets/icons/home.png'),
  Inbox: require('../../assets/icons/inbox.png'),
  Create: require('../../assets/icons/create.png'),
  Grow: require('../../assets/icons/grow.png'),
  More: require('../../assets/icons/more.png'),
};

export function WorkspaceHeader({
  name,
  onOpenBusiness,
}: {
  name: string;
  onOpenBusiness: () => void;
}) {
  return (
    <View style={s.topbar}>
      <BrandLockup />
      <View style={s.spacer} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch business"
        onPress={onOpenBusiness}
        style={s.circle}
      >
        <Image
          source={require('../../assets/icons/android.png')}
          style={s.android}
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Business profile"
        onPress={onOpenBusiness}
        style={s.avatar}
      >
        <Text style={s.avatarText}>{initials(name)}</Text>
      </Pressable>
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
  return (
    <View style={s.bottomNav}>
      {(['Home', 'Inbox', 'Create', 'Grow', 'More'] as WorkspaceTab[]).map(
        item => (
          <Pressable
            key={item}
            onPress={() => onSelect(item)}
            style={[s.navItem, selected === item && s.navActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === item }}
          >
            <Image
              source={icons[item]}
              style={s.navIcon}
              resizeMode="contain"
            />
            <Text style={s.navLabel}>{item}</Text>
          </Pressable>
        ),
      )}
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
    height: 68,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 9,
  },
  spacer: { flex: 1 },
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  android: { width: 22, height: 22 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#C9D7CE',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: colors.forest },
  bottomNav: {
    height: 80,
    backgroundColor: colors.forest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingBottom: 5,
  },
  navItem: {
    flex: 1,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    gap: 0,
  },
  navActive: { backgroundColor: colors.primary },
  navIcon: { width: 24, height: 24, marginBottom: 2 },
  navLabel: { fontSize: 14, color: colors.white },
});
