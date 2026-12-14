/**
 * Insights: where your share of the money goes and how it's changing. A Pro feature, free for
 * everyone while sic. is in preview (the page says so). On the web only for now: the tab is hidden
 * on phones and this page sends you to Activity there.
 *
 * "Your share" is your part of each expense you're in (expense_splits), whoever paid. It's worked
 * out from the expenses already on the device, which are exactly the ones you can see. Each
 * currency is counted on its own: groups in different currencies are never added together.
 *
 * Comparisons are fair: while a month is still going, it's compared with the same days of the
 * month before (1–14 December with 1–14 November), not with a whole month.
 *
 * No useMemo: the React Compiler memoizes this screen itself.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { formatMoney } from '@tally/shared';
import { Redirect, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, useColorScheme, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { CardText, FilterChips, Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { SicName } from '@/components/brand';
import { GroupIcon } from '@/components/friendly';
import { buzz, CountUp } from '@/components/fun';
import { Card, Text } from '@/components/ui';
import { useMyId } from '@/lib/auth';
import { categoryById, categoryOf, type CategoryId } from '@/lib/categories';
import { useTallyData, type Expense, type Group } from '@/lib/data';
import { useShowInsights } from '@/lib/pro';
import { usePullToRefresh } from '@/lib/pull-to-refresh';
import { brand, radius, space, useColors, type Colors } from '@/theme';

/** How many months the trend chart shows, ending with the chosen month. */
const TREND_MONTHS = 6;
/** How many of the month's biggest expenses are listed. */
const BIGGEST = 5;
/** Months looked back over for "Average month" and "Most expensive month". */
const PATTERN_MONTHS = 12;
/** Changes smaller than this read as "about the same". */
const STEADY = 0.05;

type Share = { expense: Expense; group: Group; amount: number; month: number; day: number; category: CategoryId };

/** Months counted from year 0, so "the month before" is just one less. */
const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth();
const monthDate = (index: number) => new Date(Math.floor(index / 12), index % 12, 1);
const monthName = (index: number, withYear = false) =>
  monthDate(index).toLocaleDateString(undefined, { month: 'long', ...(withYear ? { year: 'numeric' } : {}) });
const shortMonth = (index: number) => monthDate(index).toLocaleDateString(undefined, { month: 'short' });
const sum = (list: Share[]) => list.reduce((total, s) => total + s.amount, 0);

/** "28%" from 0.28. */
function percent(fraction: number) {
  return `${Math.round(Math.abs(fraction) * 100)}%`;
}

/** Change from `before` to `now` as a fraction; null when there was nothing before. */
function changeOf(now: number, before: number) {
  return before > 0 ? (now - before) / before : null;
}

