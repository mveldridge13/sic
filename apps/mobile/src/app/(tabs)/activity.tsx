import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Logo } from '@/components/brand';
import { CardText, Gutter, HeroScreen, StatRow, TotalPill } from '@/components/dashboard';
import { GroupIcon, Sheet } from '@/components/friendly';
import { Bouncy, buzz, CountUp } from '@/components/fun';
import { Bubble } from '@/components/group-visuals';
import { Button, Card, Notice, Text } from '@/components/ui';
import { useMyId } from '@/lib/auth';
import { useNameOf, useTallyData } from '@/lib/data';
import { CATEGORIES, categoryById, categoryOf, type CategoryId } from '@/lib/categories';
import { CategoryGrid } from '@/components/category-grid';
import { matchesSearch } from '@/lib/search';
import { dayLabel } from '@/lib/format';
import { useActivity, type ActivityItem } from '@/store/hooks';
import { brand, radius, space, type, useColors, type Colors } from '@/theme';
import { usePullToRefresh } from '@/lib/pull-to-refresh';

/** The feed shows this many months at first, and adds this many each time you tap Show older. */
const MONTHS_STEP = 3;

type Kind = 'all' | 'expenses' | 'payments' | 'mine';

/** The friendly empty card: a big emoji and a line. */
function Empty({ emoji, text }: { emoji: string; text: string }) {
  return (
    <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
      <Text style={{ fontSize: 40 }}>{emoji}</Text>
      <Text muted style={{ textAlign: 'center' }}>
        {text}
      </Text>
    </Card>
  );
}

/** One big tile in the "Show activity from" panel. */
function GroupTile({
  c,
  icon,
  label,
  count,
  selected,
  onPress,
}: {
  c: Colors;
  icon: ReactNode;
  label: string;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <View style={{ width: '48%' }}>
      <Bouncy
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={`${label}, ${count} ${count === 1 ? 'item' : 'items'}`}
        onPress={onPress}
        style={{
          alignItems: 'center',
          gap: space.sm,
          paddingVertical: space.lg,
          paddingHorizontal: space.md,
          borderRadius: radius.xl - 6,
          backgroundColor: selected ? c.primary : c.surfaceAlt,
        }}>
        {icon}
        <Text variant="heading" color={selected ? c.onPrimary : c.text} numberOfLines={1} style={{ fontWeight: '700' }}>
          {label}
        </Text>
        <Text variant="caption" color={selected ? c.onPrimary : c.textMuted}>
          {selected ? 'Showing now' : `${count} ${count === 1 ? 'item' : 'items'}`}
        </Text>
      </Bouncy>
    </View>
  );
}
const KIND_WORDS: Record<Exclude<Kind, 'all'>, string> = { expenses: 'expenses', payments: 'payments', mine: 'items with you in them' };

/** A month's heading in the feed: "November · 64 items". Tap to open or fold the month. */
function MonthRow({ label, count, open, onPress }: { label: string; count: number; open: boolean; onPress?: () => void }) {
  const items = `${count} ${count === 1 ? 'item' : 'items'}`;
  return (
    <Bouncy
      scaleTo={0.98}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'header'}
      accessibilityState={onPress ? { expanded: open } : undefined}
      accessibilityLabel={`${label}, ${items}${onPress ? `. ${open ? 'Collapse' : 'Expand'}` : ''}`}
      onPress={() => {
        if (!onPress) return;
        buzz.tap();
        onPress();
      }}
      // Dark purple, so a month never looks like one of your own (lavender) expenses.
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingVertical: space.md,
        paddingHorizontal: space.lg,
        borderRadius: radius.xl - 6,
        backgroundColor: brand.deep,
      }}>
      <Text variant="heading" color={brand.onDeep} style={{ flex: 1, fontSize: 19, fontWeight: '700' }}>
        {label}
      </Text>
      <View style={{ backgroundColor: brand.tintOnDeep, borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 2 }}>
        <Text variant="label" color={brand.onDeep} style={{ fontWeight: '700' }}>
          {items}
        </Text>
      </View>
      {onPress ? <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={26} color={brand.onDeep} /> : null}
    </Bouncy>
  );
}

