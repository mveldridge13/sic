import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { formatPayId, normalisePayId, PAYID_TYPES, type PayIdType } from '@tally/shared';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';

import { SicName } from '@/components/brand';
import { Gutter, HeroScreen, SectionTitle } from '@/components/dashboard';
import { Avatar, Button, Card, Chip, Divider, Field, Notice, Text } from '@/components/ui';
import { useMyEmail, useMyId } from '@/lib/auth';
import { CURRENCIES } from '@/lib/currencies';
import { PRIVACY_URL, TERMS_URL, openLegalPage } from '@/lib/legal';
import { PAYID_CURRENCY, useRemovePayId, useSetPayId, useSetReceiptScanConsent, useTallyData, useUpdateProfile } from '@/lib/data';
import { forgetAccount } from '@/lib/offline';
import { canScanReceipts, emptyReceiptTrash } from '@/lib/receipts';
import { supabase } from '@/lib/supabase';
import { PRESS_DELAY, brand, space, useColors } from '@/theme';
import { usePullToRefresh } from '@/lib/pull-to-refresh';

/** A tappable settings row: label on the left, current value and chevron on the right. */
function SettingRow({ label, value, onPress, danger }: { label: ReactNode; value?: string; onPress?: () => void; danger?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      android_ripple={{ color: c.surfaceAlt }}
      unstable_pressDelay={PRESS_DELAY}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: space.lg,
        gap: space.md,
      }}>
      <Text variant="heading" color={danger ? c.danger : c.text} style={{ flex: 1 }}>
        {label}
      </Text>
      {value ? (
        <Text muted numberOfLines={1} style={{ maxWidth: '55%' }}>
          {value}
        </Text>
      ) : null}
      {onPress ? (
        <Text muted style={{ fontSize: 20 }}>
          ›
        </Text>
      ) : null}
    </Pressable>
  );
}

type Editing = null | 'name' | 'currency' | 'password' | 'payid' | 'receipts' | 'delete';

