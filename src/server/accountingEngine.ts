import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  accountingPeriods,
  accounts,
  journalEntries,
  journalLines,
} from '../db/schema.ts';
import { roundMoney, toNum } from './costing.ts';
import { generateDocNumber, getDefaultCompanyId } from './workflow.ts';

export interface JournalLineInput {
  accountId: number;
  costCenterId?: number | null;
  outletId?: number | null;
  description?: string | null;
  debit: number;
  credit: number;
}

export async function getAccountByMapping(mappingKey: string) {
  const [acc] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.mappingKey, mappingKey), eq(accounts.isActive, true)))
    .limit(1);
  return acc ?? null;
}

export async function getAccountByCode(code: string) {
  const [acc] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.code, code), eq(accounts.isActive, true)))
    .limit(1);
  return acc ?? null;
}

export async function getOpenPeriodForDate(entryDate: string) {
  const periodCode = entryDate.slice(0, 7); // YYYY-MM
  const [existing] = await db
    .select()
    .from(accountingPeriods)
    .where(eq(accountingPeriods.code, periodCode))
    .limit(1);

  if (existing) {
    if (existing.status === 'closed') {
      throw new Error(`Periode akuntansi ${periodCode} sudah ditutup. Tidak dapat memposting jurnal.`);
    }
    return existing;
  }

  // Auto-open period when missing for a valid YYYY-MM date
  const companyId = await getDefaultCompanyId();
  const [yStr, mStr] = periodCode.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) {
    throw new Error(`Format tanggal jurnal tidak valid: ${entryDate}`);
  }
  const lastDay = new Date(y, m, 0).getDate();
  const [created] = await db
    .insert(accountingPeriods)
    .values({
      companyId,
      code: periodCode,
      name: `Periode ${periodCode}`,
      startDate: `${periodCode}-01`,
      endDate: `${periodCode}-${String(lastDay).padStart(2, '0')}`,
      status: 'open',
    })
    .onConflictDoNothing()
    .returning();

  if (created) return created;
  const [refetched] = await db
    .select()
    .from(accountingPeriods)
    .where(eq(accountingPeriods.code, periodCode))
    .limit(1);
  if (!refetched) throw new Error(`Gagal membuka periode akuntansi ${periodCode}.`);
  if (refetched.status === 'closed') {
    throw new Error(`Periode akuntansi ${periodCode} sudah ditutup.`);
  }
  return refetched;
}

export async function postBalancedJournal(input: {
  entryDate: string;
  sourceModule: string;
  sourceRef?: string | null;
  idempotencyKey?: string | null;
  description: string;
  outletId?: number | null;
  lines: JournalLineInput[];
  createdBy: number;
  approvedBy?: number | null;
  status?: 'draft' | 'pending_approval' | 'posted';
}) {
  if (input.idempotencyKey) {
    const [dup] = await db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.idempotencyKey, input.idempotencyKey))
      .limit(1);
    if (dup) {
      return { journal: dup, duplicate: true };
    }
  }

  const cleanLines = input.lines
    .map((l) => ({
      accountId: Number(l.accountId),
      costCenterId: l.costCenterId ? Number(l.costCenterId) : null,
      outletId: l.outletId ? Number(l.outletId) : input.outletId ?? null,
      description: l.description ? String(l.description).trim() : null,
      debit: roundMoney(Math.max(0, toNum(l.debit))),
      credit: roundMoney(Math.max(0, toNum(l.credit))),
    }))
    .filter((l) => l.debit > 0 || l.credit > 0);

  if (cleanLines.length < 2) {
    throw new Error('Jurnal minimal memiliki 2 baris (debit dan kredit).');
  }

  for (const l of cleanLines) {
    if (l.debit > 0 && l.credit > 0) {
      throw new Error('Satu baris jurnal tidak boleh memiliki debit dan kredit sekaligus.');
    }
    if (!Number.isInteger(l.accountId) || l.accountId <= 0) {
      throw new Error('Akun (CoA) pada baris jurnal tidak valid.');
    }
  }

  const totalDebit = roundMoney(cleanLines.reduce((acc, l) => acc + l.debit, 0));
  const totalCredit = roundMoney(cleanLines.reduce((acc, l) => acc + l.credit, 0));
  if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) > 0.009) {
    throw new Error(
      `Jurnal tidak seimbang: Total Debit (${totalDebit.toFixed(2)}) ≠ Total Kredit (${totalCredit.toFixed(2)}).`
    );
  }

  const period = await getOpenPeriodForDate(input.entryDate);
  const companyId = await getDefaultCompanyId();
  const nextStatus = input.status ?? 'posted';

  const [journal] = await db
    .insert(journalEntries)
    .values({
      journalNumber: generateDocNumber('JRN'),
      companyId,
      periodId: period.id,
      outletId: input.outletId ?? null,
      entryDate: input.entryDate,
      sourceModule: input.sourceModule,
      sourceRef: input.sourceRef ?? null,
      idempotencyKey: input.idempotencyKey ?? null,
      description: input.description.trim(),
      totalDebit: totalDebit.toFixed(2),
      totalCredit: totalCredit.toFixed(2),
      status: nextStatus,
      createdBy: input.createdBy,
      approvedBy: nextStatus === 'posted' ? (input.approvedBy ?? input.createdBy) : null,
      postedAt: nextStatus === 'posted' ? new Date() : null,
    })
    .returning();

  await db.insert(journalLines).values(
    cleanLines.map((l) => ({
      journalId: journal.id,
      accountId: l.accountId,
      costCenterId: l.costCenterId,
      outletId: l.outletId,
      description: l.description,
      debit: l.debit.toFixed(2),
      credit: l.credit.toFixed(2),
    }))
  );

  return { journal, duplicate: false };
}

export async function reverseJournal(input: {
  journalId: number;
  entryDate: string;
  reason: string;
  userId: number;
}) {
  const [original] = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.id, input.journalId));
  if (!original) {
    throw new Error('Jurnal tidak ditemukan.');
  }
  if (original.status !== 'posted') {
    throw new Error('Hanya jurnal berstatus posted yang dapat dibalik (reversal).');
  }

  const lines = await db
    .select()
    .from(journalLines)
    .where(eq(journalLines.journalId, original.id));

  const reversedLines: JournalLineInput[] = lines.map((l) => ({
    accountId: l.accountId,
    costCenterId: l.costCenterId,
    outletId: l.outletId,
    description: `Reversal ${original.journalNumber}: ${l.description ?? ''}`.trim(),
    debit: toNum(l.credit),
    credit: toNum(l.debit),
  }));

  const { journal: reversalJournal } = await postBalancedJournal({
    entryDate: input.entryDate,
    sourceModule: 'reversal',
    sourceRef: original.journalNumber,
    idempotencyKey: `REV-${original.id}`,
    description: `Jurnal Balik ${original.journalNumber} — ${input.reason}`,
    outletId: original.outletId,
    lines: reversedLines,
    createdBy: input.userId,
    approvedBy: input.userId,
    status: 'posted',
  });

  await db
    .update(journalEntries)
    .set({ status: 'reversed' })
    .where(eq(journalEntries.id, original.id));

  await db
    .update(journalEntries)
    .set({ reversalOfId: original.id })
    .where(eq(journalEntries.id, reversalJournal.id));

  return reversalJournal;
}