export default function ActivityScreen() {
  const c = useColors();
  const myId = useMyId();
  const { data, refetch, error } = useTallyData();
  const pull = usePullToRefresh(refetch);
  const all = useActivity();
  const [kind, setKind] = useState<Kind>('all');
  const [groupId, setGroupId] = useState<string>('all');
  const [pickingGroup, setPickingGroup] = useState(false);
  // Only expenses of one category (payments have none, so they're hidden while one is picked).
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all');
  const [pickingCategory, setPickingCategory] = useState(false);
  const expenseCategory = (id: string) => {
    const e = data.expenses.find((x) => x.id === id);
    return e ? categoryOf(e) : null;
  };
  // Search: the 🔍 in the header opens a box; the summary card steps aside while it's open.
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const name = useNameOf();
  const closeSearch = () => {
    setSearching(false);
    setQuery('');
  };
  // Tap a figure on the card to show only those items; tap it again to show everything.
  const toggle = (k: Exclude<Kind, 'all'>) => setKind((cur) => (cur === k ? 'all' : k));
  const pickedGroup = groupId === 'all' ? undefined : data.groups.find((g) => g.id === groupId);
  const groupName = pickedGroup?.name ?? 'All groups';

  // This month's figures, in the currency you use most.
  const month = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const thisMonth = data.expenses.filter((e) => e.occurredAt >= start);
    const byCurrency = new Map<string, number>();
    for (const e of thisMonth) {
      const currency = data.groups.find((g) => g.id === e.groupId)?.currency ?? 'USD';
      const share = e.splits.find((s) => s.userId === myId)?.amount ?? 0;
      byCurrency.set(currency, (byCurrency.get(currency) ?? 0) + share);
    }
    const [currency, myShare] = [...byCurrency].sort((a, b) => b[1] - a[1])[0] ?? ['USD', 0];
    return {
      label: now.toLocaleDateString(undefined, { month: 'long' }),
      currency,
      myShare,
    };
  }, [data, myId]);

  const filtered = useMemo(
    () =>
      all.filter(
        (i) =>
          (groupId === 'all' || i.groupId === groupId) &&
          (categoryFilter === 'all' || (i.kind === 'expense' && expenseCategory(i.id) === categoryFilter)) &&
          (kind === 'all' ||
            (kind === 'expenses' && i.kind === 'expense') ||
            (kind === 'payments' && i.kind === 'settlement') ||
            (kind === 'mine' && i.involved)) &&
          matchesSearch(i, query, {
            expense: i.kind === 'expense' ? data.expenses.find((e) => e.id === i.id) : undefined,
            group: data.groups.find((g) => g.id === i.groupId),
            name,
          }),
      ),
    // name reads data, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, kind, groupId, query, data, categoryFilter],
  );

  // How many of each kind are in the feed (for the chosen group), shown on the card.
  const counts = useMemo(() => {
    const inGroup = all.filter((i) => groupId === 'all' || i.groupId === groupId);
    return {
      expenses: inGroup.filter((i) => i.kind === 'expense').length,
      payments: inGroup.filter((i) => i.kind === 'settlement').length,
      mine: inGroup.filter((i) => i.involved).length,
    };
  }, [all, groupId]);

  // A long history makes a long, slow page, so with no search or filter the feed shows only this
  // month and the two before it (whole calendar months), and "Show older" adds 3 more at a time.
  // Searching or filtering looks through everything.
  const [months, setMonths] = useState(MONTHS_STEP);
  const windowed = query.trim() === '' && kind === 'all' && groupId === 'all' && categoryFilter === 'all';
  const shown = useMemo(() => {
    if (!windowed) return filtered;
    const now = new Date();
    const cutoff = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1).toISOString();
    const n = filtered.findIndex((i) => i.at < cutoff);
    return n === -1 ? filtered : filtered.slice(0, n);
  }, [filtered, windowed, months]);
  const olderCount = filtered.length - shown.length;

  // Split into months, and each month into days, keeping the newest-first order.
  const monthGroups = useMemo(() => {
    const now = new Date();
    const out: { key: string; label: string; count: number; days: { label: string; items: ActivityItem[] }[] }[] = [];
    for (const item of shown) {
      const d = new Date(item.at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      let month = out[out.length - 1];
      if (month?.key !== key) {
        month = {
          key,
          label: d.toLocaleDateString(undefined, {
            month: 'long',
            ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
          }),
          count: 0,
          days: [],
        };
        out.push(month);
      }
      month.count += 1;
      const label = dayLabel(item.at);
      const day = month.days[month.days.length - 1];
      if (day?.label === label) day.items.push(item);
      else month.days.push({ label, items: [item] });
    }
    return out;
  }, [shown]);
  // The newest month starts open and earlier months folded into one row each; tap a month to open
  // or fold it. Searching or filtering opens every month, so no match is tucked away.
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const isOpen = (key: string, index: number) => !windowed || (index === 0) !== flipped.has(key);
  const flipMonth = (key: string) =>
    setFlipped((cur) => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const hasAny = all.length > 0;

  const card = hasAny ? (
    <>
      <CardText variant="label" muted>
        Your share of spending in {month.label}
      </CardText>
      <CountUp
        cents={month.myShare}
        currency={month.currency}
        style={{
          fontSize: 40,
          lineHeight: 48,
          fontWeight: '800',
          letterSpacing: -1.2,
          color: brand.onCoral,
          fontVariant: ['tabular-nums'],
        }}
      />
      <StatRow>
        <TotalPill
          label="Expenses"
          value={String(counts.expenses)}
          tone="neutral"
          selected={kind === 'expenses'}
          onPress={() => toggle('expenses')}
        />
        <TotalPill
          label="Payments"
          value={String(counts.payments)}
          tone="neutral"
          selected={kind === 'payments'}
          onPress={() => toggle('payments')}
        />
        <TotalPill label="With you" value={String(counts.mine)} tone="neutral" selected={kind === 'mine'} onPress={() => toggle('mine')} />
      </StatRow>
      <CardText variant="caption" muted style={{ marginTop: space.sm }}>
        {kind === 'all' ? 'Tap a figure to filter' : `Showing ${KIND_WORDS[kind]} · tap again for all`}
      </CardText>
    </>
  ) : (
    <View style={{ gap: space.sm }}>
      <Logo width={80} />
      <CardText muted>Expenses and payments from all your groups will appear here. Tap any item to see the details.</CardText>
    </View>
  );

  // Filters and the feed.
  const body = (
    <>
      {error ? (
        <Gutter>
          <Notice>Couldn’t refresh. Pull down to try again.</Notice>
        </Gutter>
      ) : null}

      {/* Search box, opened from the 🔍 in the header. */}
      {searching ? (
        <Gutter>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              paddingLeft: space.md,
              paddingRight: space.xs,
              borderRadius: radius.pill,
              backgroundColor: c.surface,
              borderWidth: 2,
              borderColor: c.focus,
            }}>
            <MaterialIcons name="search" size={22} color={c.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholder="Search expenses, people, groups…"
              placeholderTextColor={c.textMuted}
              selectionColor={c.focus}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Search activity"
              style={{ ...type.body, flex: 1, color: c.text, paddingVertical: space.md }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close search"
              onPress={closeSearch}
              hitSlop={8}
              style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="close" size={20} color={c.textMuted} />
            </Pressable>
          </View>
          {query.trim() && monthGroups.length > 0 ? (
            <Text variant="caption" muted style={{ paddingHorizontal: space.xs }}>
              {filtered.length} {filtered.length === 1 ? 'match' : 'matches'}
            </Text>
          ) : null}
        </Gutter>
      ) : null}

      {/* One compact group picker instead of a row of chips per group, and one for the category. */}
      {hasAny ? (
        <Gutter>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {data.groups.length > 1 ? (
              <Bouncy
                accessibilityRole="button"
                accessibilityLabel={`Group: ${groupName}. Change`}
                onPress={() => {
                  buzz.tap();
                  setPickingGroup(true);
                }}
                style={{
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.sm,
                  paddingVertical: 6,
                  paddingLeft: 6,
                  paddingRight: space.md,
                  borderRadius: radius.pill,
                  backgroundColor: c.surfaceAlt,
                }}>
                {pickedGroup ? (
                  <GroupIcon group={pickedGroup} size={30} />
                ) : (
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: c.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={{ fontSize: 15 }}>🌈</Text>
                  </View>
                )}
                <Text variant="label" numberOfLines={1} style={{ maxWidth: 220, fontWeight: '700' }}>
                  {groupName}
                </Text>
                <MaterialIcons name="expand-more" size={20} color={c.textMuted} />
              </Bouncy>
            ) : null}
            <Bouncy
              accessibilityRole="button"
              accessibilityLabel={`Category: ${categoryFilter === 'all' ? 'all' : categoryById(categoryFilter).name}. Change`}
              onPress={() => {
                buzz.tap();
                setPickingCategory(true);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                paddingVertical: 6,
                paddingLeft: 6,
                paddingRight: space.md,
                borderRadius: radius.pill,
                backgroundColor: c.surfaceAlt,
              }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: c.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ fontSize: 15 }}>{categoryFilter === 'all' ? '🗂️' : categoryById(categoryFilter).emoji}</Text>
              </View>
              <Text variant="label" numberOfLines={1} style={{ maxWidth: 200, fontWeight: '700' }}>
                {categoryFilter === 'all' ? 'All categories' : categoryById(categoryFilter).name}
              </Text>
              <MaterialIcons name="expand-more" size={20} color={c.textMuted} />
            </Bouncy>
          </View>
        </Gutter>
      ) : null}

      {hasAny && monthGroups.length === 0 ? (
        <Gutter>
          {windowed ? (
            <Empty emoji="🗓️" text={`Nothing in the last ${months} months.`} />
          ) : query.trim() ? (
            <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
              <Text style={{ fontSize: 40 }}>🔍</Text>
              <Text muted style={{ textAlign: 'center' }}>
                Nothing matches “{query.trim()}”{groupId === 'all' && kind === 'all' ? '' : ' with these filters'}.
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setQuery('')} hitSlop={8}>
                <Text variant="label" color={c.primary}>
                  Clear search
                </Text>
              </Pressable>
            </Card>
          ) : (
            <Empty emoji="🔍" text="Nothing matches these filters." />
          )}
        </Gutter>
      ) : null}

      {monthGroups.map((m, index) => {
        const open = isOpen(m.key, index);
        return (
          <View key={m.key} style={{ gap: space.md }}>
            <Gutter>
              <MonthRow label={m.label} count={m.count} open={open} onPress={windowed ? () => flipMonth(m.key) : undefined} />
            </Gutter>
            {open
              ? m.days.map((s) => (
                  <View key={s.label} style={{ gap: space.sm }}>
                    <Text
                      variant="label"
                      muted
                      style={{
                        paddingHorizontal: space.lg,
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        fontSize: 12,
                      }}>
                      {s.label}
                    </Text>
                    <Gutter>
                      {s.items.map((item, i) => (
                        <Animated.View key={item.id} entering={FadeInDown.delay(Math.min(i, 6) * 35).duration(220)}>
                          <Bubble item={item} showGroup={groupId === 'all'} />
                        </Animated.View>
                      ))}
                    </Gutter>
                  </View>
                ))
              : null}
          </View>
        );
      })}

      {olderCount > 0 ? (
        <Gutter>
          <Button
            kind="secondary"
            label={`Show older (${olderCount} more)`}
            onPress={() => {
              buzz.tap();
              setMonths((m) => m + MONTHS_STEP);
            }}
          />
        </Gutter>
      ) : null}

      {!hasAny ? (
        <Gutter>
          <Empty
            emoji="🧾"
            text="No activity yet. Once someone adds an expense or records a payment in one of your groups, it’ll show up here."
          />
        </Gutter>
      ) : null}
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <HeroScreen
        nav="tab"
        title="Activity"
        subtitle={hasAny ? 'Across all your groups' : 'Nothing yet'}
        right={
          hasAny && !searching ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search activity"
              onPress={() => {
                buzz.tap();
                setSearching(true);
              }}
              hitSlop={12}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: c.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.7 : 1,
              })}>
              <MaterialIcons name="search" size={22} color={c.text} />
            </Pressable>
          ) : undefined
        }
        card={searching ? undefined : card}
        cardTone="light"
        refreshing={pull.refreshing}
        onRefresh={pull.onRefresh}>
        {body}
      </HeroScreen>

      <Sheet visible={pickingCategory} onClose={() => setPickingCategory(false)} title="Show expenses for">
        <CategoryGrid
          tiles={[{ id: 'all' as const, emoji: '🗂️', name: 'All categories' }, ...CATEGORIES].map((cat) => {
            const count =
              cat.id === 'all'
                ? all.filter((i) => groupId === 'all' || i.groupId === groupId).length
                : all.filter((i) => i.kind === 'expense' && (groupId === 'all' || i.groupId === groupId) && expenseCategory(i.id) === cat.id).length;
            return { ...cat, note: `${count} ${count === 1 ? 'item' : 'items'}` };
          })}
          selected={categoryFilter}
          onPick={(id) => {
            setCategoryFilter(id);
            setPickingCategory(false);
          }}
        />
      </Sheet>

      <Sheet visible={pickingGroup} onClose={() => setPickingGroup(false)} title="Show activity from">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md }}>
          {[{ id: 'all', name: 'All groups', icon: null }, ...data.groups].map((g) => (
            <GroupTile
              key={g.id}
              c={c}
              icon={
                g.id === 'all' ? (
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: c.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={{ fontSize: 24 }}>🌈</Text>
                  </View>
                ) : (
                  <GroupIcon group={g} size={48} />
                )
              }
              label={g.name}
              count={g.id === 'all' ? all.length : all.filter((i) => i.groupId === g.id).length}
              selected={g.id === groupId}
              onPress={() => {
                buzz.tap();
                setGroupId(g.id);
                setPickingGroup(false);
              }}
            />
          ))}
        </View>
      </Sheet>
    </View>
  );
}
