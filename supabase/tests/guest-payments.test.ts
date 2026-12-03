/**
 * Guests saying "I've paid" from their private link: saved as waiting, the person paid confirms it
 * in the app (Confirm / Not received), and it only counts once they do. The guest can cancel one
 * that's still waiting.
 *
 * Run against the LOCAL Supabase stack: npm run test:db
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it } from 'vitest';

const URL = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const ANON =
  process.env.SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const run = Math.random().toString(36).slice(2, 8);

async function signUp(name: string): Promise<{ client: SupabaseClient; id: string }> {
  const client = createClient(URL, ANON, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signUp({ email: `${name}-${run}@example.com`, password: 'correct-horse-battery', options: { data: { name } } });
  if (error || !data.user) throw error ?? new Error('no user');
  return { client, id: data.user.id };
}
type Who = Awaited<ReturnType<typeof signUp>>;

const browser = createClient(URL, ANON, { auth: { persistSession: false } });
const view = (token: string) => browser.rpc('guest_view', { p_token: token });
const pay = (token: string, to: string, cents: number, note?: string) =>
  browser.rpc('guest_record_payment', { p_token: token, p_to_user_id: to, p_amount_cents: cents, p_note: note ?? null });
const cancel = (token: string, id: string) => browser.rpc('guest_cancel_payment', { p_token: token, p_settlement_id: id });

describe('Guests record payments', () => {
  let olive: Who; // owner
  let max: Who; // member
  let groupId: string;
  let jamie: string; // guest who owes Olive $30
  let pat: string; // another guest
  let token: string;

  const jamieBalance = async () => (await view(token)).data.balance as number;

  beforeAll(async () => {
    [olive, max] = await Promise.all([signUp('PayOlive'), signUp('PayMax')]);
    groupId = (await olive.client.rpc('create_group', { p_name: 'Fosh dinner', p_currency: 'AUD' })).data.id;
    const t = (await olive.client.rpc('create_invite', { p_group_id: groupId })).data;
    await max.client.rpc('accept_invite', { p_token: t });
    jamie = (await olive.client.rpc('add_guest', { p_group_id: groupId, p_name: 'Jamie' })).data;
    pat = (await olive.client.rpc('add_guest', { p_group_id: groupId, p_name: 'Pat' })).data;
    expect(
      (
        await olive.client.rpc('create_expense', {
          p_group_id: groupId,
          p_description: 'Dinner',
          p_amount_cents: 6000,
          p_payer_id: olive.id,
          p_split_method: 'equal',
          p_splits: [olive.id, jamie].map((id) => ({ user_id: id, amount_cents: 3000 })),
        })
      ).error,
    ).toBeNull();
    token = (await olive.client.rpc('guest_link', { p_group_id: groupId, p_guest_id: jamie })).data;
  });

  it('the page says who the guest can pay', async () => {
    const { data } = await view(token);
    expect(data.guest_id).toBe(jamie);
    expect(data.transfers).toEqual([
      { from: 'Jamie', to: 'PayOlive', amount: 3000, guest_pays: true, to_owner: true, from_id: jamie, to_id: olive.id, sent: 0, can_pay: true },
    ]);
  });

  it('only to someone they owe, with an account, and not more than they owe', async () => {
    expect((await pay(token, pat, 100)).error?.message).toMatch(/can’t confirm/);
    expect((await pay(token, max.id, 100)).error?.message).toMatch(/nothing left/);
    expect((await pay(token, olive.id, 3001)).error?.message).toMatch(/more than you owe/);
    expect((await pay(token, olive.id, 0)).error).not.toBeNull();
    expect((await pay('0'.repeat(48), olive.id, 100)).error?.message).toMatch(/isn’t working/);
  });

  it('“I’ve paid” waits for the person paid, and doesn’t count yet', async () => {
    const { data: id, error } = await pay(token, olive.id, 2000, '  Bank transfer  ');
    expect(error).toBeNull();
    expect(await jamieBalance()).toBe(-3000);

    const { data } = await view(token);
    expect(data.transfers[0]).toMatchObject({ amount: 3000, sent: 2000, can_pay: true });
    expect(data.payments).toEqual([
      expect.objectContaining({ id, amount: 2000, guest_paid: true, pending: true, can_cancel: true }),
    ]);

    // Olive is asked, exactly as when a member says they've paid.
    const waiting = (await olive.client.rpc('payments_to_confirm')).data;
    expect(waiting).toEqual([expect.objectContaining({ id, from_user_id: jamie, from_name: 'Jamie', amount_cents: 2000, group_id: groupId })]);
    const notes = (await olive.client.rpc('my_notifications')).data;
    expect(notes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'payment_to_confirm', actor_name: 'Jamie', amount_cents: 2000, settlement_id: id, settlement_status: 'pending' }),
      ]),
    );
    const { data: row } = await olive.client.from('settlements').select('note, created_by, status').eq('id', id).single();
    expect(row).toEqual({ note: 'Bank transfer', created_by: jamie, status: 'pending' });

    // Only the $10 that's left can be added.
    expect((await pay(token, olive.id, 1001)).error?.message).toMatch(/more than you owe/);
  });

  it('counts once the person paid confirms it; then it can’t be cancelled', async () => {
    const id = (await olive.client.rpc('payments_to_confirm')).data[0].id;
    expect((await olive.client.rpc('respond_to_payment', { p_settlement_id: id, p_received: true })).error).toBeNull();
    expect(await jamieBalance()).toBe(-1000);
    const { data } = await view(token);
    expect(data.transfers[0]).toMatchObject({ amount: 1000, sent: 0 });
    expect(data.payments[0]).toMatchObject({ id, pending: false, can_cancel: false });
    expect((await cancel(token, id)).error?.message).toMatch(/already been confirmed/);
  });

  it('“Not received” drops it', async () => {
    const { data: id } = await pay(token, olive.id, 1000);
    expect((await olive.client.rpc('respond_to_payment', { p_settlement_id: id, p_received: false })).error).toBeNull();
    expect(await jamieBalance()).toBe(-1000);
    expect((await view(token)).data.payments.map((p: { id: string }) => p.id)).not.toContain(id);
  });

  it('the guest can cancel one that’s still waiting, but not someone else’s', async () => {
    const { data: id } = await pay(token, olive.id, 1000);
    // A payment Olive recorded from Pat isn't Jamie's to cancel.
    const other = (await olive.client.rpc('record_settlement', { p_group_id: groupId, p_from_user_id: olive.id, p_to_user_id: max.id, p_amount_cents: 100 }))
      .data;
    expect((await cancel(token, other)).error?.message).toMatch(/not found/);
    expect((await cancel(token, id)).error).toBeNull();
    expect((await view(token)).data.transfers[0]).toMatchObject({ amount: 1000, sent: 0 });
    expect((await olive.client.rpc('payments_to_confirm')).data).toEqual([]);
  });

  it('nobody signed in can use the member functions, and a turned-off link can’t pay', async () => {
    expect(
      (await browser.rpc('record_settlement', { p_group_id: groupId, p_from_user_id: jamie, p_to_user_id: olive.id, p_amount_cents: 100 })).error,
    ).not.toBeNull();
    const t = (await olive.client.rpc('guest_link', { p_group_id: groupId, p_guest_id: pat })).data;
    await olive.client.rpc('turn_off_guest_link', { p_group_id: groupId, p_guest_id: pat });
    expect((await pay(t, olive.id, 100)).error?.message).toMatch(/isn’t working/);
  });

  it('at most 10 a day from one guest', async () => {
    // Earlier tests made 3; cancelled ones count too.
    for (let i = 0; i < 7; i++) {
      const { data: id, error } = await pay(token, olive.id, 1);
      expect(error).toBeNull();
      await cancel(token, id);
    }
    expect((await pay(token, olive.id, 1)).error?.message).toMatch(/Try again tomorrow/);
  });
});
