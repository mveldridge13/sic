/**
 * Profile → Send feedback. First a choice: Product feedback (ideas, feature requests, things that
 * could work better) or Support (something's broken or wrong). Each asks its own two questions,
 * and a screenshot can go with either. It's emailed to feedback@sic-app.com, labelled by kind
 * (see lib/feedback.ts and the send-feedback function).
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { ZoomIn } from 'react-native-reanimated';

import { SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { buzz, SpringIn } from '@/components/fun';
import { Button, Card, Divider, Field, Notice, Text } from '@/components/ui';
import { canAttachScreenshot, pickScreenshot, sendFeedback, type FeedbackKind, type Screenshot } from '@/lib/feedback';
import { PRESS_DELAY, radius, space, useColors } from '@/theme';

const MAX = 5000;

const KINDS: Record<
  FeedbackKind,
  {
    emoji: string;
    title: string;
    detail: string;
    main: { label: string; placeholder: string };
    more: { label: string; placeholder: string };
    thanks: string;
    thanksDetail: string;
  }
> = {
  product: {
    emoji: '💡',
    title: 'Product feedback',
    detail: 'Ideas, features you’d like, things that could work better',
    main: { label: 'Your idea', placeholder: 'What would you like sic. to do, or do better?' },
    more: { label: 'How would it help? (optional)', placeholder: 'What would it make easier for you or your group?' },
    thanks: 'Thanks for the idea!',
    thanksDetail: 'Every idea is read, and it helps decide what we build next.',
  },
  support: {
    emoji: '🛟',
    title: 'Support',
    detail: 'Something’s broken, wrong or confusing',
    main: { label: 'What happened?', placeholder: 'What were you doing, and what went wrong?' },
    more: { label: 'What did you expect? (optional)', placeholder: 'What should have happened instead?' },
    thanks: 'Thanks for letting us know',
    thanksDetail: 'We’ll look into it and reply to your email.',
  },
};

function KindRow({ kind, onPress }: { kind: FeedbackKind; onPress: () => void }) {
  const c = useColors();
  const k = KINDS[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${k.title}: ${k.detail}`}
      onPress={onPress}
      android_ripple={{ color: c.surfaceAlt }}
      unstable_pressDelay={PRESS_DELAY}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.lg }}>
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: radius.md,
          backgroundColor: c.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text style={{ fontSize: 24 }}>{k.emoji}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="heading">{k.title}</Text>
        <Text variant="caption" muted>
          {k.detail}
        </Text>
      </View>
      <Text muted style={{ fontSize: 20 }}>
        ›
      </Text>
    </Pressable>
  );
}

export default function FeedbackScreen() {
  const c = useColors();
  const [kind, setKind] = useState<FeedbackKind | null>(null);
  const [message, setMessage] = useState('');
  const [details, setDetails] = useState('');
  const [screenshot, setScreenshot] = useState<Screenshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const k = kind ? KINDS[kind] : null;

  const addScreenshot = async () => {
    setError(null);
    try {
      const picked = await pickScreenshot();
      if (picked) setScreenshot(picked);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t add that picture.');
    }
  };

  const send = async () => {
    if (!kind) return;
    setBusy(true);
    setError(null);
    try {
      await sendFeedback({ kind, message: message.trim(), details: details.trim(), screenshot });
      buzz.success();
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t send your feedback. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const left = (text: string) => (text.length > MAX - 500 ? `${MAX - text.length} characters left` : undefined);

  let body;
  if (sent && k) {
    body = (
      <Gutter>
        <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
          <SpringIn
            kind="zoom"
            damping={12}
            entering={ZoomIn.springify().damping(12)}
            style={{ width: 96, height: 96, borderRadius: 30, backgroundColor: c.warm, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 50 }}>💌</Text>
          </SpringIn>
          <SpringIn kind="zoom" delay={100} entering={ZoomIn.delay(100).springify().damping(14)}>
            <Text variant="title" style={{ fontSize: 26, lineHeight: 32, textAlign: 'center' }}>
              {k.thanks}
            </Text>
          </SpringIn>
          <Text muted style={{ textAlign: 'center' }}>
            {k.thanksDetail}
          </Text>
        </Card>
        <View style={{ marginTop: space.lg }}>
          <Button label="Back to Profile" onPress={() => router.back()} />
        </View>
      </Gutter>
    );
  } else if (!kind || !k) {
    body = (
      <View style={{ gap: space.md }}>
        <SectionTitle title="What’s it about?" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <KindRow kind="product" onPress={() => setKind('product')} />
            <Divider />
            <KindRow kind="support" onPress={() => setKind('support')} />
          </Card>
        </Gutter>
      </View>
    );
  } else {
    body = (
      <Gutter>
        <View style={{ gap: space.lg }}>
          <Card style={{ gap: space.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text style={{ fontSize: 20 }}>{k.emoji}</Text>
              <Text variant="heading" style={{ flex: 1 }}>
                {k.title}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Change what it’s about" onPress={() => setKind(null)} hitSlop={10}>
                <Text variant="label" color={c.focus}>
                  Change
                </Text>
              </Pressable>
            </View>
            <Field
              label={k.main.label}
              placeholder={k.main.placeholder}
              value={message}
              onChangeText={setMessage}
              multiline
              maxLength={MAX}
              textAlignVertical="top"
              style={{ minHeight: 130 }}
              hint={left(message)}
            />
            <Field
              label={k.more.label}
              placeholder={k.more.placeholder}
              value={details}
              onChangeText={setDetails}
              multiline
              maxLength={MAX}
              textAlignVertical="top"
              style={{ minHeight: 90 }}
              hint={left(details)}
            />

            {canAttachScreenshot ? (
              screenshot ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <Image
                    source={{ uri: screenshot.uri }}
                    contentFit="cover"
                    accessibilityLabel="Your screenshot"
                    style={{ width: 64, height: 96, borderRadius: radius.sm, backgroundColor: c.surfaceAlt }}
                  />
                  <Text variant="heading" style={{ flex: 1 }}>
                    Screenshot added
                  </Text>
                  <Pressable accessibilityRole="button" onPress={() => setScreenshot(null)} hitSlop={10}>
                    <Text variant="label" color={c.danger}>
                      Remove
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={{ gap: space.xs }}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void addScreenshot()}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
                    <MaterialIcons name="add-photo-alternate" size={22} color={c.primary} />
                    <Text variant="heading" color={c.primary}>
                      Add a screenshot
                    </Text>
                    <Text muted>{kind === 'support' ? '(helps a lot)' : '(optional)'}</Text>
                  </Pressable>
                  <Text variant="caption" muted>
                    Cover anything you’d rather not share, like bank details.
                  </Text>
                </View>
              )
            ) : null}
          </Card>

          <Text variant="caption" muted>
            It goes to the <SicName /> team with your name, email, app version and {Platform.OS === 'web' ? 'browser' : 'phone model'}, so
            we can reply and look into it.
          </Text>

          {error ? <Notice>{error}</Notice> : null}
          <Button label="Send" onPress={() => void send()} loading={busy} disabled={!message.trim() || busy} />
        </View>
      </Gutter>
    );
  }

  return (
    <HeroScreen
      nav="back"
      title="Send feedback"
      subtitleNode={
        <Text variant="body" muted>
          Help us make <SicName /> better
        </Text>
      }>
      <Stack.Screen options={{ headerShown: false }} />
      {body}
    </HeroScreen>
  );
}
