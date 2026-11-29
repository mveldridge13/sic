/**
 * Help guide: Scan a receipt. A numbered walkthrough; each step says where to tap and shows a small
 * drawing of the button to look for. Keep the wording in step with add-expense.tsx.
 */
import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { Logo, SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { B, BSmall, FakeButton, FakeChip, FakeField, Problem, Step, useGlow } from '@/components/help';
import { Button, Card, Divider, Text } from '@/components/ui';
import { radius, space, useColors } from '@/theme';

function FakeCount({ name, count, amount, glowPlus }: { name: string; count: number; amount: string; glowPlus?: boolean }) {
  const c = useColors();
  const ring = useGlow(3);
  const round = (sign: string, glow?: boolean) => (
    <View
      style={[
        {
          width: 30,
          height: 30,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          alignItems: 'center',
          justifyContent: 'center',
        },
        glow ? ring : null,
      ]}>
      <Text variant="label">{sign}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Text variant="label" style={{ flex: 1 }}>
        {name}
      </Text>
      {round('−')}
      <Text variant="label" style={{ width: 20, textAlign: 'center', fontWeight: '700' }}>
        {count}
      </Text>
      {round('+', glowPlus)}
      <Text muted style={{ width: 60, textAlign: 'right', fontSize: 14, fontVariant: ['tabular-nums'] }}>
        {amount}
      </Text>
    </View>
  );
}

function LineHeader({ name, price }: { name: string; price: string }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      <Text variant="label" style={{ flex: 1, fontWeight: '700' }}>
        {name}
      </Text>
      <Text variant="label" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
        {price}
      </Text>
    </View>
  );
}

export default function ScanReceiptGuide() {
  return (
    <HeroScreen
      nav="back"
      right={<Logo width={64} />}
      eyebrow="Receipt scanning"
      title="Scan a receipt"
      subtitleNode={
        <Text variant="body" muted>
          Take a photo and <SicName /> fills in the expense for you: the shop, the total, the date and every item. You just check
          who had what.
        </Text>
      }>
      <Stack.Screen options={{ headerShown: false }} />
      <Gutter>
        <View style={{ gap: space.md }}>
          <Step
            n={1}
            title="Open the group"
            picture={
              <View style={{ alignItems: 'flex-end' }}>
                <FakeButton label="＋ Add expense" glow style={{ borderRadius: radius.pill }} />
              </View>
            }>
            Go to <B>Groups</B>, tap the group you paid for, then tap <B>Add expense</B> at the bottom.
          </Step>

          <Step
            n={2}
            title="Tap Scan receipt"
            picture={
              <>
                <Text variant="caption" muted>
                  Add expense
                </Text>
                <FakeButton label="📷 Scan receipt" kind="soft" glow />
                <FakeField placeholder="What was it for?" />
              </>
            }>
            It’s at the top of the form, before you type anything. The group is already picked for you.
          </Step>

          <Step
            n={3}
            title="First time only: tap Accept"
            picture={
              <>
                <Text variant="label" style={{ fontWeight: '700' }}>
                  Scan receipts with AI?
                </Text>
                <FakeButton label="Accept" glow />
                <FakeButton label="Decline" kind="plain" />
              </>
            }>
            <SicName /> asks once if it can send the photo to be read. Only the photo is sent, not your name, email or group.
          </Step>

          <Step
            n={4}
            title="Take the photo"
            picture={
              <Text variant="caption" style={{ lineHeight: 19 }}>
                <BSmall>Tip:</BSmall> get the whole receipt in, flat and in good light.
              </Text>
            }>
            Tap <B>Take a photo</B>, or <B>Choose from photos</B> if you already have one. Handwritten receipts work too.
          </Step>

          <Step
            n={5}
            title={
              <>
                Check what <SicName /> filled in
              </>
            }>
            <SicName /> fills in the shop, total, date and category. The items list opens on its own, with everyone sharing every item
            to start with.
          </Step>

          <Step
            n={6}
            title="Untick people who didn’t have it"
            picture={
              <>
                <LineHeader name="Garlic prawns" price="$24.00" />
                <Text variant="caption" muted>
                  Who had it?
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                  <FakeChip label="You" on />
                  <FakeChip label="Sam" on />
                  <FakeChip label="Priya" on={false} glow />
                </View>
              </>
            }
            tip={
              <>
                Missed something? Tap <BSmall>＋ Add item</BSmall> at the bottom of the list. Tap <BSmall>×</BSmall> to remove one.
              </>
            }>
            Under each item, <B>Who had it?</B> Tap a name to take them off. Fix a name or price by tapping it.
          </Step>

          <Step
            n={7}
            title="Not shared evenly? Set the counts"
            picture={
              <>
                <LineHeader name="3 × Coke" price="$15.00" />
                <FakeCount name="You" count={2} amount="$10.00" glowPlus />
                <FakeCount name="Sam" count={1} amount="$5.00" />
              </>
            }
            after={
              <>
                No need to split the line or work out the price of one Coke. <SicName /> does the maths.
              </>
            }>
            For a line like 3 Cokes, tap <B>Not shared evenly? Set how many each had</B>, then use − and + for each person.
          </Step>

          <Step n={8} title="Tap Save" picture={<FakeButton label="Save" glow />}>
            Tax, tips and anything else not on an item are split in proportion, so whoever had more pays more. The photo is kept
            with the expense, and everyone in the group can see it in <B>⋯ → Receipts</B>.
          </Step>
        </View>
      </Gutter>

      <View style={{ gap: space.md }}>
        <SectionTitle title="If something’s not right" />
        <Gutter>
          <Card style={{ paddingVertical: space.xs }}>
            <Problem title="I can’t see Scan receipt">
              Turn it on in Profile → Receipt scanning. It also doesn’t show when you’re editing an expense or making a recurring one.
            </Problem>
            <Divider />
            <Problem title="It says “Couldn’t find the total”">Type the total in yourself. The items it read are still there.</Problem>
            <Divider />
            <Problem title="The receipt is in another currency">
              <SicName /> converts it at today’s rate. Tap the rate to change it.
            </Problem>
          </Card>
        </Gutter>
      </View>

      <Gutter>
        <Button label="Try it now: Add expense" onPress={() => router.push('/add-expense')} />
      </Gutter>
    </HeroScreen>
  );
}
