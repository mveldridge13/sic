import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { categoryById, categoryOf } from './categories';
import { formatPayId } from '@tally/shared';

import type { GroupSummary, TallyData } from './data';

/**
 * Group CSV export. Built only from what this phone already has, which RLS has filtered: owners
 * and co-owners get the whole group; members get the expenses they added or are in, the payments
 * they can see, and their own balances. So an export never shows more than the app does.
 */

const SPLIT_NAMES: Record<string, string> = {
  equal: 'Equally',
  exact: 'Amounts',
  percentage: 'Percent',
  shares: 'Shares',
  items: 'Items',
  adjustment: 'Adjustment',
};

/** One CSV cell. Text that a spreadsheet would read as a formula gets a leading apostrophe. */
function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  let s = value;
  // Plain numbers (like -30.00) stay numbers.
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const row = (cells: (string | number | null | undefined)[]) => cells.map(cell).join(',');

/** Minor units as a plain number with two decimals (no symbol, so spreadsheets can add them up). */
const amount = (minor: number) => (minor / 100).toFixed(2);

/** The day on this phone's calendar, as 2026-11-29. */
function day(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function groupCsv(data: TallyData, summary: GroupSummary, myId: string, now = new Date()): string {
  const { group, seesAll } = summary;
  const nameOf = (id: string) => (id === myId ? `${data.people[id]?.name ?? 'You'} (you)` : (data.people[id]?.name ?? 'Someone'));
  const cur = group.currency;

  // Not-yet-synced items the database turned down never happened, so they're left out.
  const expenses = data.expenses
    .filter((e) => e.groupId === group.id && e.sync !== 'failed')
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  const payments = [
    ...data.settlements.map((s) => ({ ...s, pending: false })),
    ...data.pendingPayments.map((s) => ({ ...s, pending: true })),
  ]
    .filter((s) => s.groupId === group.id && s.sync !== 'failed')
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));

  // One column per person who has a share: current members first, then people who've left.
  const inSplits = new Set(expenses.flatMap((e) => e.splits.map((s) => s.userId)));
  const columns = [...group.memberIds.filter((id) => inSplits.has(id)), ...[...inSplits].filter((id) => !group.memberIds.includes(id))];

  const lines: string[] = [
    row(['sic. export', group.name]),
    row(['Currency', cur]),
    row(['Exported', day(now.toISOString())]),
    row(['Shows', seesAll ? 'Everything in the group' : 'Only what you can see in the app: expenses you added or are in, and your balances']),
    '',
    row(['Expenses']),
    row([
      'Date',
      'Description',
      'Category',
      'Paid by',
      `Amount (${cur})`,
      'Paid in',
      'Amount paid',
      'Rate',
      'Split',
      ...columns.map((id) => `${nameOf(id)} share`),
    ]),
    ...expenses.map((e) => {
      const share = new Map(e.splits.map((s) => [s.userId, s.amount]));
      return row([
        day(e.occurredAt),
        e.description,
        categoryById(categoryOf(e)).name,
        nameOf(e.payerId),
        amount(e.amount),
        e.original?.currency ?? '',
        e.original ? amount(e.original.amount) : '',
        e.original ? e.original.rate : '',
        SPLIT_NAMES[e.method] ?? e.method,
        ...columns.map((id) => (share.has(id) ? amount(share.get(id)!) : '')),
      ]);
    }),
    '',
    row(['Payments']),
    row(['Date', 'From', 'To', `Amount (${cur})`, 'Status', 'Note']),
    ...payments.map((p) =>
      row([day(p.occurredAt), nameOf(p.fromUserId), nameOf(p.toUserId), amount(p.amount), p.pending ? 'Waiting to be confirmed' : 'Counted', p.note]),
    ),
    '',
    row(['Balances']),
  ];

  if (seesAll) {
    lines.push(row(['Person', `Balance (${cur})`, 'Meaning']));
    for (const [id, b] of summary.balances) {
      lines.push(row([nameOf(id), amount(b), b > 0 ? 'Gets back' : b < 0 ? 'Owes' : 'Square']));
    }
    if (summary.transfers.length > 0) {
      lines.push('', row(['To settle up']), row(['From', 'To', `Amount (${cur})`]));
      for (const t of summary.transfers) lines.push(row([nameOf(t.fromUserId), nameOf(t.toUserId), amount(t.amount)]));
    }
  } else {
    const b = summary.myBalance;
    lines.push(row(['Your balance', amount(b), b > 0 ? 'You get back' : b < 0 ? 'You owe' : 'Square']));
    const mine = summary.transfers.filter((t) => t.fromUserId === myId || t.toUserId === myId);
    if (mine.length > 0) {
      lines.push('', row(['To settle up']), row(['From', 'To', `Amount (${cur})`]));
      for (const t of mine) lines.push(row([nameOf(t.fromUserId), nameOf(t.toUserId), amount(t.amount)]));
    }
  }
  if (summary.totalSpent !== null) lines.push('', row(['Group total spent', amount(summary.totalSpent)]));

  // The byte-order mark makes Excel read names and emoji as UTF-8.
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export interface MyDataOptions {
  /** Groups to include, by id. */
  groupIds: string[];
  expenses: boolean;
  payments: boolean;
  balances: boolean;
  profile: boolean;
  /** Days on this phone's calendar (YYYY-MM-DD), inclusive; null for no limit. */
  from: string | null;
  to: string | null;
}