export default function InsightsScreen() {
  const show = useShowInsights();
  const c = useColors();
  const myId = useMyId();
  const { data, refetch } = useTallyData();
  const pull = usePullToRefresh(refetch);
  const today = new Date();
  const thisMonth = monthIndex(today);

  // Every expense you have a share in, with what it cost you.
  const shares = (() => {
    const out: Share[] = [];
    for (const e of data.expenses) {
      const amount = e.splits.find((s) => s.userId === myId)?.amount ?? 0;
      if (amount <= 0) continue;
      const group = data.groups.find((g) => g.id === e.groupId);
      if (!group) continue;
      const at = new Date(e.occurredAt);
      out.push({ expense: e, group, amount, month: monthIndex(at), day: at.getDate(), category: categoryOf(e) });
    }
    return out;
  })();

  // Currencies you've spent in, the one you spend most in first.
  const currencies = (() => {
    const totals = new Map<string, number>();
    for (const s of shares) totals.set(s.group.currency, (totals.get(s.group.currency) ?? 0) + s.amount);
    return [...totals].sort((a, b) => b[1] - a[1]).map(([cur]) => cur);
  })();

  const [pickedCurrency, setCurrency] = useState<string | null>(null);
  const currency = pickedCurrency && currencies.includes(pickedCurrency) ? pickedCurrency : (currencies[0] ?? 'AUD');
  const [month, setMonth] = useState(thisMonth);
  // Tap a group under "By group" to see only that group; tap it again for all.
  const [groupId, setGroupId] = useState<string | null>(null);
  // Tap a category to list its expenses under it.
  const [openCategory, setOpenCategory] = useState<CategoryId | null>(null);
  const dark = useColorScheme() === 'dark';
  const [cardWide, setCardWide] = useState(false);

  const inCurrency = shares.filter((s) => s.group.currency === currency);
  const scoped = groupId ? inCurrency.filter((s) => s.group.id === groupId) : inCurrency;
  const earliest = Math.min(thisMonth, ...inCurrency.map((s) => s.month));

  // The month still going is compared with the same days of the month before.
  const partial = month === thisMonth;
  const lastDay = today.getDate();
  const ofMonth = scoped.filter((s) => s.month === month);
  const ofBefore = scoped.filter((s) => s.month === month - 1 && (!partial || s.day <= lastDay));
  const total = sum(ofMonth);
  const previous = sum(ofBefore);
  const comparedWith = partial ? 'the same period last month' : monthName(month - 1);

  const byCategory = (() => {
    const now = new Map<CategoryId, number>();
    const before = new Map<CategoryId, number>();
    for (const s of ofMonth) now.set(s.category, (now.get(s.category) ?? 0) + s.amount);
    for (const s of ofBefore) before.set(s.category, (before.get(s.category) ?? 0) + s.amount);
    return [...now]
      .sort((a, b) => b[1] - a[1])
      .map(([id, amount]) => ({ id, amount, before: before.get(id) ?? 0, change: changeOf(amount, before.get(id) ?? 0) }));
  })();

  const byGroup = (() => {
    const sums = new Map<string, { group: Group; amount: number }>();
    // Across all groups (not the picked one), so you can switch between them here.
    for (const s of inCurrency.filter((x) => x.month === month)) {
      const cur = sums.get(s.group.id);
      if (cur) cur.amount += s.amount;
      else sums.set(s.group.id, { group: s.group, amount: s.amount });
    }
    return [...sums.values()].sort((a, b) => b.amount - a.amount);
  })();

  const biggest = [...ofMonth].sort((a, b) => b.amount - a.amount).slice(0, BIGGEST);

  const monthTotal = (m: number) => sum(scoped.filter((s) => s.month === m));
  const topCategoryOf = (m: number) => {
    const sums = new Map<CategoryId, number>();
    for (const s of scoped) if (s.month === m) sums.set(s.category, (sums.get(s.category) ?? 0) + s.amount);
    return [...sums].sort((a, b) => b[1] - a[1])[0]?.[0];
  };

  const trend = Array.from({ length: TREND_MONTHS }, (_, i) => month - (TREND_MONTHS - 1) + i).map((m) => ({ m, amount: monthTotal(m) }));
  const trendMax = Math.max(1, ...trend.map((t) => t.amount));

  // Patterns over the last 12 whole months before this one (the month still going isn't whole yet).
  const patterns = (() => {
    const months = Array.from({ length: PATTERN_MONTHS }, (_, i) => thisMonth - 1 - i)
      .filter((m) => m >= earliest)
      .map((m) => ({ m, amount: sum(scoped.filter((s) => s.month === m)) }));
    const withSpending = months.filter((x) => x.amount > 0);
    const average = withSpending.length
      ? Math.round(sum(scoped.filter((s) => s.month < thisMonth && s.month >= thisMonth - PATTERN_MONTHS)) / withSpending.length)
      : 0;
    const top = [...withSpending].sort((a, b) => b.amount - a.amount)[0];
    return { average, monthsCounted: withSpending.length, top };
  })();

  // Plain observations about the month, each only when the numbers back it up (nothing is sent
  // anywhere). The first is the headline; the rest are listed under it.
  const insights = (() => {
    const out: { title: string; detail: string }[] = [];
    const top = byCategory[0];
    if (!top || total === 0) return out;
    const topCat = categoryById(top.id);
    const topChange =
      top.change === null
        ? ''
        : Math.abs(top.change) < STEADY
          ? `, about the same as ${comparedWith}`
          : `, ${top.change > 0 ? 'up' : 'down'} ${percent(top.change)} compared with ${comparedWith}`;
    out.push({
      title: `${topCat.emoji} ${topCat.name} is your biggest expense`,
      detail: `It accounts for ${percent(top.amount / total)} of your spending ${partial ? 'this month' : `in ${monthName(month)}`}${topChange}.`,
    });

    // The biggest mover besides the top one: a real change on a category that mattered before.
    const mover = byCategory
      .slice(1)
      .filter((x) => x.change !== null && Math.abs(x.change) >= 0.2 && x.before >= previous * 0.1)
      .sort((a, b) => Math.abs(b.change!) - Math.abs(a.change!))[0];
    if (mover) {
      const cat = categoryById(mover.id);
      out.push({
        title: `${cat.emoji} ${cat.name} is ${mover.change! > 0 ? 'up' : 'down'} ${percent(mover.change!)}`,
        detail: `${formatMoney(mover.amount, currency)}, against ${formatMoney(mover.before, currency)} in ${comparedWith}.`,
      });
    }

    // The same biggest category three months running.
    if (top.id === topCategoryOf(month - 1) && top.id === topCategoryOf(month - 2)) {
      out.push({
        title: `${topCat.emoji} ${topCat.name} three months running`,
        detail: `It’s been your biggest category since ${monthName(month - 2)}.`,
      });
    }
    return out;
  })();

  // The open category, if it's still in this month (switching month or currency can leave it out).
  const openRow = byCategory.find((row) => row.id === openCategory);

  if (!show) return <Redirect href="/activity" />;

  const withYear = monthDate(month).getFullYear() !== today.getFullYear();
  const change = changeOf(total, previous);
  const pickedGroup = groupId ? data.groups.find((g) => g.id === groupId) : undefined;

  const card = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <MonthArrow icon="chevron-left" label="Previous month" disabled={month <= earliest} onPress={() => setMonth((m) => m - 1)} />
        <CardText variant="label" style={{ fontWeight: '700' }}>
          {monthName(month, withYear)}
          {partial ? ' so far' : ''}
        </CardText>
        <MonthArrow icon="chevron-right" label="Next month" disabled={month >= thisMonth} onPress={() => setMonth((m) => m + 1)} />
      </View>
      <CardText variant="label" muted style={{ marginTop: space.sm }}>
        {pickedGroup ? `Your share in ${pickedGroup.name}` : 'Your share of spending'}
      </CardText>
      <CountUp
        cents={total}
        currency={currency}
        style={{
          fontSize: 40,
          lineHeight: 48,
          fontWeight: '800',
          letterSpacing: -1.2,
          color: brand.onCoral,
          fontVariant: ['tabular-nums'],
        }}
      />
      <CardText variant="caption" muted>
        {change === null
          ? total > 0
            ? `Nothing in ${comparedWith}`
            : ' '
          : Math.abs(change) < STEADY
            ? `About the same as ${comparedWith}`
            : `${change > 0 ? '▲' : '▼'} ${percent(change)} (${formatMoney(Math.abs(total - previous), currency)} ${change > 0 ? 'more' : 'less'}) than ${comparedWith}`}
      </CardText>
      {partial ? (
        <CardText variant="caption" muted>
          1–{lastDay} {shortMonth(month)} compared with 1–{lastDay} {shortMonth(month - 1)}
        </CardText>
      ) : null}
    </>
  );

  const body = (
    <>
      {/* Pro, early: so nobody's surprised when it becomes part of Pro. */}
      <Gutter>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start' }}>
          <View style={{ backgroundColor: brand.deep, borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 2 }}>
            <Text variant="label" color={brand.onDeep} style={{ fontWeight: '800' }}>
              Pro
            </Text>
          </View>
          <Text variant="caption" muted>
            Free while <SicName /> is in preview
          </Text>
        </View>
      </Gutter>

      {currencies.length > 1 ? (
        <FilterChips options={currencies.map((cur) => ({ id: cur, label: cur }))} value={currency} onChange={setCurrency} />
      ) : null}

      {insights.length > 0 ? (
        <Gutter>
          <Card style={{ gap: space.md }}>
            <Text variant="caption" muted style={{ textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '700' }}>
              💡 Spending insights
            </Text>
            {insights.map((i, index) => (
              <View key={i.title} style={{ gap: 2 }}>
                <Text variant={index === 0 ? 'heading' : 'label'} style={{ fontWeight: '700', ...(index === 0 ? { fontSize: 19 } : null) }}>
                  {i.title}
                </Text>
                <Text muted={index > 0}>{i.detail}</Text>
              </View>
            ))}
            <Text variant="caption" muted>
              Based on your recorded expenses.
            </Text>
          </Card>
        </Gutter>
      ) : null}

      {total === 0 ? (
        <Gutter>
          <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
            <Text style={{ fontSize: 40 }}>📊</Text>
            <Text muted style={{ textAlign: 'center' }}>
              {shares.length === 0
                ? 'Once you’re part of an expense, you’ll see where your money goes here.'
                : `You weren’t part of any expenses${pickedGroup ? ` in ${pickedGroup.name}` : ''} in ${monthName(month, withYear)}.`}
            </Text>
          </Card>
        </Gutter>
      ) : (
        <>
          <SectionTitle title="By category" />
          <Gutter>
            <Card style={{ gap: space.lg }}>
              {/* Wide enough: the donut on the left, the categories or the picked one's breakdown on the
                  right. Narrow: one under the other. */}
              <View
                onLayout={(e) => setCardWide(e.nativeEvent.layout.width >= SIDE_BY_SIDE)}
                style={{ flexDirection: cardWide ? 'row' : 'column', gap: space.lg, alignItems: cardWide ? 'flex-start' : 'stretch' }}>
                <View style={{ alignItems: 'center' }}>
                  <Donut
                    slices={byCategory.map((row) => ({ id: row.id, amount: row.amount, color: categoryColor(row.id, dark) }))}
                    selected={openCategory}
                    onSelect={(id) => {
                      buzz.tap();
                      setOpenCategory((cur) => (cur === id ? null : id));
                    }}>
                    {openRow ? (
                      <>
                        <Text style={{ fontSize: 22 }}>{categoryById(openRow.id).emoji}</Text>
                        <Text
                          variant="heading"
                          numberOfLines={1}
                          style={{ fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                          {formatMoney(openRow.amount, currency)}
                        </Text>
                        {/* Short lines, so nothing reaches the ring. */}
                        <Text variant="caption" muted style={{ textAlign: 'center' }}>
                          {percent(openRow.amount / total)} of total
                        </Text>
                      </>
                    ) : (
                      <>
                        <Text variant="caption" muted>
                          {byCategory.length} {byCategory.length === 1 ? 'category' : 'categories'}
                        </Text>
                        <Text
                          variant="heading"
                          numberOfLines={1}
                          style={{ fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                          {formatMoney(total, currency)}
                        </Text>
                      </>
                    )}
                  </Donut>
                </View>

                <View style={{ flex: cardWide ? 1 : undefined, minWidth: 0 }}>
                  {/* The legend: every slice by name and figure, so colour is never the only clue. While a
                  category is picked, its breakdown takes the legend's place. */}
                  {openRow ? null : (
                    <View style={{ gap: space.xs }}>
                      {byCategory.map((row) => {
                        const cat = categoryById(row.id);
                        const open = openCategory === row.id;
                        return (
                          <Pressable
                            key={row.id}
                            accessibilityRole="button"
                            accessibilityState={{ expanded: open }}
                            accessibilityLabel={`${cat.name}, ${formatMoney(row.amount, currency)}, ${percent(row.amount / total)}. ${open ? 'Hide' : 'Show'} its expenses`}
                            onPress={() => {
                              buzz.tap();
                              setOpenCategory((cur) => (cur === row.id ? null : row.id));
                            }}
                            style={({ pressed }) => ({
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: space.sm,
                              padding: space.sm,
                              borderRadius: radius.md,
                              backgroundColor: open || pressed ? c.surfaceAlt : 'transparent',
                              opacity: openCategory && !open ? 0.6 : 1,
                            })}>
                            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: categoryColor(row.id, dark) }} />
                            <Text style={{ fontSize: 18 }}>{cat.emoji}</Text>
                            <Text variant="label" numberOfLines={1} style={{ flex: 1, fontWeight: '700' }}>
                              {cat.name}
                            </Text>
                            <ChangeTag change={row.change} c={c} />
                            <Text variant="label" muted style={{ minWidth: 40, textAlign: 'right' }}>
                              {percent(row.amount / total)}
                            </Text>
                            <Text
                              variant="label"
                              style={{ fontWeight: '700', minWidth: 90, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
                              {formatMoney(row.amount, currency)}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}

                  {/* The picked category's breakdown: its expenses this month, biggest first. */}
                  {openRow ? (
                    <View style={{ gap: space.xs }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm }}>
                        <Text variant="heading" style={{ flex: 1, fontSize: 17, fontWeight: '700' }}>
                          {categoryById(openRow.id).emoji} {categoryById(openRow.id).name}
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Back to all categories"
                          hitSlop={8}
                          onPress={() => setOpenCategory(null)}
                          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
                          <MaterialIcons name="close" size={20} color={c.textMuted} />
                        </Pressable>
                      </View>
                      {/* Indented under the category's heading, with a line down the side. */}
                      <View
                        style={{
                          marginLeft: space.lg,
                          paddingLeft: space.sm,
                          borderLeftWidth: 2,
                          borderLeftColor: categoryColor(openRow.id, dark),
                          gap: space.xs,
                        }}>
                        {ofMonth
                          .filter((x) => x.category === openRow.id)
                          .sort((x, y) => y.amount - x.amount)
                          .map((x) => (
                            <ExpenseRow key={x.expense.id} share={x} currency={currency} c={c} />
                          ))}
                      </View>
                    </View>
                  ) : null}
                </View>
              </View>

              <Text variant="caption" muted>
                Change compared with {comparedWith}. Tap a slice or a category to see its expenses.
              </Text>
            </Card>
          </Gutter>
        </>
      )}

      <SectionTitle title="Spending trends" />
      <Gutter>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, height: 160 }}>
            {trend.map((t) => {
              const selected = t.m === month;
              return (
                <Pressable
                  key={t.m}
                  disabled={t.m > thisMonth || t.m < earliest}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${monthName(t.m, true)}: ${formatMoney(t.amount, currency)}`}
                  onPress={() => {
                    buzz.tap();
                    setMonth(t.m);
                  }}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 6 }}>
                  <View
                    style={{
                      width: '70%',
                      height: `${Math.max(2, (t.amount / trendMax) * 100) * 0.78}%`,
                      borderRadius: 8,
                      backgroundColor: selected ? c.primary : c.surfaceAlt,
                    }}
                  />
                  <Text variant="caption" muted={!selected} style={{ fontWeight: selected ? '700' : '500' }}>
                    {shortMonth(t.m)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text variant="caption" muted style={{ marginTop: space.sm }}>
            Your share each month. Tap a month to see it above.
          </Text>
        </Card>
      </Gutter>

      {patterns.monthsCounted > 0 || byCategory.length > 0 ? (
        <>
          <SectionTitle title="Your spending patterns" />
          <Gutter>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
              {byCategory[0] ? (
                <PatternTile
                  label="Biggest category"
                  value={`${categoryById(byCategory[0].id).emoji} ${percent(byCategory[0].amount / total)}`}
                  note={categoryById(byCategory[0].id).name}
                />
              ) : null}
              {biggest[0] ? (
                <PatternTile
                  label="Biggest expense"
                  value={formatMoney(biggest[0].amount, currency)}
                  note={biggest[0].expense.description}
                />
              ) : null}
              {patterns.monthsCounted > 0 ? (
                <PatternTile
                  label="Average month"
                  value={formatMoney(patterns.average, currency)}
                  note={`Over ${patterns.monthsCounted} ${patterns.monthsCounted === 1 ? 'month' : 'months'}`}
                />
              ) : null}
              {patterns.top ? (
                <PatternTile
                  label="Most expensive month"
                  value={formatMoney(patterns.top.amount, currency)}
                  note={monthName(patterns.top.m, true)}
                />
              ) : null}
            </View>
            <Text variant="caption" muted>
              Average and most expensive month look at the last {PATTERN_MONTHS} whole months.
            </Text>
          </Gutter>
        </>
      ) : null}

      {byGroup.length > 0 ? (
        <>
          <SectionTitle title="By group" />
          <Gutter>
            <Card style={{ gap: space.xs }}>
              {byGroup.map(({ group, amount }) => {
                const selected = group.id === groupId;
                return (
                  <Pressable
                    key={group.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${group.name}, ${formatMoney(amount, currency)}. ${selected ? 'Show all groups' : 'Show only this group'}`}
                    onPress={() => {
                      buzz.tap();
                      setGroupId((cur) => (cur === group.id ? null : group.id));
                    }}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.md,
                      padding: space.sm,
                      borderRadius: radius.md,
                      backgroundColor: selected || pressed ? c.surfaceAlt : 'transparent',
                    })}>
                    <GroupIcon group={group} size={36} />
                    <Text variant="label" numberOfLines={1} style={{ flex: 1, fontWeight: '700' }}>
                      {group.name}
                    </Text>
                    <Text variant="label" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                      {formatMoney(amount, currency)}
                    </Text>
                  </Pressable>
                );
              })}
              <Text variant="caption" muted style={{ paddingHorizontal: space.sm, marginTop: space.xs }}>
                {pickedGroup ? `Showing ${pickedGroup.name} · tap it again for all groups` : 'Tap a group to see only its spending'}
              </Text>
            </Card>
          </Gutter>
        </>
      ) : null}

      {biggest.length > 0 ? (
        <>
          <SectionTitle title="Biggest expenses" />
          <Gutter>
            <Card style={{ gap: space.xs }}>
              {biggest.map((s) => (
                <ExpenseRow key={s.expense.id} share={s} currency={currency} c={c} />
              ))}
              <Text variant="caption" muted style={{ paddingHorizontal: space.sm, marginTop: space.xs }}>
                Amounts are your share, not the whole bill.
              </Text>
            </Card>
          </Gutter>
        </>
      ) : null}
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <HeroScreen
        nav="tab"
        title="Insights"
        subtitle="Understand where your share of the money goes"
        card={card}
        cardTone="light"
        refreshing={pull.refreshing}
        onRefresh={pull.onRefresh}>
        {body}
      </HeroScreen>
    </View>
  );
}