export default function ProfileScreen() {
  const c = useColors();
  const myId = useMyId();
  const email = useMyEmail();
  const { data, refetch } = useTallyData();
  const pull = usePullToRefresh(refetch);
  const updateProfile = useUpdateProfile();
  const setPayId = useSetPayId();
  const removePayId = useRemovePayId();

  const me = data.me;
  const myPayId = data.payIds[myId];
  const [editing, setEditing] = useState<Editing>(null);
  const setScanConsent = useSetReceiptScanConsent();
  const [payType, setPayType] = useState<PayIdType>('phone');
  const [payValue, setPayValue] = useState('');
  const [payName, setPayName] = useState('');
  const [payError, setPayError] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [password, setPassword] = useState('');
  const [passwordState, setPasswordState] = useState<{
    busy: boolean;
    error?: string;
    done?: boolean;
  }>({ busy: false });
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteState, setDeleteState] = useState<{ busy: boolean; error?: string }>({ busy: false });

  function open(section: Editing) {
    updateProfile.reset();
    setPasswordState({ busy: false });
    setPassword('');
    setDeletePassword('');
    setDeleteState({ busy: false });
    if (section === 'name') setNameDraft(me?.name ?? '');
    if (section === 'payid') {
      const current = data.payIds[myId];
      setPayType(current?.type ?? 'phone');
      setPayValue(current ? formatPayId(current.type, current.value) : '');
      setPayName(current?.accountName ?? '');
      setPayError(null);
      setPayId.reset();
    }
    setEditing((cur) => (cur === section ? null : section));
  }

  function savePayId() {
    const result = normalisePayId(payType, payValue);
    if (!result.ok) return setPayError(result.error);
    setPayError(null);
    setPayId.mutate({ type: payType, value: result.value, accountName: payName }, { onSuccess: () => setEditing(null) });
  }

  function confirmRemovePayId() {
    Alert.alert('Remove your PayID?', 'Members of groups you own will no longer see it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removePayId.mutate(undefined, { onSuccess: () => setEditing(null) }) },
    ]);
  }

  function saveName() {
    const name = nameDraft.trim();
    if (!name || name.length > 60) return;
    updateProfile.mutate({ name }, { onSuccess: () => setEditing(null) });
  }

  async function savePassword() {
    if (password.length < 8)
      return setPasswordState({
        busy: false,
        error: 'Use at least 8 characters.',
      });
    setPasswordState({ busy: true });
    const { error } = await supabase.auth.updateUser({ password });
    setPassword('');
    setPasswordState(error ? { busy: false, error: error.message } : { busy: false, done: true });
  }

  function confirmDeleteAccount() {
    if (!deletePassword) return setDeleteState({ busy: false, error: 'Enter your password to confirm it’s you.' });
    Alert.alert(
      'Delete your account?',
      'This can’t be undone. Your name, login, PayID, settings and receipt photos are deleted. In each group you become “Deleted member 1” (or 2, 3…), so balances still add up. Groups you own pass to someone else.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: deleteAccount },
      ],
    );
  }

  async function deleteAccount() {
    setDeleteState({ busy: true });
    // Check the password first, so someone holding an unlocked phone can't delete the account.
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password: deletePassword });
    if (authError) {
      return setDeleteState({
        busy: false,
        error: authError.message === 'Invalid login credentials' ? 'That password isn’t right.' : authError.message,
      });
    }
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return setDeleteState({ busy: false, error: error.message });
    // Your receipt photos were queued for deletion: ask the server to delete them now.
    emptyReceiptTrash();
    // The login no longer exists, so forget it on this phone, with everything kept for it offline.
    forgetAccount(myId);
    await supabase.auth.signOut({ scope: 'local' });
  }

  function signOut() {
    Alert.alert('Sign out of sic?', 'You can log back in any time with your email and password.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => supabase.auth.signOut(),
      },
    ]);
  }

  // Your initial, large, in the middle of the card. The camera badge is a placeholder for profile photos.
  const card = (
    <View style={{ alignItems: 'center', paddingVertical: space.sm }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a profile photo"
        onPress={() => Alert.alert('Profile photos are coming soon', 'For now, people in your groups see your initial.')}>
        <Avatar name={me?.name || email || '?'} size={88} color={brand.deep} />
        <View
          style={{
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: c.surface,
            borderWidth: 2,
            borderColor: brand.deep,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <MaterialIcons name="photo-camera" size={16} color={brand.deep} />
        </View>
      </Pressable>
    </View>
  );

  return (
    <HeroScreen
      nav="tab"
      title={me?.name || 'Profile'}
      subtitle={email ?? undefined}
      card={card}
      cardTone="light"
      refreshing={pull.refreshing}
      onRefresh={pull.onRefresh}>
      <View style={{ gap: space.md }}>
        <SectionTitle title="Account" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <SettingRow label="Name" value={me?.name} onPress={() => open('name')} />
            {editing === 'name' ? (
              <View style={{ gap: space.md, paddingBottom: space.lg }}>
                <Field
                  label="Your name"
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  autoFocus
                  maxLength={60}
                  returnKeyType="done"
                  onSubmitEditing={saveName}
                  hint="This is how you appear to people in your groups."
                />
                {updateProfile.isError ? <Notice>{updateProfile.error.message}</Notice> : null}
                <Button
                  label="Save name"
                  onPress={saveName}
                  loading={updateProfile.isPending}
                  disabled={!nameDraft.trim() || nameDraft.trim() === me?.name}
                />
              </View>
            ) : null}
            <Divider />
            <SettingRow label="Email" value={email} />
            <Divider />
            <SettingRow label="Default currency" value={me?.currency} onPress={() => open('currency')} />
            {editing === 'currency' ? (
              <View style={{ gap: space.md, paddingBottom: space.lg }}>
                <Text variant="caption" muted>
                  New groups start in this currency. Existing groups keep theirs.
                  {me?.currencyChosen ? '' : ' Right now it follows your phone’s region.'}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: space.sm,
                  }}>
                  {CURRENCIES.map((code) => (
                    <Chip
                      key={code}
                      label={code}
                      selected={me?.currency === code}
                      onPress={() => updateProfile.mutate({ currency: code }, { onSuccess: () => setEditing(null) })}
                    />
                  ))}
                </View>
                {updateProfile.isError ? <Notice>{updateProfile.error.message}</Notice> : null}
              </View>
            ) : null}
          </Card>
        </Gutter>
      </View>

      {/* PayID is Australian, so this only appears when your default currency is AUD. */}
      {me?.currency === PAYID_CURRENCY ? (
        <View style={{ gap: space.md }}>
          <SectionTitle title="Payment details" />
          <Gutter>
            <Card style={{ paddingVertical: 0 }}>
              <SettingRow
                label="PayID"
                value={myPayId ? formatPayId(myPayId.type, myPayId.value) : 'Add yours'}
                onPress={() => open('payid')}
              />
              {editing === 'payid' ? (
                <View style={{ gap: space.md, paddingBottom: space.lg }}>
                  <Text variant="caption" muted>
                    Only shared in AUD groups you own: members see it so they can copy it into their banking app to pay you back.{' '}
                    <SicName />
                    never moves money.
                  </Text>
                  <View style={{ flexDirection: 'row', gap: space.sm }}>
                    {PAYID_TYPES.map((t) => (
                      <Chip
                        key={t.id}
                        label={t.label}
                        selected={payType === t.id}
                        onPress={() => {
                          setPayType(t.id);
                          setPayValue('');
                          setPayError(null);
                        }}
                      />
                    ))}
                  </View>
                  <Field
                    label={PAYID_TYPES.find((t) => t.id === payType)?.label ?? 'PayID'}
                    value={payValue}
                    onChangeText={(v) => {
                      setPayValue(v);
                      setPayError(null);
                    }}
                    placeholder={PAYID_TYPES.find((t) => t.id === payType)?.placeholder}
                    keyboardType={payType === 'email' ? 'email-address' : payType === 'phone' ? 'phone-pad' : 'number-pad'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    error={payError ?? undefined}
                  />
                  <Field
                    label="Name on the account (optional)"
                    value={payName}
                    onChangeText={setPayName}
                    placeholder="As your bank shows it, e.g. SAM SMITH"
                    autoCapitalize="characters"
                    maxLength={140}
                    hint="Helps people check they’re paying the right person."
                  />
                  {setPayId.isError ? <Notice>{setPayId.error.message}</Notice> : null}
                  {removePayId.isError ? <Notice>{removePayId.error.message}</Notice> : null}
                  <Button label="Save PayID" onPress={savePayId} loading={setPayId.isPending} disabled={!payValue.trim()} />
                  {myPayId ? (
                    <Button kind="secondary" label="Remove PayID" onPress={confirmRemovePayId} loading={removePayId.isPending} />
                  ) : null}
                </View>
              ) : null}
            </Card>
          </Gutter>
        </View>
      ) : null}

      <View style={{ gap: space.md }}>
        <SectionTitle title="Your data" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <SettingRow label="Export your data" value="CSV" onPress={() => router.push('/export')} />
          </Card>
        </Gutter>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle title="Security" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <SettingRow label="Change password" onPress={() => open('password')} />
            {editing === 'password' ? (
              <View style={{ gap: space.md, paddingBottom: space.lg }}>
                <Field
                  label="New password"
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setPasswordState({ busy: false });
                  }}
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                  placeholder="At least 8 characters"
                  returnKeyType="done"
                  onSubmitEditing={savePassword}
                />
                {passwordState.error ? <Notice>{passwordState.error}</Notice> : null}
                {passwordState.done ? <Notice tone="info">Password updated.</Notice> : null}
                <Button label="Update password" onPress={savePassword} loading={passwordState.busy} disabled={!password} />
              </View>
            ) : null}
            <Divider />
            <SettingRow label="Delete account" danger onPress={() => open('delete')} />
            {editing === 'delete' ? (
              <View style={{ gap: space.md, paddingBottom: space.lg }}>
                <Text variant="caption" muted>
                  Your name, login, PayID, settings and the receipt photos you took are deleted for good. You don’t need to settle up first:
                  in each group your place goes to “Deleted member 1” (or 2, 3…), so what you paid and owe still adds up, and payments
                  waiting for you are confirmed by the group’s owner. Groups you own pass to a co-owner or the longest-standing member.
                </Text>
                <Field
                  label="Your password"
                  value={deletePassword}
                  onChangeText={(v) => {
                    setDeletePassword(v);
                    setDeleteState({ busy: false });
                  }}
                  secureTextEntry
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={confirmDeleteAccount}
                />
                {deleteState.error ? <Notice>{deleteState.error}</Notice> : null}
                <Button
                  kind="danger"
                  label="Delete my account"
                  onPress={confirmDeleteAccount}
                  loading={deleteState.busy}
                  disabled={!deletePassword}
                />
              </View>
            ) : null}
          </Card>
        </Gutter>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle title="App" />
        <Gutter>
          <Card style={{ paddingVertical: 0 }}>
            <SettingRow label="Notifications" value="Coming soon" />
            <Divider />
            {/* Receipt scanning sends photos to Anthropic, so it's on only once you've agreed. */}
            {canScanReceipts ? (
              <>
                <SettingRow
                  label="Receipt scanning"
                  value={me?.receiptScanConsent ? 'On' : me?.receiptScanConsent === false ? 'Off' : 'Not set up'}
                  onPress={() => open('receipts')}
                />
                {editing === 'receipts' ? (
                  <View style={{ gap: space.md, paddingBottom: space.lg }}>
                    <Text variant="caption" muted>
                      To read a receipt, <SicName /> sends the photo to Anthropic, the company that makes the Claude AI, outside Australia.
                      Only the photo is sent, not your name, email or group. Off means nothing is sent and Scan receipt is hidden.
                    </Text>
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <Chip
                        label="On"
                        selected={me?.receiptScanConsent === true}
                        onPress={() => setScanConsent.mutate(true, { onSuccess: () => setEditing(null) })}
                      />
                      <Chip
                        label="Off"
                        selected={me?.receiptScanConsent === false}
                        onPress={() => setScanConsent.mutate(false, { onSuccess: () => setEditing(null) })}
                      />
                    </View>
                    {setScanConsent.isError ? <Notice>{setScanConsent.error.message}</Notice> : null}
                  </View>
                ) : null}
                <Divider />
              </>
            ) : null}
            {/* In-app guides: phone app only for now. */}
            {Platform.OS !== 'web' ? (
              <>
                <SettingRow
                  label={
                    <>
                      How to use <SicName />
                    </>
                  }
                  value="Guides"
                  onPress={() => router.push('/help')}
                />
                <Divider />
              </>
            ) : null}
            <SettingRow label="Send feedback" onPress={() => router.push('/feedback')} />
            <Divider />
            <SettingRow label="Privacy policy" onPress={() => openLegalPage(PRIVACY_URL)} />
            <Divider />
            <SettingRow label="Terms of use" onPress={() => openLegalPage(TERMS_URL)} />
            <Divider />
            <SettingRow label="Version" value={Constants.expoConfig?.version ?? '—'} />
          </Card>
          <Button kind="secondary" label="Sign out" onPress={signOut} />
          <Text variant="caption" muted style={{ textAlign: 'center', color: c.textMuted }}>
            <SicName /> · sharing is caring
          </Text>
        </Gutter>
      </View>
    </HeroScreen>
  );
}
