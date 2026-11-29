/**
 * Receipt photos and the scan allowance, against the LOCAL Supabase stack. Run: npm run test:db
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

const photo = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]); // smallest possible JPEG markers
const uuid = () => crypto.randomUUID();

describe('Receipts', () => {
  let alice: Awaited<ReturnType<typeof signUp>>; // owner
  let bob: Awaited<ReturnType<typeof signUp>>; // member
  let cara: Awaited<ReturnType<typeof signUp>>; // member
  let outsider: Awaited<ReturnType<typeof signUp>>;
  let groupId: string;
  let otherGroupId: string;

  const upload = (who: typeof alice, path: string) =>
    who.client.storage.from('receipts').upload(path, photo, { contentType: 'image/jpeg' });
  const canRead = async (who: typeof alice, path: string) => !(await who.client.storage.from('receipts').download(path)).error;
  const addExpense = async (who: typeof alice, people = [alice, bob, cara]) => {
    const { data, error } = await who.client.rpc('create_expense', {
      p_group_id: groupId,
      p_description: 'Dinner',
      p_amount_cents: 3000,
      p_payer_id: who.id,
      p_split_method: 'equal',
      p_splits: people.map((p) => ({ user_id: p.id, amount_cents: 3000 / people.length })),
    });
    if (error) throw error;
    return data as string;
  };

  beforeAll(async () => {
    [alice, bob, cara, outsider] = await Promise.all([signUp('RcptAlice'), signUp('RcptBob'), signUp('RcptCara'), signUp('RcptOut')]);
    const { data: g } = await alice.client.rpc('create_group', { p_name: 'Dinners', p_currency: 'AUD' });
    groupId = g.id;
    for (const who of [bob, cara]) {
      const { data: t } = await alice.client.rpc('create_invite', { p_group_id: groupId });
      await who.client.rpc('accept_invite', { p_token: t });
    }
    const { data: other } = await alice.client.rpc('create_group', { p_name: 'Other', p_currency: 'AUD' });
    otherGroupId = other.id;
  });

  it('lets members upload to their group, but not outsiders or outside a group folder', async () => {
    expect((await upload(bob, `${groupId}/${uuid()}.jpg`)).error).toBeNull();
    expect((await upload(outsider, `${groupId}/${uuid()}.jpg`)).error).not.toBeNull();
    expect((await upload(bob, `not-a-group/${uuid()}.jpg`)).error).not.toBeNull();
  });

  it('shows a photo to everyone in the group, and keeps it from everyone else', async () => {
    const path = `${groupId}/${uuid()}.jpg`;
    await upload(bob, path);
    // Before it's on an expense, only the uploader sees it.
    expect(await canRead(bob, path)).toBe(true);
    expect(await canRead(alice, path)).toBe(false);

    const expenseId = await addExpense(bob);
    expect((await bob.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: path })).error).toBeNull();
    expect((await bob.client.from('expenses').select('receipt_path').eq('id', expenseId).single()).data?.receipt_path).toBe(path);

    // Everyone in the group sees it; an outsider doesn't.
    expect(await canRead(alice, path)).toBe(true);
    expect(await canRead(cara, path)).toBe(true);
    expect(await canRead(outsider, path)).toBe(false);

    // On an expense Cara isn't in, she still sees the photo, and it's on her Receipts page with no
    // shares, but she can't read the expense itself or anyone's share of it.
    const otherPath = `${groupId}/${uuid()}.jpg`;
    await upload(bob, otherPath);
    const bobAndAlice = await addExpense(bob, [alice, bob]);
    await bob.client.rpc('set_expense_receipt', { p_expense_id: bobAndAlice, p_path: otherPath });
    expect(await canRead(alice, otherPath)).toBe(true);
    expect(await canRead(cara, otherPath)).toBe(true);
    expect(await canRead(outsider, otherPath)).toBe(false);
    const { data: list } = await cara.client.rpc('group_receipts', { p_group_id: groupId });
    const row = (list as { expense_id: string; amount_cents: number; payer_id: string }[]).find((r) => r.expense_id === bobAndAlice)!;
    expect(row).toMatchObject({ amount_cents: 3000, payer_id: bob.id });
    expect(Object.keys(row)).not.toContain('splits');
    expect((await cara.client.from('expenses').select('id').eq('id', bobAndAlice)).data).toEqual([]);
    expect((await cara.client.from('expense_splits').select('user_id').eq('expense_id', bobAndAlice)).data).toEqual([]);
    // Someone outside the group gets nothing from the list.
    expect((await outsider.client.rpc('group_receipts', { p_group_id: groupId })).data).toEqual([]);
  });

  it('shows a member only their own line of a split by item', async () => {
    const { data: id, error } = await bob.client.rpc('create_expense', {
      p_group_id: groupId,
      p_description: 'Cafe',
      p_amount_cents: 3000,
      p_payer_id: bob.id,
      p_split_method: 'items',
      p_splits: [
        { user_id: bob.id, amount_cents: 1500 },
        { user_id: cara.id, amount_cents: 1000 },
        { user_id: alice.id, amount_cents: 500 },
      ],
      p_items: [
        { name: 'Coffee', amount_cents: 2000, user_ids: [bob.id, cara.id], units: { [bob.id]: 1, [cara.id]: 3 } },
        { name: 'Cake', amount_cents: 1000, user_ids: [bob.id, alice.id] },
      ],
    });
    if (error) throw error;
    const items = async (who: typeof alice) =>
      (await who.client.from('expenses').select('visible_items').eq('id', id).single()).data?.visible_items as {
        name: string;
        user_ids: string[];
        others?: number;
        units?: Record<string, number>;
      }[];
    // The owner and whoever added it see everyone.
    expect((await items(alice)).map((i) => i.user_ids)).toEqual([[bob.id, cara.id], [bob.id, alice.id]]);
    expect((await items(bob))[0]!.units).toEqual({ [bob.id]: 1, [cara.id]: 3 });
    // Cara sees her coffee (3 of them, shared with 1 other) and that the cake wasn't hers.
    expect(await items(cara)).toEqual([
      { name: 'Coffee', amount_cents: 2000, user_ids: [cara.id], others: 1, units: { [cara.id]: 3 } },
      { name: 'Cake', amount_cents: 1000, user_ids: [], others: 2 },
    ]);
    // And only her own share.
    const shares = (await cara.client.from('expense_splits').select('user_id, amount_cents').eq('expense_id', id)).data;
    expect(shares).toEqual([{ user_id: cara.id, amount_cents: 1000 }]);
  });

  it('only attaches your own photo from the same group', async () => {
    const expenseId = await addExpense(bob);
    const alicesPhoto = `${groupId}/${uuid()}.jpg`;
    await upload(alice, alicesPhoto);
    expect((await bob.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: alicesPhoto })).error).not.toBeNull();

    const elsewhere = `${otherGroupId}/${uuid()}.jpg`;
    await upload(alice, elsewhere);
    const alicesExpense = await addExpense(alice);
    expect((await alice.client.rpc('set_expense_receipt', { p_expense_id: alicesExpense, p_path: elsewhere })).error?.message).toMatch(/different group/);

    // Cara can't touch an expense she can't see.
    const carasPhoto = `${groupId}/${uuid()}.jpg`;
    await upload(cara, carasPhoto);
    expect((await cara.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: carasPhoto })).error).not.toBeNull();
  });

  // The server deletes photos that aren't needed any more (the empty-receipt-trash function).
  const emptyTrash = async () => {
    const res = await fetch(`${URL}/functions/v1/empty-receipt-trash`, { method: 'POST', headers: { Authorization: `Bearer ${ANON}` } });
    expect(res.status).toBe(200);
  };

  it('deletes an expense for good, and the server deletes its photo', async () => {
    const path = `${groupId}/${uuid()}.jpg`;
    await upload(bob, path);
    const expenseId = await addExpense(bob);
    await bob.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: path });

    // Cara is in the split but can't delete it.
    expect((await cara.client.rpc('delete_expense', { p_expense_id: expenseId })).error).not.toBeNull();
    expect((await alice.client.rpc('delete_expense', { p_expense_id: expenseId })).error).toBeNull();
    // Gone for good: the owner can't see it (nor its splits or history) either.
    expect((await alice.client.from('expenses').select('id').eq('id', expenseId)).data).toEqual([]);
    expect((await alice.client.from('expense_splits').select('user_id').eq('expense_id', expenseId)).data).toEqual([]);
    expect((await alice.client.from('expense_revisions').select('id').eq('expense_id', expenseId)).data).toEqual([]);

    expect(await canRead(bob, path)).toBe(true); // until the server gets to it
    await emptyTrash();
    expect(await canRead(bob, path)).toBe(false);
  });

  it('lets an editor remove the photo from an expense and keep the expense', async () => {
    const path = `${groupId}/${uuid()}.jpg`;
    await upload(bob, path);
    const expenseId = await addExpense(bob);
    await bob.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: path });

    // Cara is in the split but can't edit: the photo stays.
    expect((await cara.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: null })).error).not.toBeNull();
    await emptyTrash();
    expect(await canRead(bob, path)).toBe(true);

    // The owner (an editor) removes it; the server deletes the file; the expense is still there.
    expect((await alice.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: null })).error).toBeNull();
    await emptyTrash();
    expect(await canRead(bob, path)).toBe(false);
    const { data: e } = await bob.client.from('expenses').select('receipt_path, deleted_at').eq('id', expenseId).single();
    expect(e).toEqual({ receipt_path: null, deleted_at: null });
  });

  it('deletes a photo replaced by another', async () => {
    const first = `${groupId}/${uuid()}.jpg`;
    const second = `${groupId}/${uuid()}.jpg`;
    await upload(bob, first);
    await upload(bob, second);
    const expenseId = await addExpense(bob);
    await bob.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: first });
    await bob.client.rpc('set_expense_receipt', { p_expense_id: expenseId, p_path: second });
    await emptyTrash();
    expect(await canRead(bob, first)).toBe(false);
    expect(await canRead(bob, second)).toBe(true);
  });

  it("keeps the queue away from the app", async () => {
    expect((await alice.client.from('receipt_trash').select('path')).error).not.toBeNull();
    expect((await alice.client.rpc('receipts_to_remove', { p_limit: 10 })).error).not.toBeNull();
    expect((await alice.client.rpc('receipts_removed', { p_paths: ['x'] })).error).not.toBeNull();
    expect((await alice.client.rpc('queue_orphan_receipts')).error).not.toBeNull();
  });

  it('lets you delete only your own photos', async () => {
    const path = `${groupId}/${uuid()}.jpg`;
    await upload(bob, path);
    await alice.client.storage.from('receipts').remove([path]);
    expect(await canRead(bob, path)).toBe(true);
    await bob.client.storage.from('receipts').remove([path]);
    expect(await canRead(bob, path)).toBe(false);
  });

  const consent = (who: typeof alice, accepted: boolean) =>
    who.client.from('profiles').update({ receipt_scan_consent: accepted, receipt_scan_consent_at: new Date().toISOString() }).eq('id', who.id);

  it('refuses to scan until you accept, and after you decline', async () => {
    expect((await bob.client.rpc('claim_receipt_scan')).error?.code).toBe('PT403');
    await consent(bob, false);
    expect((await bob.client.rpc('claim_receipt_scan')).error?.code).toBe('PT403');
    await consent(bob, true);
    expect((await bob.client.rpc('claim_receipt_scan')).error).toBeNull();
  });

  it('allows 20 scans a day per person', async () => {
    await Promise.all([consent(outsider, true), consent(cara, true)]);
    for (let i = 0; i < 20; i++) expect((await outsider.client.rpc('claim_receipt_scan')).error).toBeNull();
    const over = await outsider.client.rpc('claim_receipt_scan');
    expect(over.error?.code).toBe('PT429');
    // Someone else still has their own allowance.
    expect((await cara.client.rpc('claim_receipt_scan')).error).toBeNull();
  });
});
