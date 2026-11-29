/**
 * Group ⋯ → Receipts: every receipt photo in the group, for everyone in it. Each shows the shop,
 * date, total and who paid; never anyone's share or balance (that's for the owner and co-owners).
 * Tap a photo to see it full screen; "See expense" appears on the ones you can open.
 */
import { formatMoney } from '@tally/shared';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Gutter, HeroScreen } from '@/components/dashboard';
import { Card, Notice, Text } from '@/components/ui';
import { categoryById } from '@/lib/categories';
import { useGroupReceipts, useNameOf, useTallyData, type GroupReceipt } from '@/lib/data';
import { dayLabel } from '@/lib/format';
import { usePullToRefresh } from '@/lib/pull-to-refresh';
import { useReceiptUrl } from '@/lib/receipts';
import { radius, space, useColors } from '@/theme';

function ReceiptCard({
  receipt,
  currency,
  canOpen,
  onView,
}: {
  receipt: GroupReceipt;
  currency: string;
  canOpen: boolean;
  onView: (url: string) => void;
}) {
  const c = useColors();
  const name = useNameOf();
  const url = useReceiptUrl(receipt.path);
  const emoji = receipt.category ? categoryById(receipt.category).emoji : '🧾';
  return (
    <Card style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={`Receipt for ${receipt.description}. Tap to view full screen`}
        disabled={!url.data}
        onPress={() => url.data && onView(url.data)}>
        {url.data ? (
          <Image
            source={{ uri: url.data }}
            contentFit="cover"
            contentPosition="top"
            style={{ width: 72, height: 96, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}
          />
        ) : (
          <View
            style={{
              width: 72,
              height: 96,
              borderRadius: radius.md,
              backgroundColor: c.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text muted style={{ fontSize: 24 }}>
              {url.isError ? '⚠️' : emoji}
            </Text>
          </View>
        )}
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="heading" numberOfLines={2}>
          {emoji} {receipt.description}
        </Text>
        <Text variant="caption" muted>
          {dayLabel(receipt.occurredAt)} · {name(receipt.payerId)} paid
        </Text>
        <Text variant="heading" style={{ fontVariant: ['tabular-nums'] }}>
          {formatMoney(receipt.amount, currency)}
          {receipt.original ? (
            <Text variant="caption" muted>
              {'  '}({formatMoney(receipt.original.amount, receipt.original.currency)})
            </Text>
          ) : null}
        </Text>
        {canOpen ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/expense/[id]', params: { id: receipt.expenseId } })}
            hitSlop={8}
            style={{ alignSelf: 'flex-start', marginTop: space.xs }}>
            <Text variant="label" color={c.primary}>
              See expense ›
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Card>
  );
}

export default function ReceiptsScreen() {
  const insets = useSafeAreaInsets();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { data } = useTallyData();
  const group = data.groups.find((g) => g.id === groupId);
  const receipts = useGroupReceipts(groupId);
  const pull = usePullToRefresh(receipts.refetch);
  const [viewing, setViewing] = useState<string | null>(null);
  const visible = new Set(data.expenses.map((e) => e.id));

  return (
    <HeroScreen
      nav="back"
      eyebrow={group ? `${group.icon ? `${group.icon} ` : ''}${group.name}` : undefined}
      title="Receipts"
      subtitle="Every receipt in the group. Who owes what stays with the owner and co-owners."
      {...pull}>
      <Stack.Screen options={{ headerShown: false }} />
      <Gutter>
        <View style={{ gap: space.sm }}>
          {receipts.isError ? <Notice>{receipts.error.message}</Notice> : null}
          {receipts.isLoading ? <Text muted>Loading receipts…</Text> : null}
          {receipts.data && receipts.data.length === 0 ? (
            <Notice tone="info">No receipts yet. Scan one when you add an expense and it shows here for everyone in the group.</Notice>
          ) : null}
          {(receipts.data ?? []).map((r) => (
            <ReceiptCard
              key={r.expenseId}
              receipt={r}
              currency={group?.currency ?? 'AUD'}
              canOpen={visible.has(r.expenseId)}
              onView={setViewing}
            />
          ))}
        </View>
      </Gutter>

      <Modal visible={viewing !== null} animationType="fade" onRequestClose={() => setViewing(null)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {viewing ? <Image source={{ uri: viewing }} contentFit="contain" style={{ flex: 1 }} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close receipt"
            onPress={() => setViewing(null)}
            style={{
              position: 'absolute',
              top: insets.top + space.sm,
              right: space.lg,
              paddingVertical: space.sm,
              paddingHorizontal: space.lg,
              borderRadius: radius.pill,
              backgroundColor: 'rgba(255,255,255,0.2)',
            }}>
            <Text variant="label" color="#fff">
              Close
            </Text>
          </Pressable>
        </View>
      </Modal>
    </HeroScreen>
  );
}
