import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { useEffect, type ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/brand';
import { Text } from '@/components/ui';
import { useSyncDeviceCurrency, useSyncTimeZone } from '@/lib/data';
import { useShowInsights } from '@/lib/pro';
import { takePendingInvite } from '@/lib/pending-invite';
import { NAV_RAIL_SIDE, NAV_RAIL_WIDTH, useWidthClass } from '@/lib/layout';
import { radius, space, useColors } from '@/theme';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

// Insights is on the web only (a Pro feature, free during the preview): its tab is always
// registered but only shown there.
const TABS: { name: string; href: '/' | '/groups' | '/activity' | '/insights' | '/profile'; label: string; icon: IconName; insights?: true }[] = [
  { name: 'index', href: '/', label: 'Home', icon: 'home' },
  { name: 'groups', href: '/groups', label: 'Groups', icon: 'groups' },
  { name: 'activity', href: '/activity', label: 'Activity', icon: 'receipt-long' },
  { name: 'insights', href: '/insights', label: 'Insights', icon: 'insights', insights: true },
  { name: 'profile', href: '/profile', label: 'Profile', icon: 'account-circle' },
];

/** One tab: icon in a pill (filled when selected) with its label underneath. Same look in the bar and the rail. */
function TabButton(allProps: TabTriggerSlotProps & { icon: IconName; label: string; stacked?: boolean; hidden?: boolean }) {
  // The trigger forwards a ref typed for a plain View; this button doesn't need it.
  const { isFocused, icon, label, ref, stacked, hidden, ...props } = allProps;
  void ref;
  const c = useColors();
  if (hidden) return null;
  const pill = c.surfaceAlt;
  const iconOn = c.primary;
  const iconOff = c.textMuted;
  const textOn = c.text;
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: !!isFocused }}
      accessibilityLabel={label}
      // In the bar each tab takes an equal share of the width; stacked in a browser's side rail they sit
      // together at the top instead of spreading down a tall window.
      style={{ alignItems: 'center', gap: 4, paddingVertical: space.sm, flex: stacked ? undefined : 1 }}>
      <View
        style={{
          width: 64,
          height: 32,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isFocused ? pill : 'transparent',
        }}>
        <MaterialIcons name={icon} size={24} color={isFocused ? iconOn : iconOff} />
      </View>
      <Text variant="caption" color={isFocused ? textOn : iconOff} style={{ fontWeight: isFocused ? '700' : '500' }}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Tab navigation. Folded (compact/medium width): a bottom bar. Unfolded (expanded width): a side rail,
 * on the left for Galaxy Folds and on the right on iOS (the iPhone Duo placeholder).
 * It's one navigator either way, so folding or unfolding keeps you on the same tab.
 */
export default function TabsLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  useSyncDeviceCurrency();
  useSyncTimeZone();
  // An invite opened or pasted before signing in: join it now, once.
  useEffect(() => {
    const token = takePendingInvite();
    if (token) router.push({ pathname: '/invite/[token]', params: { token } });
  }, []);
  const showInsights = useShowInsights();
  const rail = useWidthClass() === 'expanded';
  const railOnRight = NAV_RAIL_SIDE === 'right';

  const triggers = TABS.map((t) => (
    <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
      <TabButton icon={t.icon} label={t.label} stacked={rail && Platform.OS === 'web'} hidden={t.insights && !showInsights} />
    </TabTrigger>
  ));

  const list = rail ? (
    <TabList
      style={{
        flexDirection: 'column',
        justifyContent: 'flex-start',
        width: NAV_RAIL_WIDTH + (railOnRight ? insets.right : insets.left),
        paddingTop: insets.top + space.lg,
        paddingBottom: insets.bottom + space.lg,
        gap: space.sm,
        // Light, like the headers beside it.
        backgroundColor: c.surface,
        borderRightWidth: railOnRight ? 0 : StyleSheet.hairlineWidth,
        borderLeftWidth: railOnRight ? StyleSheet.hairlineWidth : 0,
        borderColor: c.border,
      }}>
      <View style={{ alignItems: 'center', paddingBottom: space.lg }} pointerEvents="none">
        <Logo width={56} />
      </View>
      {triggers}
    </TabList>
  ) : (
    <TabList
      style={{
        flexDirection: 'row',
        backgroundColor: c.surface,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: c.border,
        paddingBottom: insets.bottom,
        paddingHorizontal: space.sm,
      }}>
      {triggers}
    </TabList>
  );

  const slot = (
    <View style={{ flex: 1 }}>
      {/* The slot's default lets it grow as tall as the page in a browser, which stops pages scrolling;
          keeping it to the window's height lets each page's own scroll view scroll. */}
      <TabSlot style={Platform.OS === 'web' ? { flexShrink: 1, flexBasis: 0, minHeight: 0 } : undefined} />
    </View>
  );

  return (
    <Tabs style={{ flex: 1, flexDirection: rail ? 'row' : 'column', backgroundColor: c.bg }}>
      {rail && !railOnRight ? list : null}
      {slot}
      {!rail || railOnRight ? list : null}
    </Tabs>
  );
}