/**
 * Profile → Export your data: the chosen groups in one file, a Group column on every row, so it
 * sorts and filters in a spreadsheet. Built from the same RLS-filtered data as the app, so each
 * group shows only what you can see there. The date range covers expenses and payments; balances
 * are always as they stand today.
 */
export function myDataCsv(
  data: TallyData,
  summaries: GroupSummary[],
  myId: string,
  email: string | null,
  opts: MyDataOptions,
  now = new Date(),
): string {
  const nameOf = (id: string) => (id === myId ? `${data.people[id]?.name ?? 'You'} (you)` : (data.people[id]?.name ?? 'Someone'));
  const chosen = summaries.filter((s) => opts.groupIds.includes(s.group.id));
  const byId = new Map(chosen.map((s) => [s.group.id, s.group]));
  const inRange = (iso: string) => {
    const d = day(iso);
    return (!opts.from || d >= opts.from) && (!opts.to || d <= opts.to);
  };
  const period = opts.from || opts.to ? `${opts.from ?? 'the start'} to ${opts.to ?? 'today'}` : 'All dates';

  const lines: string[] = [
    row(['sic. export', 'Your data']),
    row(['Exported', day(now.toISOString())]),
    row(['Dates', period]),
    row(['Groups', chosen.map((s) => s.group.name).join('; ')]),
    row(['Shows', 'What you can see in the app: everything in groups you own or co-own; elsewhere, expenses you added or are in, and your balances']),
  ];

  if (opts.profile) {
    const payId = data.payIds[myId];
    lines.push(
      '',
      row(['Your details']),
      row(['Name', data.me?.name ?? '']),
      row(['Email', email ?? '']),
      row(['Default currency', data.me?.currency ?? '']),
      row(['Account created', data.me ? day(data.me.createdAt) : '']),
      row(['Receipt scanning', data.me?.receiptScanConsent ? 'On' : data.me?.receiptScanConsent === false ? 'Off' : 'Not set up']),
    );
    if (payId) lines.push(row(['PayID', formatPayId(payId.type, payId.value)]), row(['PayID account name', payId.accountName ?? '']));
  }

  if (opts.expenses) {
    const expenses = data.expenses
      .filter((e) => byId.has(e.groupId) && e.sync !== 'failed' && inRange(e.occurredAt))
      .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    lines.push(
      '',
      row(['Expenses']),
      row(['Group', 'Date', 'Description', 'Category', 'Paid by', 'Amount', 'Currency', 'Paid in', 'Amount paid', 'Rate', 'Split', 'Your share', 'Everyone’s shares']),
      ...expenses.map((e) => {
        const g = byId.get(e.groupId)!;
        const mine = e.splits.find((x) => x.userId === myId);
        return row([
          g.name,
          day(e.occurredAt),
          e.description,
          categoryById(categoryOf(e)).name,
          nameOf(e.payerId),
          amount(e.amount),
          g.currency,
          e.original?.currency ?? '',
          e.original ? amount(e.original.amount) : '',
          e.original ? e.original.rate : '',
          SPLIT_NAMES[e.method] ?? e.method,
          mine ? amount(mine.amount) : '',
          e.splits.map((x) => `${nameOf(x.userId)} ${amount(x.amount)}`).join('; '),
        ]);
      }),
    );
  }

  if (opts.payments) {
    const payments = [
      ...data.settlements.map((x) => ({ ...x, pending: false })),
      ...data.pendingPayments.map((x) => ({ ...x, pending: true })),
    ]
      .filter((x) => byId.has(x.groupId) && x.sync !== 'failed' && inRange(x.occurredAt))
      .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    lines.push(
      '',
      row(['Payments']),
      row(['Group', 'Date', 'From', 'To', 'Amount', 'Currency', 'Status', 'Note']),
      ...payments.map((x) => {
        const g = byId.get(x.groupId)!;
        return row([g.name, day(x.occurredAt), nameOf(x.fromUserId), nameOf(x.toUserId), amount(x.amount), g.currency, x.pending ? 'Waiting to be confirmed' : 'Counted', x.note]);
      }),
    );
  }

  if (opts.balances) {
    lines.push('', row(['Balances (as of today)']), row(['Group', 'Person', 'Balance', 'Currency', 'Meaning']));
    const meaning = (b: number) => (b > 0 ? 'Gets back' : b < 0 ? 'Owes' : 'Square');
    for (const sm of chosen) {
      if (sm.seesAll) {
        for (const [id, b] of sm.balances) lines.push(row([sm.group.name, nameOf(id), amount(b), sm.group.currency, meaning(b)]));
      } else {
        lines.push(row([sm.group.name, nameOf(myId), amount(sm.myBalance), sm.group.currency, meaning(sm.myBalance)]));
      }
    }
  }

  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

/** A file name like "sic-Bali-trip-2026-11-29.csv". */
export function csvFileName(groupName: string, now = new Date()): string {
  const safe = groupName.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'group';
  return `sic-${safe}-${day(now.toISOString())}.csv`;
}

/** Can this build save and share a file? Web always can; older phone builds don't have the modules. */
export function canExport(): boolean {
  if (Platform.OS === 'web') return true;
  return !!requireOptionalNativeModule('FileSystem') && !!requireOptionalNativeModule('ExpoSharing');
}

/** Web: download the file. Phone: write it to the cache and open the share sheet (Drive, email, Files…). */
export async function shareCsv(fileName: string, csv: string): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return;
  }
  // Loaded here, not at the top: older phone builds don't have these native modules.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Sharing = require('expo-sharing') as typeof import('expo-sharing');
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(csv);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: fileName });
}
