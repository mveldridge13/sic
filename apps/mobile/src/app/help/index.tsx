/**
 * Profile → How to use sic: a search box and the step-by-step guides (lib/help-guides). The
 * categories start closed, so the page stays short as guides are added: tap one to see its guides.
 * Searching skips the categories and lists the matching guides.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Logo, SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { Card, Divider, Text } from '@/components/ui';
import { HELP_CATEGORIES, searchGuides, type HelpGuide } from '@/lib/help-guides';
import { PRESS_DELAY, radius, space, type as typeScale, useColors } from '@/theme';

/** `strong`: a category's tile, white on the lavender topic header. */
function IconTile({ icon, strong }: { icon: HelpGuide['icon']; strong?: boolean }) {
  const c = useColors();
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: radius.md,
        backgroundColor: strong ? c.surface : c.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <MaterialIcons name={icon} size={24} color={c.primary} />
    </View>
  );
}

/** One guide as a row: title, how long it takes, chevron. */
function GuideRow({ guide, showIcon }: { guide: HelpGuide; showIcon?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${guide.title}, ${guide.detail}`}
      unstable_pressDelay={PRESS_DELAY}
      android_ripple={{ color: c.surfaceAlt }}
      onPress={() => router.push(guide.href)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
      {showIcon ? <IconTile icon={guide.icon} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant={showIcon ? 'heading' : 'body'} style={showIcon ? undefined : { fontWeight: '600' }}>
          {guide.title}
        </Text>
        <Text variant="caption" muted>
          {guide.detail}
        </Text>
      </View>
      <MaterialIcons name="chevron-right" size={22} color={c.textMuted} />
    </Pressable>
  );
}

/** A category: tap the header to open or close its list of guides. */
function CategoryCard({ title, icon, guides }: { title: string; icon: HelpGuide['icon']; guides: HelpGuide[] }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const count = `${guides.length} ${guides.length === 1 ? 'guide' : 'guides'}`;
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}, ${count}`}
        unstable_pressDelay={PRESS_DELAY}
        onPress={() => setOpen((o) => !o)}
        // The header sits on the brand lavender (as the Sign out button), so topics stand out from guides.
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          paddingVertical: space.lg,
          paddingHorizontal: space.lg,
          backgroundColor: c.surfaceAlt,
        }}>
        <IconTile icon={icon} strong />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading" style={{ fontSize: 18, fontWeight: '800' }}>
            {title}
          </Text>
          <Text variant="caption" muted>
            {count}
          </Text>
        </View>
        <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={26} color={c.text} />
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(180)}>
          {guides.map((g) => (
            <View key={g.href} style={{ paddingHorizontal: space.lg }}>
              {g === guides[0] ? null : <Divider />}
              <View style={{ paddingLeft: 44 + space.md }}>
                <GuideRow guide={g} />
              </View>
            </View>
          ))}
        </Animated.View>
      ) : null}
    </Card>
  );
}

export default function HelpScreen() {
  const c = useColors();
  const [query, setQuery] = useState('');
  const searching = query.trim().length > 0;
  const found = searching ? searchGuides(query) : [];

  return (
    <HeroScreen
      nav="back"
      right={<Logo width={64} />}
      title={
        <>
          How to use <SicName />
        </>
      }
      subtitle="Step-by-step guides. Each one shows exactly where to tap.">
      <Stack.Screen options={{ headerShown: false }} />
      <Gutter>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: radius.md,
            paddingHorizontal: space.md,
            minHeight: 50,
          }}>
          <MaterialIcons name="search" size={22} color={c.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search, e.g. “scan a receipt”"
            placeholderTextColor={c.textMuted}
            autoCorrect={false}
            returnKeyType="search"
            selectionColor={c.focus}
            cursorColor={c.focus}
            accessibilityLabel="Search the guides"
            style={{ ...typeScale.body, flex: 1, color: c.text, paddingVertical: space.sm }}
          />
          {searching ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => setQuery('')}>
              <MaterialIcons name="close" size={20} color={c.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </Gutter>

      {searching ? (
        <View style={{ gap: space.md }}>
          <SectionTitle title={found.length ? (found.length === 1 ? '1 guide' : `${found.length} guides`) : 'No guides found'} />
          <Gutter>
            {found.length ? (
              <Card style={{ paddingVertical: 0 }}>
                {found.map((g, i) => (
                  <View key={g.href}>
                    {i > 0 ? <Divider /> : null}
                    <GuideRow guide={g} showIcon />
                  </View>
                ))}
              </Card>
            ) : (
              <Text muted>Nothing matches “{query.trim()}”. Try another word, like “group” or “receipt”.</Text>
            )}
          </Gutter>
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          <SectionTitle title="Topics" />
          <Gutter>
            <View style={{ gap: space.sm }}>
              {HELP_CATEGORIES.map((cat) => (
                <CategoryCard key={cat.title} title={cat.title} icon={cat.icon} guides={cat.guides} />
              ))}
            </View>
          </Gutter>
        </View>
      )}
    </HeroScreen>
  );
}
