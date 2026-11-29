/**
 * Profile → How to use sic: a search box and the step-by-step guides by category (lib/help-guides).
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Logo, SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { Card, Text } from '@/components/ui';
import { HELP_CATEGORIES, searchGuides, type HelpGuide } from '@/lib/help-guides';
import { PRESS_DELAY, radius, space, type as typeScale, useColors } from '@/theme';

function GuideCard({ guide }: { guide: HelpGuide }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${guide.title}, ${guide.detail}`}
      unstable_pressDelay={PRESS_DELAY}
      onPress={() => router.push(guide.href)}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: radius.md,
            backgroundColor: c.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <MaterialIcons name={guide.icon} size={22} color={c.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading">{guide.title}</Text>
          <Text variant="caption" muted>
            {guide.detail}
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={22} color={c.textMuted} />
      </Card>
    </Pressable>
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
            <View style={{ gap: space.sm }}>
              {found.length ? (
                found.map((g) => <GuideCard key={g.href} guide={g} />)
              ) : (
                <Text muted>Nothing matches “{query.trim()}”. Try another word, like “group” or “receipt”.</Text>
              )}
            </View>
          </Gutter>
        </View>
      ) : (
        HELP_CATEGORIES.map((cat) => (
          <View key={cat.title} style={{ gap: space.md }}>
            <SectionTitle title={cat.title} />
            <Gutter>
              <View style={{ gap: space.sm }}>
                {cat.guides.map((g) => (
                  <GuideCard key={g.href} guide={g} />
                ))}
              </View>
            </Gutter>
          </View>
        ))
      )}
    </HeroScreen>
  );
}
