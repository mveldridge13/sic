/**
 * Help guide: Create a group. A numbered walkthrough of the New group screens (app/new-group.tsx):
 * what it's for, who's in, the name and currency, then what to do next. Keep the wording in step
 * with that screen.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { Logo, SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { B, BSmall, FakeButton, FakeChip, FakeField, FakeHeading, Problem, Step, useGlow } from '@/components/help';
import { Avatar, Button, Card, Divider, Text } from '@/components/ui';
import { groupColor, radius, space, useColors } from '@/theme';

/** A drawing of one "What's it for?" tile. */
function FakeTile({ emoji, label, glow }: { emoji?: string; label: string; glow?: boolean }) {
  const c = useColors();
  const ring = useGlow(3);
  return (
    <View
      style={[
        {
          flex: 1,
          height: 64,
          borderRadius: radius.lg,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        },
        glow ? ring : null,
      ]}>
      {emoji ? <Text style={{ fontSize: 20, lineHeight: 24 }}>{emoji}</Text> : null}
      <Text variant="label" style={{ fontWeight: '700' }}>
        {label}
      </Text>
    </View>
  );
}

/** A drawing of a person's face on "Who's in?", with the tick when they're picked. */
function FakeFace({ name, picked, glow }: { name: string; picked?: boolean; glow?: boolean }) {
  const c = useColors();
  const ring = useGlow(3);
  return (
    <View style={{ alignItems: 'center', gap: 4, width: 64 }}>
      <View style={[{ borderRadius: 22 }, glow ? ring : null]}>
        <View style={{ opacity: picked ? 0.4 : 1 }}>
          <Avatar name={name} size={44} color={groupColor(name)} />
        </View>
        {picked ? (
          <View
            style={{
              position: 'absolute',
              right: -4,
              bottom: -4,
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: c.primary,
              borderWidth: 2,
              borderColor: c.bg,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <MaterialIcons name="check" size={13} color={c.onPrimary} />
          </View>
        ) : null}
      </View>
      <Text variant="caption">{name}</Text>
    </View>
  );
}

function FakeSomeoneNew() {
  const c = useColors();
  return (
    <View style={{ alignItems: 'center', gap: 4, width: 76 }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          borderWidth: 2,
          borderStyle: 'dashed',
          borderColor: c.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <MaterialIcons name="add" size={22} color={c.primary} />
      </View>
      <Text variant="caption" color={c.primary} style={{ fontWeight: '600' }}>
        Someone new
      </Text>
    </View>
  );
}

export default function CreateGroupGuide() {
  const c = useColors();
  return (
    <HeroScreen
      nav="back"
      right={<Logo width={64} />}
      eyebrow="Groups"
      title="Create a group"
      subtitleNode={
        <Text variant="body" muted>
          A group is where you and the people you share costs with keep track of who paid for what: a trip, a share house, a
          dinner club. It takes about a minute.
        </Text>
      }>
      <Stack.Screen options={{ headerShown: false }} />
      <Gutter>
        <View style={{ gap: space.md }}>
          <Step
            n={1}
            title="Tap New group"
            picture={
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <FakeButton label="＋ New group" kind="soft" glow style={{ flex: 1 }} />
                <FakeButton label="Join group" kind="plain" style={{ flex: 1 }} />
              </View>
            }>
            Go to the <B>Groups</B> tab. <B>New group</B> is the first button at the top.
          </Step>

          <Step
            n={2}
            title="Pick what it’s for"
            picture={
              <>
                <FakeHeading eyebrow="New group" title="What’s it for?" />
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <FakeTile emoji="✈️" label="Trip" glow />
                  <FakeTile emoji="🏠" label="Home" />
                </View>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <FakeTile emoji="🛋️" label="Housemates" />
                  <FakeTile emoji="👨‍👩‍👧" label="Family" />
                </View>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <FakeTile emoji="🍽️" label="Dining" />
                  <FakeTile label="Other" />
                </View>
              </>
            }>
            Tap <B>Trip</B>, <B>Home</B>, <B>Housemates</B>, <B>Family</B>, <B>Dining</B> or <B>Other</B>. It sets the group’s
            icon and suggests a few names. <SicName /> moves on by itself.
          </Step>

          <Step
            n={3}
            title="Pick who’s in"
            picture={
              <>
                <FakeHeading eyebrow="✈️ Trip" title="Who’s in?" />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  <FakeFace name="Sam" picked />
                  <FakeFace name="Priya" glow />
                  <FakeFace name="Leo" />
                  <FakeSomeoneNew />
                </View>
              </>
            }
            after={
              <>
                Someone you haven’t split with before? Tap <BSmall>Someone new</BSmall> to pick them from your contacts, or{' '}
                <BSmall>Or type a name</BSmall>, type it and tap <BSmall>Add</BSmall>.
              </>
            }>
            People you’ve split with before are shown. Tap a face to add them and a tick appears. Tap again to take them off.
          </Step>

          <Step
            n={4}
            title="Tap That’s everyone"
            picture={<FakeButton label="That’s everyone (3)" glow />}>
            The number counts you too.
          </Step>

          <Step
            n={5}
            title="Give it a name"
            picture={
              <>
                <FakeHeading eyebrow="✈️ Trip" title="Call it…" />
                <FakeField text="Lisbon trip" glow />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                  <FakeChip label="Weekend away" on={false} />
                  <FakeChip label="Road trip" on={false} />
                  <FakeChip label="Holiday" on={false} />
                </View>
              </>
            }>
            Type a name, or tap one of the suggestions under the box.
          </Step>

          <Step
            n={6}
            title="Check the currency"
            picture={
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: space.md,
                  borderRadius: radius.md,
                  backgroundColor: c.surface,
                  borderWidth: 1,
                  borderColor: c.border,
                }}>
                <Text variant="label">A$ · Australian dollars</Text>
                <Text variant="label" color={c.focus}>
                  Change
                </Text>
              </View>
            }>
            It starts on your own currency. For a trip overseas, tap <B>Change</B> and pick the one you’ll mostly spend in. Choose
            carefully: it can’t be changed later.
          </Step>

          <Step n={7} title="Tap Create" picture={<FakeButton label="Create Lisbon trip" glow />}>
            The button has your group’s name on it. Your group is ready.
          </Step>

          <Step
            n={8}
            title="Add an expense or invite people"
            picture={
              <>
                <FakeButton label="＋ Add the first expense" glow />
                <FakeButton label="Open the group" kind="plain" />
              </>
            }
            after={
              <>
                People you added by typing their name aren’t on <SicName /> yet. To invite them, open the group, tap{' '}
                <BSmall>⋯</BSmall> and then <BSmall>Share an invite link</BSmall>.
              </>
            }>
            Tap <B>Add the first expense</B> to log something straight away, or <B>Open the group</B> to see it.
          </Step>
        </View>
      </Gutter>

      <View style={{ gap: space.md }}>
        <SectionTitle title="If something’s not right" />
        <Gutter>
          <Card style={{ paddingVertical: space.xs }}>
            <Problem title="The person I want isn’t shown">
              Only people you’ve split with before appear. Tap Someone new, or Or type a name.
            </Problem>
            <Divider />
            <Problem title="It says contacts access is turned off">
              Type their name instead, or allow contacts for <SicName /> in your phone’s Settings.
            </Problem>
            <Divider />
            <Problem title="I picked the wrong currency">
              The currency can’t be changed once the group is made. Create a new group with the right one.
            </Problem>
          </Card>
        </Gutter>
      </View>

      <Gutter>
        <Button label="Try it now: New group" onPress={() => router.push('/new-group')} />
      </Gutter>
    </HeroScreen>
  );
}
