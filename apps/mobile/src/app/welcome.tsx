import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeroGlow, Logo, useLightStatusBar } from '@/components/brand';
import { Button, LinkButton, Text } from '@/components/ui';
import { savePendingInvite, usePendingInvite } from '@/lib/pending-invite';
import { brand, radius, space } from '@/theme';
import { inviteCodeFrom } from '@/lib/invite';
import { CONTENT_MAX_WIDTH } from '@/lib/layout';

const onDeepMuted = brand.onDeepMuted;

export default function WelcomeScreen() {
  const pending = usePendingInvite((state) => state.token);
  useLightStatusBar();
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  // Save the code, then sign up; after sign-up sic joins the group automatically.
  const applyCode = () => {
    if (!code.trim()) return;
    savePendingInvite(inviteCodeFrom(code));
    router.push('/sign-up');
  };
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: brand.deep }}>
      <HeroGlow />
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + space.xl,
          paddingBottom: insets.bottom + space.xl,
          paddingHorizontal: space.xl,
          justifyContent: 'space-between',
          gap: space.xl,
          // Unfolded, keep to the same centred column as every other page.
          ...(Platform.OS !== 'web' ? { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' } : null),
        }}>
        <Logo width={120} tone="light" />

        <View style={{ gap: space.xl }}>
          <View style={{ gap: space.md }}>
            <Text variant="hero" color={brand.onDeep}>
              sharing is{'\n'}
              <Text variant="hero" color={brand.accent}>
                caring<Text variant="hero" color={brand.slash}>.</Text>
              </Text>
            </Text>
            <Text variant="body" color={onDeepMuted}>
              Keep track of shared expenses without the awkward maths.
            </Text>
          </View>
        </View>

        <View style={{ gap: space.md }}>
          {pending ? (
            <View style={{ backgroundColor: brand.tintOnDeep, borderRadius: radius.md, padding: space.md }}>
              <Text variant="label" color={brand.onDeep}>
                Invite saved. Create an account or log in and you’ll be added to the group.
              </Text>
            </View>
          ) : codeOpen ? (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="Paste your invite code"
                placeholderTextColor="rgba(255,255,255,0.45)"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                selectionColor={brand.accent}
                cursorColor={brand.accent}
                returnKeyType="done"
                onSubmitEditing={applyCode}
                accessibilityLabel="Invite code"
                style={{
                  flex: 1,
                  color: brand.onDeep,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.18)',
                  borderRadius: radius.md,
                  paddingHorizontal: space.lg,
                  minHeight: 54,
                  fontSize: 16,
                }}
              />
              <View style={{ width: 110 }}>
                <Button kind="accent" label="Use code" onPress={applyCode} disabled={!code.trim()} />
              </View>
            </View>
          ) : null}
          <Button kind="accent" label="Create an account" onPress={() => router.push('/sign-up')} />
          <LinkButton label="Sign in" color={brand.onDeep} onPress={() => router.push('/sign-in')} />
          {!pending && !codeOpen ? (
            <LinkButton label="Have an invite code?" color={brand.accent} onPress={() => setCodeOpen(true)} />
          ) : null}
        </View>
      </View>
    </View>
  );
}
