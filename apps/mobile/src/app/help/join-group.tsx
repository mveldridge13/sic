/**
 * Help guide: Join a group. Two ways in: tap the invite link someone sent (docs/invite page →
 * Open in the app / Continue in browser → Create your account → added), or paste the code in
 * Groups → Join group (app/(tabs)/groups.tsx). Keep the wording in step with those screens.
 */
import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { Logo, SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { B, BSmall, FakeButton, FakeField, FakeHeading, Problem, Step } from '@/components/help';
import { Button, Card, Divider, Text } from '@/components/ui';
import { space } from '@/theme';

export default function JoinGroupGuide() {
  return (
    <HeroScreen
      nav="back"
      right={<Logo width={64} />}
      eyebrow="Groups"
      title="Join a group"
      subtitleNode={
        <Text variant="body" muted>
          Someone has invited you to their group. You can join with the link they sent, or with the invite code.
        </Text>
      }>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={{ gap: space.md }}>
        <SectionTitle title="With the invite link" />
        <Gutter>
          <View style={{ gap: space.md }}>
            <Step
              n={1}
              title="Tap the invite link"
              tip={
                <>
                  The link works for 14 days. On a computer, tap <BSmall>Continue in browser</BSmall> on the next page.
                </>
              }>
              Open the message or email with the invite and tap the link. A page opens saying <B>You’re invited</B>.
            </Step>

            <Step
              n={2}
              title="Open in the app"
              picture={
                <>
                  <FakeHeading title="You’re invited" />
                  <FakeButton label="Open in the app" glow />
                  <FakeButton label="Continue in browser" kind="plain" />
                </>
              }>
              Tap <B>Open in the app</B>. No app? Tap <B>Continue in browser</B> and use <SicName /> on the web instead.
            </Step>

            <Step
              n={3}
              title="Create your account"
              picture={
                <>
                  <FakeHeading title="Create your account" />
                  <FakeField placeholder="Your name" />
                  <FakeField placeholder="you@example.com" />
                  <FakeField placeholder="At least 8 characters" />
                  <FakeButton label="Create account" glow />
                </>
              }
              after={
                <>
                  Already have an account? Tap <BSmall>Sign in</BSmall> under the form instead.
                </>
              }>
              Fill in your name, email and a password, then tap <B>Create account</B>.
            </Step>

            <Step n={4} title="You’re in">
              <SicName /> adds you to the group straight away and opens it. You’ll see the expenses so far and where you stand.
            </Step>
          </View>
        </Gutter>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle title="With an invite code" />
        <Gutter>
          <View style={{ gap: space.md }}>
            <Step
              n={1}
              title="Tap Join group"
              picture={
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <FakeButton label="＋ New group" kind="plain" style={{ flex: 1 }} />
                  <FakeButton label="Join group" kind="soft" glow style={{ flex: 1 }} />
                </View>
              }>
              Go to the <B>Groups</B> tab. <B>Join group</B> is next to New group at the top.
            </Step>

            <Step
              n={2}
              title="Paste the code"
              picture={
                <>
                  <FakeHeading title="Join a group" />
                  <Text variant="caption" muted>
                    Invite code or link
                  </Text>
                  <FakeField placeholder="Paste it here" glow />
                </>
              }
              tip="The whole invite link works here too, not just the code.">
              Paste the code into <B>Invite code or link</B>. On the invite page, <B>Copy invite code</B> copies it for you.
            </Step>

            <Step n={3} title="Tap Join group" picture={<FakeButton label="Join group" glow />}>
              The group opens once you’ve joined.
            </Step>
          </View>
        </Gutter>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle title="If something’s not right" />
        <Gutter>
          <Card style={{ paddingVertical: space.xs }}>
            <Problem title="It says the invite didn’t work">
              Invites stop working after 14 days, or if the owner turns them off or the group is deleted. Ask for a fresh invite.
            </Problem>
            <Divider />
            <Problem title="The app didn’t open">
              Tap Copy invite code on the invite page, then paste it in Groups → Join group. Or tap Continue in browser.
            </Problem>
            <Divider />
            <Problem title="They’d already added me by name">
              Ask the owner to send you your own invite from your name in the group, so everything recorded for you becomes yours.
            </Problem>
          </Card>
        </Gutter>
      </View>

      <Gutter>
        <Button label="Try it now: go to Groups" onPress={() => router.navigate('/groups')} />
      </Gutter>
    </HeroScreen>
  );
}