/** ▲ 125% / ▼ 12% / New beside a category. Nothing when it's about the same. */
function ChangeTag({ change, c }: { change: number | null; c: Colors }) {
  if (change !== null && Math.abs(change) < STEADY) return null;
  const label = change === null ? 'New' : `${change > 0 ? '▲' : '▼'} ${percent(change)}`;
  return (
    <Text variant="caption" color={c.textMuted} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
      {label}
    </Text>
  );
}

/** One expense: what it was, its group and day, and your share. Opens the expense. */
function ExpenseRow({ share: s, currency, c }: { share: Share; currency: string; c: Colors }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${s.expense.description}, your share ${formatMoney(s.amount, currency)}`}
      onPress={() => router.push(`/expense/${s.expense.id}`)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.sm,
        borderRadius: radius.md,
        backgroundColor: pressed ? c.surfaceAlt : 'transparent',
      })}>
      <Text style={{ fontSize: 20 }}>{categoryById(s.category).emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text variant="label" numberOfLines={1} style={{ fontWeight: '700' }}>
          {s.expense.description}
        </Text>
        <Text variant="caption" muted numberOfLines={1}>
          {s.group.name} · {new Date(s.expense.occurredAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
        </Text>
      </View>
      <Text variant="label" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
        {formatMoney(s.amount, currency)}
      </Text>
    </Pressable>
  );
}

/** A small figure card in "Your spending patterns": two to a row. */
function PatternTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card style={{ flexGrow: 1, flexBasis: '45%', gap: 2 }}>
      <Text variant="caption" muted>
        {label}
      </Text>
      <Text variant="heading" style={{ fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <Text variant="caption" muted numberOfLines={1}>
        {note}
      </Text>
    </Card>
  );
}

/** ‹ or › beside the month on the card. */
function MonthArrow({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'chevron-left' | 'chevron-right';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={10}
      onPress={() => {
        buzz.tap();
        onPress();
      }}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : pressed ? 0.6 : 1,
        backgroundColor: 'rgba(255,255,255,0.45)',
      })}>
      <MaterialIcons name={icon} size={24} color={brand.onCoral} />
    </Pressable>
  );
}

/**
 * One colour per category, always the same one whatever the month or order. Eight distinct hues
 * (checked for colour-blind separation on sic's light and dark cards); Health and Other share a
 * neutral grey. The legend names every slice, so colour is never the only clue.
 */
const CATEGORY_COLORS: Record<CategoryId, { light: string; dark: string }> = {
  food: { light: '#257de0', dark: '#338ced' },
  groceries: { light: '#f47230', dark: '#e76624' },
  accommodation: { light: '#00b894', dark: '#00a888' },
  transport: { light: '#f2a600', dark: '#d28e05' },
  home: { light: '#ee7fac', dark: '#e24d8b' },
  bills: { light: '#008a17', dark: '#0aac23' },
  entertainment: { light: '#6a4ce2', dark: '#9887ef' },
  shopping: { light: '#ec4647', dark: '#eb6263' },
  health: { light: '#8A8091', dark: '#B5A9BD' },
  other: { light: '#8A8091', dark: '#B5A9BD' },
};
const categoryColor = (id: CategoryId, dark: boolean) => CATEGORY_COLORS[id][dark ? 'dark' : 'light'];

/** Card width (points) from which the breakdown sits beside the donut instead of under it. */
const SIDE_BY_SIDE = 560;
const DONUT = 220;
const RING = 34;
/** Degrees left empty between slices: the cut-outs. */
const CUT = 3;

/** Point on a circle, angle in degrees from 12 o'clock, clockwise. */
function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const a = polar(cx, cy, r, from);
  const b = polar(cx, cy, r, to);
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

/**
 * A donut with a gap between slices. Tapping a slice picks it (the others fade and the picked one
 * grows a little); what's in the middle is up to the caller.
 */
function Donut({
  slices,
  selected,
  onSelect,
  children,
}: {
  slices: { id: CategoryId; amount: number; color: string }[];
  selected: CategoryId | null;
  onSelect: (id: CategoryId) => void;
  children: ReactNode;
}) {
  const total = slices.reduce((t, s) => t + s.amount, 0);
  const cx = DONUT / 2;
  const r = DONUT / 2 - RING / 2 - 6;
  const cut = slices.length > 1 ? CUT : 0;
  // Where each slice starts, in degrees.
  const starts = slices.map((_, i) => (slices.slice(0, i).reduce((t, s) => t + s.amount, 0) / total) * 360);
  return (
    <View style={{ width: DONUT, height: DONUT }}>
      <Svg width={DONUT} height={DONUT} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {slices.length === 1 ? (
          <Circle cx={cx} cy={cx} r={r} stroke={slices[0]!.color} strokeWidth={RING} fill="none" onPress={() => onSelect(slices[0]!.id)} />
        ) : (
          <G>
            {slices.map((s, i) => {
              const sweep = (s.amount / total) * 360;
              const from = starts[i]! + cut / 2;
              const to = starts[i]! + Math.max(sweep - cut / 2, cut / 2 + 0.5);
              const picked = selected === s.id;
              return (
                <Path
                  key={s.id}
                  d={arc(cx, cx, r, from, to)}
                  stroke={s.color}
                  strokeWidth={picked ? RING + 8 : RING}
                  strokeOpacity={selected && !picked ? 0.35 : 1}
                  fill="none"
                  onPress={() => onSelect(s.id)}
                />
              );
            })}
          </G>
        )}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', inset: RING + 18, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        {children}
      </View>
    </View>
  );
}
