/**
 * Profile → Export your data: a spreadsheet (CSV) of the groups and kinds of data you pick, over
 * an optional date range. One file, a Group column on every row. It only holds what you can see in
 * the app (see myDataCsv), so it's also the "copy of your data" the privacy policy promises.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { Sheet } from '@/components/friendly';
import { Calendar, shortDate, todayDate } from '@/components/recurring';
import { Button, Card, Divider, Notice, Text } from '@/components/ui';
import { useMyEmail, useMyId } from '@/lib/auth';
import { useTallyData } from '@/lib/data';
import { canExport, myDataCsv, shareCsv } from '@/lib/export';
import { useGroupSummaries } from '@/store/hooks';
import { space, useColors } from '@/theme';

/** The earliest day the calendar offers. */
const EARLIEST = '2020-01-01';

function TickRow({ label, detail, ticked, onPress }: { label: string; detail?: string; ticked: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: ticked }}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
      <MaterialIcons name={ticked ? 'check-box' : 'check-box-outline-blank'} size={24} color={ticked ? c.primary : c.textMuted} />
      <View style={{ flex: 1 }}>
        <Text variant="heading">{label}</Text>
        {detail ? (
          <Text variant="caption" muted>
            {detail}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function DateRow({ label, value, empty, onPress }: { label: string; value: string | null; empty: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ? shortDate(value) : empty}. Change`}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md + 2 }}>
      <Text variant="heading" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="heading" color={c.primary} style={{ fontWeight: '700' }}>
        {value ? shortDate(value) : empty}
      </Text>
      <MaterialIcons name="calendar-today" size={20} color={c.textMuted} />
    </Pressable>
  );
}

export default function ExportScreen() {
  const myId = useMyId();
  const email = useMyEmail();
  const { data } = useTallyData();
  const summaries = useGroupSummaries();
  const [picked, setPicked] = useState<Set<string> | null>(null); // null = all groups
  const [include, setInclude] = useState({ expenses: true, payments: true, balances: true, profile: true });
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [busy, setBusy] = useState(false);

  const allIds = summaries.map((s) => s.group.id);
  const chosen = picked ? allIds.filter((id) => picked.has(id)) : allIds;
  const all = chosen.length === allIds.length;
  const toggleGroup = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  const somethingIncluded = include.profile || (chosen.length > 0 && (include.expenses || include.payments || include.balances));
  const tick = (key: keyof typeof include) => setInclude((i) => ({ ...i, [key]: !i[key] }));

  async function exportNow() {
    setBusy(true);
    try {
      const csv = myDataCsv(data, summaries, myId, email || null, { groupIds: chosen, ...include, from, to });
      await shareCsv(`sic-my-data-${todayDate()}.csv`, csv);
    } catch (e) {
      Alert.alert('Couldn’t export', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <HeroScreen nav="back" title="Export your data" subtitleNode={
        <Text variant="body" muted>
          A spreadsheet (CSV) of what you can see in <SicName />
        </Text>
      }>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ gap: space.md }}>
        <SectionTitle title="Groups" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <TickRow
              label="All groups"
              detail={`${allIds.length} ${allIds.length === 1 ? 'group' : 'groups'}, closed and hidden ones too`}
              ticked={all && allIds.length > 0}
              onPress={() => setPicked(all ? new Set() : null)}
            />
            {summaries.map((s) => (
              <View key={s.group.id}>
                <Divider />
                <TickRow
                  label={`${s.group.icon ? `${s.group.icon} ` : ''}${s.group.name}`}
                  detail={[
                    s.seesAll ? 'Everything in the group' : 'What you can see',
                    s.group.closedAt ? 'closed' : null,
                    s.group.hiddenByMe ? 'hidden' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  ticked={chosen.includes(s.group.id)}
                  onPress={() => toggleGroup(s.group.id)}
                />
              </View>
            ))}
          </Card>
        </Gutter>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle title="Include" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <TickRow label="Expenses" detail="With each person’s share" ticked={include.expenses} onPress={() => tick('expenses')} />
            <Divider />
            <TickRow label="Payments" detail="Counted and waiting to be confirmed" ticked={include.payments} onPress={() => tick('payments')} />
            <Divider />
            <TickRow label="Balances" detail="As they stand today" ticked={include.balances} onPress={() => tick('balances')} />
            <Divider />
            <TickRow label="Your details" detail="Name, email, currency and PayID" ticked={include.profile} onPress={() => tick('profile')} />
          </Card>
        </Gutter>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle title="Dates" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <DateRow label="From" value={from} empty="The start" onPress={() => setPicking('from')} />
            <Divider />
            <DateRow label="To" value={to} empty="Today" onPress={() => setPicking('to')} />
          </Card>
          <Text variant="caption" muted style={{ marginTop: space.sm }}>
            For expenses and payments. Balances are always as of today.
          </Text>
        </Gutter>
      </View>

      <Gutter>
        <View style={{ gap: space.md }}>
          {!canExport() ? <Notice tone="info">Update <SicName /> to export your data.</Notice> : null}
          <Button
            label="Export"
            onPress={() => void exportNow()}
            loading={busy}
            disabled={!canExport() || !somethingIncluded}
          />
        </View>
      </Gutter>

      <Sheet
        visible={picking !== null}
        onClose={() => setPicking(null)}
        title={picking === 'from' ? 'Export from' : 'Export up to'}
        footer={
          <Button
            kind="secondary"
            label={picking === 'from' ? 'From the start' : 'Up to today'}
            onPress={() => {
              if (picking === 'from') setFrom(null);
              else setTo(null);
              setPicking(null);
            }}
          />
        }>
        {picking ? (
          <Calendar
            key={picking}
            value={(picking === 'from' ? from : to) ?? (picking === 'from' ? (to ?? todayDate()) : todayDate())}
            min={picking === 'to' ? (from ?? EARLIEST) : EARLIEST}
            onChange={(d) => {
              if (picking === 'from') {
                setFrom(d);
                if (to && to < d) setTo(null);
              } else setTo(d);
              setPicking(null);
            }}
          />
        ) : null}
      </Sheet>
    </HeroScreen>
  );
}
