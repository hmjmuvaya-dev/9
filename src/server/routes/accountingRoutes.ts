import { Router } from 'express';
import { and, asc, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  accountCategories,
  accountingPeriods,
  accounts,
  apPayments,
  arInvoices,
  arReceipts,
  bankAccounts,
  bankTransactions,
  costCenters,
  expenseCategories,
  expenseTransactions,
  journalEntries,
  journalLines,
  orders,
  supplierInvoices,
  suppliers,
} from '../../db/schema.ts';
import { type AuthRequest, canAccessOutlet, requirePermission } from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import { roundMoney, toNum } from '../costing.ts';
import {
  createApprovalRequestForEntity,
  generateDocNumber,
  getDefaultCompanyId,
  getOutletNameMap,
  getUserNameMap,
  todayDateStr,
} from '../workflow.ts';
import {
  getAccountByMapping,
  postBalancedJournal,
  reverseJournal,
} from '../accountingEngine.ts';

const router = Router();

// ============================================================
// CHART OF ACCOUNTS, COST CENTERS & PERIODS
// ============================================================

router.get('/accounting/coa', requirePermission('accounting.view'), async (_req, res) => {
  try {
    const categories = await db
      .select()
      .from(accountCategories)
      .orderBy(asc(accountCategories.sortOrder));
    const accRows = await db.select().from(accounts).orderBy(asc(accounts.code));
    const ccRows = await db.select().from(costCenters).orderBy(asc(costCenters.code));
    const catMap = new Map(categories.map((c) => [c.id, c]));

    res.json({
      categories,
      accounts: accRows.map((a) => ({
        ...a,
        categoryCode: catMap.get(a.categoryId)?.code ?? '-',
        categoryName: catMap.get(a.categoryId)?.name ?? '-',
      })),
      costCenters: ccRows,
    });
  } catch (err) {
    console.error('GET /accounting/coa error:', err);
    res.status(500).json({ error: 'Gagal memuat Chart of Accounts.' });
  }
});

router.post('/accounting/accounts', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { code, name, categoryId, normalBalance, mappingKey } = req.body ?? {};
    if (!code || !name || !categoryId || !['debit', 'credit'].includes(normalBalance)) {
      res.status(400).json({ error: 'Kode, nama, kategori, dan saldo normal wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(accounts)
      .values({
        companyId,
        categoryId: Number(categoryId),
        code: String(code).trim().toUpperCase(),
        name: String(name).trim(),
        accountType: 'detail',
        normalBalance,
        mappingKey: mappingKey ? String(mappingKey).trim() : null,
        isSystem: false,
      })
      .returning();
    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'account.create',
      entity: 'accounts',
      entityId: created.id,
      newValue: created,
    });
    res.status(201).json({ account: created });
  } catch (err: any) {
    if (err?.code === '23505') {
      res.status(409).json({ error: 'Kode akun sudah digunakan.' });
      return;
    }
    console.error('POST /accounting/accounts error:', err);
    res.status(500).json({ error: 'Gagal menambahkan akun CoA.' });
  }
});

router.get('/accounting/periods', requirePermission('accounting.view'), async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(accountingPeriods)
      .orderBy(desc(accountingPeriods.code));
    const userMap = await getUserNameMap();
    res.json({
      periods: rows.map((p) => ({
        ...p,
        closedByName: p.closedBy ? (userMap.get(p.closedBy) ?? '-') : null,
      })),
    });
  } catch (err) {
    console.error('GET /accounting/periods error:', err);
    res.status(500).json({ error: 'Gagal memuat periode akuntansi.' });
  }
});

router.post('/accounting/periods', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  try {
    const { code, name } = req.body ?? {};
    const periodCode = String(code ?? '').trim();
    if (!/^\d{4}-\d{2}$/.test(periodCode)) {
      res.status(400).json({ error: 'Format kode periode harus YYYY-MM.' });
      return;
    }
    const [yStr, mStr] = periodCode.split('-');
    const lastDay = new Date(Number(yStr), Number(mStr), 0).getDate();
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(accountingPeriods)
      .values({
        companyId,
        code: periodCode,
        name: name ? String(name).trim() : `Periode ${periodCode}`,
        startDate: `${periodCode}-01`,
        endDate: `${periodCode}-${String(lastDay).padStart(2, '0')}`,
        status: 'open',
      })
      .returning();
    res.status(201).json({ period: created });
  } catch (err: any) {
    if (err?.code === '23505') {
      res.status(409).json({ error: 'Periode sudah ada.' });
      return;
    }
    console.error('POST /accounting/periods error:', err);
    res.status(500).json({ error: 'Gagal membuat periode akuntansi.' });
  }
});

router.post('/accounting/periods/:id/status', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { status, reason } = req.body ?? {};
    if (!['open', 'closed'].includes(status)) {
      res.status(400).json({ error: 'Status periode harus open atau closed.' });
      return;
    }
    const [existing] = await db.select().from(accountingPeriods).where(eq(accountingPeriods.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Periode tidak ditemukan.' });
      return;
    }
    if (status === 'open' && user.roleCode !== 'owner' && user.roleCode !== 'super_admin' && user.roleCode !== 'director') {
      res.status(403).json({ error: 'Hanya Owner/Director yang dapat membuka kembali periode yang sudah ditutup.' });
      return;
    }
    const [updated] = await db
      .update(accountingPeriods)
      .set({
        status,
        closedBy: status === 'closed' ? user.id : null,
        closedAt: status === 'closed' ? new Date() : null,
        reopenedReason: status === 'open' ? (reason ? String(reason).trim() : 'Dibuka ulang oleh manajemen') : null,
      })
      .where(eq(accountingPeriods.id, id))
      .returning();
    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: `period.${status}`,
      entity: 'accounting_periods',
      entityId: id,
      newValue: { code: updated.code, status },
      reason: reason ?? null,
    });
    res.json({ period: updated });
  } catch (err) {
    console.error('POST /accounting/periods/:id/status error:', err);
    res.status(500).json({ error: 'Gagal memperbarui status periode.' });
  }
});

// ============================================================
// GENERAL LEDGER & JOURNAL ENTRIES
// ============================================================

router.get('/accounting/journals', requirePermission('accounting.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const entries = await db
      .select()
      .from(journalEntries)
      .orderBy(desc(journalEntries.entryDate), desc(journalEntries.id))
      .limit(150);
    const visible = entries.filter((e) => !e.outletId || canAccessOutlet(user, e.outletId) || user.allOutlets);
    const ids = visible.map((e) => e.id);
    const lines = ids.length
      ? await db.select().from(journalLines).where(inArray(journalLines.journalId, ids))
      : [];
    const accRows = await db.select().from(accounts);
    const accMap = new Map(accRows.map((a) => [a.id, a]));
    const outletMap = await getOutletNameMap();
    const userMap = await getUserNameMap();

    res.json({
      journals: visible.map((e) => ({
        ...e,
        outletName: e.outletId ? (outletMap.get(e.outletId) ?? '-') : 'Konsolidasi',
        createdByName: userMap.get(e.createdBy) ?? '-',
        lines: lines
          .filter((l) => l.journalId === e.id)
          .map((l) => ({
            ...l,
            accountCode: accMap.get(l.accountId)?.code ?? '-',
            accountName: accMap.get(l.accountId)?.name ?? '-',
          })),
      })),
    });
  } catch (err) {
    console.error('GET /accounting/journals error:', err);
    res.status(500).json({ error: 'Gagal memuat jurnal umum.' });
  }
});

router.post('/accounting/journals', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { entryDate, description, outletId, lines, submitForApproval } = req.body ?? {};
    if (!entryDate || !description || !Array.isArray(lines)) {
      res.status(400).json({ error: 'Tanggal, deskripsi, dan baris jurnal wajib diisi.' });
      return;
    }
    const targetOutletId = outletId ? Number(outletId) : null;
    if (targetOutletId && !canAccessOutlet(user, targetOutletId)) {
      res.status(403).json({ error: 'Outlet di luar akses Anda.' });
      return;
    }

    const canDirectPost = user.permissions.has('accounting.post') && !submitForApproval;
    const { journal } = await postBalancedJournal({
      entryDate: String(entryDate),
      sourceModule: 'manual',
      description: String(description),
      outletId: targetOutletId,
      lines,
      createdBy: user.id,
      approvedBy: canDirectPost ? user.id : null,
      status: submitForApproval ? 'pending_approval' : canDirectPost ? 'posted' : 'draft',
    });

    if (submitForApproval) {
      await createApprovalRequestForEntity({
        transactionType: 'journal_entry',
        entityId: journal.id,
        refNumber: journal.journalNumber,
        title: `Jurnal Manual: ${journal.description}`,
        amount: toNum(journal.totalDebit),
        outletId: targetOutletId,
        requestedBy: user.id,
        fallbackRoleCode: 'finance_manager',
      });
    }

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: targetOutletId,
      action: 'journal.create',
      entity: 'journal_entries',
      entityId: journal.id,
      newValue: { journalNumber: journal.journalNumber, totalDebit: journal.totalDebit, status: journal.status },
    });

    res.status(201).json({ journal });
  } catch (err: any) {
    console.error('POST /accounting/journals error:', err);
    res.status(400).json({ error: err?.message || 'Gagal menyimpan jurnal.' });
  }
});

router.post('/accounting/journals/:id/post', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const [existing] = await db.select().from(journalEntries).where(eq(journalEntries.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Jurnal tidak ditemukan.' });
      return;
    }
    if (existing.status === 'posted' || existing.status === 'reversed') {
      res.status(400).json({ error: 'Jurnal sudah diposting atau dibalik.' });
      return;
    }
    const [period] = await db.select().from(accountingPeriods).where(eq(accountingPeriods.id, existing.periodId));
    if (period?.status === 'closed') {
      res.status(400).json({ error: `Periode ${period.code} sudah ditutup.` });
      return;
    }
    const [updated] = await db
      .update(journalEntries)
      .set({ status: 'posted', approvedBy: user.id, postedAt: new Date() })
      .where(eq(journalEntries.id, id))
      .returning();
    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'journal.post',
      entity: 'journal_entries',
      entityId: id,
      newValue: { status: 'posted' },
    });
    res.json({ journal: updated });
  } catch (err) {
    console.error('POST /accounting/journals/:id/post error:', err);
    res.status(500).json({ error: 'Gagal memposting jurnal.' });
  }
});

router.post('/accounting/journals/:id/reverse', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { reason, entryDate } = req.body ?? {};
    const reversal = await reverseJournal({
      journalId: id,
      entryDate: entryDate ? String(entryDate) : todayDateStr(),
      reason: reason ? String(reason).trim() : 'Koreksi / Pembatalan Jurnal',
      userId: user.id,
    });
    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'journal.reverse',
      entity: 'journal_entries',
      entityId: id,
      newValue: { reversalNumber: reversal.journalNumber },
      reason: reason ?? null,
    });
    res.json({ reversal });
  } catch (err: any) {
    console.error('POST /accounting/journals/:id/reverse error:', err);
    res.status(400).json({ error: err?.message || 'Gagal membalik jurnal.' });
  }
});

// Sync POS daily sales into GL journals idempotently
router.post('/accounting/journals/sync-pos', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { startDate, endDate } = req.body ?? {};
    const start = startDate ? String(startDate) : todayDateStr().slice(0, 7) + '-01';
    const end = endDate ? String(endDate) : todayDateStr();

    const paidOrders = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.orderStatus, 'paid'),
          gte(orders.businessDate, start),
          lte(orders.businessDate, end)
        )
      );

    if (paidOrders.length === 0) {
      res.json({ synced: 0, skipped: 0, message: 'Tidak ada order paid pada rentang tanggal ini.' });
      return;
    }

    const [cashAcc, revAcc, taxAcc, cogsAcc, invAcc, discAcc] = await Promise.all([
      getAccountByMapping('pos_cash'),
      getAccountByMapping('sales_revenue'),
      getAccountByMapping('sales_tax'),
      getAccountByMapping('cogs'),
      getAccountByMapping('inventory'),
      getAccountByMapping('sales_discount'),
    ]);

    if (!cashAcc || !revAcc || !taxAcc) {
      res.status(400).json({ error: 'Mapping CoA pos_cash / sales_revenue / sales_tax belum lengkap.' });
      return;
    }

    // Group by outletId + businessDate for clean daily summary journals
    const groups = new Map<string, typeof paidOrders>();
    for (const o of paidOrders) {
      const k = `${o.outletId}|${o.businessDate}`;
      const arr = groups.get(k) ?? [];
      arr.push(o);
      groups.set(k, arr);
    }

    let synced = 0;
    let skipped = 0;
    for (const [key, groupOrders] of groups.entries()) {
      const [outletStr, bizDate] = key.split('|');
      const outletId = Number(outletStr);
      const grossSales = roundMoney(groupOrders.reduce((s, o) => s + toNum(o.subtotal), 0));
      const discount = roundMoney(groupOrders.reduce((s, o) => s + toNum(o.discountAmount), 0));
      const tax = roundMoney(groupOrders.reduce((s, o) => s + toNum(o.taxAmount), 0));
      const grandTotal = roundMoney(groupOrders.reduce((s, o) => s + toNum(o.grandTotal), 0));
      const cogsTotal = roundMoney(groupOrders.reduce((s, o) => s + toNum(o.totalRecipeCost), 0));

      const lines = [
        { accountId: cashAcc.id, outletId, description: `Penerimaan POS ${bizDate}`, debit: grandTotal, credit: 0 },
      ];
      if (discount > 0 && discAcc) {
        lines.push({ accountId: discAcc.id, outletId, description: `Diskon Penjualan ${bizDate}`, debit: discount, credit: 0 });
      }
      const salesCredit = discount > 0 && discAcc ? grossSales : roundMoney(grandTotal - tax);
      lines.push({ accountId: revAcc.id, outletId, description: `Penjualan POS ${bizDate} (${groupOrders.length} trx)`, debit: 0, credit: salesCredit });
      if (tax > 0) {
        lines.push({ accountId: taxAcc.id, outletId, description: `Pajak Penjualan ${bizDate}`, debit: 0, credit: tax });
      }
      if (cogsTotal > 0 && cogsAcc && invAcc) {
        lines.push({ accountId: cogsAcc.id, outletId, description: `HPP Bahan Baku ${bizDate}`, debit: cogsTotal, credit: 0 });
        lines.push({ accountId: invAcc.id, outletId, description: `Pemakaian Persediaan ${bizDate}`, debit: 0, credit: cogsTotal });
      }

      const result = await postBalancedJournal({
        entryDate: bizDate,
        sourceModule: 'pos',
        sourceRef: `POS-${outletId}-${bizDate}`,
        idempotencyKey: `POS-SUM-${outletId}-${bizDate}`,
        description: `Ringkasan Penjualan POS ${bizDate} (${groupOrders.length} transaksi)`,
        outletId,
        lines,
        createdBy: user.id,
        approvedBy: user.id,
        status: 'posted',
      });
      if (result.duplicate) skipped++;
      else synced++;
    }

    res.json({ synced, skipped, message: `Sinkronisasi selesai: ${synced} jurnal baru, ${skipped} sudah ada.` });
  } catch (err: any) {
    console.error('POST /accounting/journals/sync-pos error:', err);
    res.status(400).json({ error: err?.message || 'Gagal sinkronisasi jurnal POS.' });
  }
});

// ============================================================
// BANK, CASH, AP PAYMENTS, AR INVOICES & EXPENSES
// ============================================================

router.get('/accounting/treasury', requirePermission('accounting.view'), async (_req, res) => {
  try {
    const [banks, bankTxs, apRows, supInvs, supRows, arRows, arRecRows, expCats, expRows] =
      await Promise.all([
        db.select().from(bankAccounts).orderBy(asc(bankAccounts.code)),
        db.select().from(bankTransactions).orderBy(desc(bankTransactions.txDate), desc(bankTransactions.id)).limit(100),
        db.select().from(apPayments).orderBy(desc(apPayments.paymentDate), desc(apPayments.id)).limit(100),
        db.select().from(supplierInvoices).orderBy(desc(supplierInvoices.createdAt)).limit(100),
        db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers),
        db.select().from(arInvoices).orderBy(desc(arInvoices.createdAt)).limit(100),
        db.select().from(arReceipts).orderBy(desc(arReceipts.createdAt)).limit(100),
        db.select().from(expenseCategories).orderBy(asc(expenseCategories.code)),
        db.select().from(expenseTransactions).orderBy(desc(expenseTransactions.createdAt)).limit(100),
      ]);

    const bankMap = new Map(banks.map((b) => [b.id, b.name]));
    const supMap = new Map(supRows.map((s) => [s.id, s.name]));
    const catMap = new Map(expCats.map((c) => [c.id, c.name]));
    const outletMap = await getOutletNameMap();

    // Compute paid amounts per supplier invoice
    const paidByInv = new Map<number, number>();
    for (const p of apRows) {
      paidByInv.set(p.supplierInvoiceId, roundMoney((paidByInv.get(p.supplierInvoiceId) ?? 0) + toNum(p.amount)));
    }

    res.json({
      bankAccounts: banks,
      bankTransactions: bankTxs.map((t) => ({
        ...t,
        bankName: bankMap.get(t.bankAccountId) ?? '-',
      })),
      supplierInvoices: supInvs.map((inv) => {
        const paid = paidByInv.get(inv.id) ?? 0;
        const outstanding = roundMoney(Math.max(0, toNum(inv.invoicedAmount) - paid));
        return {
          ...inv,
          supplierName: supMap.get(inv.supplierId) ?? '-',
          paidAmount: paid,
          outstandingAmount: outstanding,
        };
      }),
      apPayments: apRows.map((p) => ({
        ...p,
        supplierName: supMap.get(p.supplierId) ?? '-',
        bankName: bankMap.get(p.bankAccountId) ?? '-',
      })),
      arInvoices: arRows.map((a) => ({
        ...a,
        outletName: outletMap.get(a.outletId) ?? '-',
        outstandingAmount: roundMoney(Math.max(0, toNum(a.amount) - toNum(a.paidAmount))),
      })),
      arReceipts: arRecRows.map((r) => ({
        ...r,
        bankName: bankMap.get(r.bankAccountId) ?? '-',
      })),
      expenseCategories: expCats,
      expenses: expRows.map((e) => ({
        ...e,
        outletName: outletMap.get(e.outletId) ?? '-',
        categoryName: catMap.get(e.categoryId) ?? '-',
        bankName: e.bankAccountId ? (bankMap.get(e.bankAccountId) ?? '-') : '-',
      })),
    });
  } catch (err) {
    console.error('GET /accounting/treasury error:', err);
    res.status(500).json({ error: 'Gagal memuat data kas, bank, AP/AR, dan biaya.' });
  }
});

router.post('/accounting/bank-transactions', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { bankAccountId, txDate, type, amount, description, outletId } = req.body ?? {};
    const amt = roundMoney(toNum(amount));
    if (!bankAccountId || !['in', 'out'].includes(type) || amt <= 0 || !description) {
      res.status(400).json({ error: 'Data mutasi kas/bank tidak valid.' });
      return;
    }
    const [bank] = await db.select().from(bankAccounts).where(eq(bankAccounts.id, Number(bankAccountId)));
    if (!bank) {
      res.status(404).json({ error: 'Rekening kas/bank tidak ditemukan.' });
      return;
    }
    const [tx] = await db
      .insert(bankTransactions)
      .values({
        bankAccountId: bank.id,
        outletId: outletId ? Number(outletId) : bank.outletId,
        txDate: txDate ? String(txDate) : todayDateStr(),
        type,
        amount: amt.toFixed(2),
        refType: 'manual',
        description: String(description).trim(),
        recordedBy: user.id,
      })
      .returning();

    const nextBal = roundMoney(toNum(bank.currentBalance) + (type === 'in' ? amt : -amt));
    await db.update(bankAccounts).set({ currentBalance: nextBal.toFixed(2) }).where(eq(bankAccounts.id, bank.id));
    res.status(201).json({ transaction: tx, currentBalance: nextBal });
  } catch (err) {
    console.error('POST /accounting/bank-transactions error:', err);
    res.status(500).json({ error: 'Gagal mencatat mutasi kas/bank.' });
  }
});

router.post('/accounting/bank-transactions/:id/reconcile', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const [updated] = await db
      .update(bankTransactions)
      .set({ isReconciled: true, reconciledAt: new Date() })
      .where(eq(bankTransactions.id, id))
      .returning();
    res.json({ transaction: updated });
  } catch (err) {
    console.error('POST /accounting/bank-transactions/:id/reconcile error:', err);
    res.status(500).json({ error: 'Gagal merekonsiliasi transaksi bank.' });
  }
});

router.post('/accounting/ap-payments', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { supplierInvoiceId, bankAccountId, paymentDate, amount, referenceNo, notes } = req.body ?? {};
    const amt = roundMoney(toNum(amount));
    if (!supplierInvoiceId || !bankAccountId || amt <= 0) {
      res.status(400).json({ error: 'Invoice supplier, rekening bank, dan nominal wajib diisi.' });
      return;
    }
    const [inv] = await db.select().from(supplierInvoices).where(eq(supplierInvoices.id, Number(supplierInvoiceId)));
    const [bank] = await db.select().from(bankAccounts).where(eq(bankAccounts.id, Number(bankAccountId)));
    if (!inv || !bank) {
      res.status(404).json({ error: 'Invoice supplier atau rekening tidak ditemukan.' });
      return;
    }
    const apAcc = await getAccountByMapping('ap');
    const payAccId = bank.accountId ?? (await getAccountByMapping('pos_noncash'))?.id;
    const pDate = paymentDate ? String(paymentDate) : todayDateStr();
    const payNum = generateDocNumber('AP');

    let journalId: number | null = null;
    if (apAcc && payAccId) {
      const { journal } = await postBalancedJournal({
        entryDate: pDate,
        sourceModule: 'ap',
        sourceRef: payNum,
        description: `Pembayaran Hutang Invoice ${inv.invoiceNumber}`,
        lines: [
          { accountId: apAcc.id, description: `Pelunasan AP ${inv.invoiceNumber}`, debit: amt, credit: 0 },
          { accountId: payAccId, description: `Keluar dari ${bank.name}`, debit: 0, credit: amt },
        ],
        createdBy: user.id,
        approvedBy: user.id,
        status: 'posted',
      });
      journalId = journal.id;
    }

    const [created] = await db
      .insert(apPayments)
      .values({
        paymentNumber: payNum,
        supplierInvoiceId: inv.id,
        supplierId: inv.supplierId,
        bankAccountId: bank.id,
        paymentDate: pDate,
        amount: amt.toFixed(2),
        referenceNo: referenceNo ? String(referenceNo).trim() : null,
        notes: notes ? String(notes).trim() : null,
        journalId,
        paidBy: user.id,
      })
      .returning();

    await db.insert(bankTransactions).values({
      bankAccountId: bank.id,
      txDate: pDate,
      type: 'out',
      amount: amt.toFixed(2),
      refType: 'ap_payment',
      refId: payNum,
      description: `Bayar AP ${inv.invoiceNumber}`,
      recordedBy: user.id,
    });
    await db
      .update(bankAccounts)
      .set({ currentBalance: roundMoney(toNum(bank.currentBalance) - amt).toFixed(2) })
      .where(eq(bankAccounts.id, bank.id));

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'ap_payment.create',
      entity: 'ap_payments',
      entityId: created.id,
      newValue: { payNum, amount: amt, invoiceNumber: inv.invoiceNumber },
    });

    res.status(201).json({ payment: created });
  } catch (err: any) {
    console.error('POST /accounting/ap-payments error:', err);
    res.status(400).json({ error: err?.message || 'Gagal mencatat pembayaran AP.' });
  }
});

router.post('/accounting/ar-invoices', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { outletId, customerName, invoiceDate, dueDate, amount, description } = req.body ?? {};
    const amt = roundMoney(toNum(amount));
    const targetOutletId = Number(outletId);
    if (!targetOutletId || !customerName || amt <= 0 || !description) {
      res.status(400).json({ error: 'Outlet, nama pelanggan, nominal, dan deskripsi wajib diisi.' });
      return;
    }
    const invNum = generateDocNumber('AR');
    const iDate = invoiceDate ? String(invoiceDate) : todayDateStr();
    const dDate = dueDate ? String(dueDate) : todayDateStr();
    const arAcc = await getAccountByMapping('ar');
    const revAcc = await getAccountByMapping('sales_revenue');
    let journalId: number | null = null;
    if (arAcc && revAcc) {
      const { journal } = await postBalancedJournal({
        entryDate: iDate,
        sourceModule: 'ar',
        sourceRef: invNum,
        description: `Tagihan Piutang ${invNum} — ${customerName}`,
        outletId: targetOutletId,
        lines: [
          { accountId: arAcc.id, outletId: targetOutletId, description: `Piutang ${customerName}`, debit: amt, credit: 0 },
          { accountId: revAcc.id, outletId: targetOutletId, description: String(description), debit: 0, credit: amt },
        ],
        createdBy: user.id,
        approvedBy: user.id,
        status: 'posted',
      });
      journalId = journal.id;
    }
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(arInvoices)
      .values({
        invoiceNumber: invNum,
        companyId,
        outletId: targetOutletId,
        customerName: String(customerName).trim(),
        invoiceDate: iDate,
        dueDate: dDate,
        amount: amt.toFixed(2),
        paidAmount: '0.00',
        status: 'open',
        description: String(description).trim(),
        journalId,
        createdBy: user.id,
      })
      .returning();
    res.status(201).json({ invoice: created });
  } catch (err: any) {
    console.error('POST /accounting/ar-invoices error:', err);
    res.status(400).json({ error: err?.message || 'Gagal membuat invoice AR.' });
  }
});

router.post('/accounting/ar-receipts', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { arInvoiceId, bankAccountId, receiptDate, amount, referenceNo } = req.body ?? {};
    const amt = roundMoney(toNum(amount));
    if (!arInvoiceId || !bankAccountId || amt <= 0) {
      res.status(400).json({ error: 'Invoice AR, rekening, dan nominal wajib diisi.' });
      return;
    }
    const [inv] = await db.select().from(arInvoices).where(eq(arInvoices.id, Number(arInvoiceId)));
    const [bank] = await db.select().from(bankAccounts).where(eq(bankAccounts.id, Number(bankAccountId)));
    if (!inv || !bank) {
      res.status(404).json({ error: 'Invoice AR atau rekening tidak ditemukan.' });
      return;
    }
    const recNum = generateDocNumber('RCV');
    const rDate = receiptDate ? String(receiptDate) : todayDateStr();
    const arAcc = await getAccountByMapping('ar');
    const bankAccId = bank.accountId ?? (await getAccountByMapping('pos_noncash'))?.id;
    let journalId: number | null = null;
    if (arAcc && bankAccId) {
      const { journal } = await postBalancedJournal({
        entryDate: rDate,
        sourceModule: 'ar',
        sourceRef: recNum,
        description: `Penerimaan Piutang ${inv.invoiceNumber}`,
        outletId: inv.outletId,
        lines: [
          { accountId: bankAccId, outletId: inv.outletId, description: `Masuk ke ${bank.name}`, debit: amt, credit: 0 },
          { accountId: arAcc.id, outletId: inv.outletId, description: `Pelunasan AR ${inv.invoiceNumber}`, debit: 0, credit: amt },
        ],
        createdBy: user.id,
        approvedBy: user.id,
        status: 'posted',
      });
      journalId = journal.id;
    }
    const [created] = await db
      .insert(arReceipts)
      .values({
        receiptNumber: recNum,
        arInvoiceId: inv.id,
        bankAccountId: bank.id,
        receiptDate: rDate,
        amount: amt.toFixed(2),
        referenceNo: referenceNo ? String(referenceNo).trim() : null,
        journalId,
        recordedBy: user.id,
      })
      .returning();
    const newPaid = roundMoney(toNum(inv.paidAmount) + amt);
    const nextStatus = newPaid >= toNum(inv.amount) ? 'paid' : 'partial';
    await db
      .update(arInvoices)
      .set({ paidAmount: newPaid.toFixed(2), status: nextStatus })
      .where(eq(arInvoices.id, inv.id));
    await db.insert(bankTransactions).values({
      bankAccountId: bank.id,
      outletId: inv.outletId,
      txDate: rDate,
      type: 'in',
      amount: amt.toFixed(2),
      refType: 'ar_receipt',
      refId: recNum,
      description: `Terima AR ${inv.invoiceNumber}`,
      recordedBy: user.id,
    });
    await db
      .update(bankAccounts)
      .set({ currentBalance: roundMoney(toNum(bank.currentBalance) + amt).toFixed(2) })
      .where(eq(bankAccounts.id, bank.id));
    res.status(201).json({ receipt: created });
  } catch (err: any) {
    console.error('POST /accounting/ar-receipts error:', err);
    res.status(400).json({ error: err?.message || 'Gagal mencatat penerimaan AR.' });
  }
});

router.post('/accounting/expenses', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { outletId, categoryId, bankAccountId, expenseDate, amount, description } = req.body ?? {};
    const amt = roundMoney(toNum(amount));
    const targetOutletId = Number(outletId);
    if (!targetOutletId || !categoryId || amt <= 0 || !description) {
      res.status(400).json({ error: 'Outlet, kategori biaya, nominal, dan deskripsi wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const expNum = generateDocNumber('EXP');
    const [created] = await db
      .insert(expenseTransactions)
      .values({
        expenseNumber: expNum,
        companyId,
        outletId: targetOutletId,
        categoryId: Number(categoryId),
        bankAccountId: bankAccountId ? Number(bankAccountId) : null,
        expenseDate: expenseDate ? String(expenseDate) : todayDateStr(),
        amount: amt.toFixed(2),
        description: String(description).trim(),
        status: 'pending_approval',
        requestedBy: user.id,
      })
      .returning();

    await createApprovalRequestForEntity({
      transactionType: 'expense',
      entityId: created.id,
      refNumber: expNum,
      title: `Biaya Operasional: ${created.description}`,
      amount: amt,
      outletId: targetOutletId,
      requestedBy: user.id,
      fallbackRoleCode: 'finance_manager',
    });

    res.status(201).json({ expense: created });
  } catch (err) {
    console.error('POST /accounting/expenses error:', err);
    res.status(500).json({ error: 'Gagal mengajukan biaya operasional.' });
  }
});

router.post('/accounting/expenses/:id/pay', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { bankAccountId } = req.body ?? {};
    const [exp] = await db.select().from(expenseTransactions).where(eq(expenseTransactions.id, id));
    if (!exp) {
      res.status(404).json({ error: 'Transaksi biaya tidak ditemukan.' });
      return;
    }
    if (exp.status !== 'approved') {
      res.status(400).json({ error: 'Biaya harus disetujui (approved) terlebih dahulu sebelum dibayar & diposting.' });
      return;
    }
    const bankId = Number(bankAccountId || exp.bankAccountId);
    const [bank] = await db.select().from(bankAccounts).where(eq(bankAccounts.id, bankId));
    if (!bank) {
      res.status(404).json({ error: 'Rekening sumber pembayaran tidak ditemukan.' });
      return;
    }
    const [cat] = await db.select().from(expenseCategories).where(eq(expenseCategories.id, exp.categoryId));
    const opexAccId = cat?.accountId ?? (await getAccountByMapping('opex_default'))?.id;
    const payAccId = bank.accountId ?? (await getAccountByMapping('pos_cash'))?.id;
    const amt = toNum(exp.amount);

    let journalId: number | null = null;
    if (opexAccId && payAccId) {
      const { journal } = await postBalancedJournal({
        entryDate: exp.expenseDate,
        sourceModule: 'expense',
        sourceRef: exp.expenseNumber,
        idempotencyKey: `EXP-${exp.id}`,
        description: `Beban ${cat?.name ?? ''}: ${exp.description}`,
        outletId: exp.outletId,
        lines: [
          { accountId: opexAccId, outletId: exp.outletId, description: exp.description, debit: amt, credit: 0 },
          { accountId: payAccId, outletId: exp.outletId, description: `Keluar dari ${bank.name}`, debit: 0, credit: amt },
        ],
        createdBy: user.id,
        approvedBy: user.id,
        status: 'posted',
      });
      journalId = journal.id;
    }

    const [updated] = await db
      .update(expenseTransactions)
      .set({ status: 'paid', bankAccountId: bank.id, journalId })
      .where(eq(expenseTransactions.id, id))
      .returning();

    await db.insert(bankTransactions).values({
      bankAccountId: bank.id,
      outletId: exp.outletId,
      txDate: exp.expenseDate,
      type: 'out',
      amount: amt.toFixed(2),
      refType: 'expense',
      refId: exp.expenseNumber,
      description: exp.description,
      recordedBy: user.id,
    });
    await db
      .update(bankAccounts)
      .set({ currentBalance: roundMoney(toNum(bank.currentBalance) - amt).toFixed(2) })
      .where(eq(bankAccounts.id, bank.id));

    res.json({ expense: updated });
  } catch (err: any) {
    console.error('POST /accounting/expenses/:id/pay error:', err);
    res.status(400).json({ error: err?.message || 'Gagal membayar biaya.' });
  }
});

// ============================================================
// FINANCIAL REPORTS: TRIAL BALANCE, P&L, BALANCE SHEET, CASH FLOW
// ============================================================

router.get('/accounting/reports', requirePermission('accounting.view'), async (req: AuthRequest, res) => {
  try {
    const startDate = req.query.startDate ? String(req.query.startDate) : `${todayDateStr().slice(0, 7)}-01`;
    const endDate = req.query.endDate ? String(req.query.endDate) : todayDateStr();
    const outletId = req.query.outletId ? Number(req.query.outletId) : null;

    const [categories, accRows, postedJournals] = await Promise.all([
      db.select().from(accountCategories).orderBy(asc(accountCategories.sortOrder)),
      db.select().from(accounts).orderBy(asc(accounts.code)),
      db
        .select()
        .from(journalEntries)
        .where(
          and(
            eq(journalEntries.status, 'posted'),
            gte(journalEntries.entryDate, startDate),
            lte(journalEntries.entryDate, endDate)
          )
        ),
    ]);

    const journalIds = postedJournals
      .filter((j) => !outletId || j.outletId === outletId)
      .map((j) => j.id);

    const lines = journalIds.length
      ? await db.select().from(journalLines).where(inArray(journalLines.journalId, journalIds))
      : [];

    const filteredLines = outletId ? lines.filter((l) => !l.outletId || l.outletId === outletId) : lines;

    const catMap = new Map(categories.map((c) => [c.id, c]));
    const sumByAcc = new Map<number, { debit: number; credit: number }>();
    for (const l of filteredLines) {
      const prev = sumByAcc.get(l.accountId) ?? { debit: 0, credit: 0 };
      prev.debit = roundMoney(prev.debit + toNum(l.debit));
      prev.credit = roundMoney(prev.credit + toNum(l.credit));
      sumByAcc.set(l.accountId, prev);
    }

    const trialBalance = accRows.map((a) => {
      const s = sumByAcc.get(a.id) ?? { debit: 0, credit: 0 };
      const net =
        a.normalBalance === 'debit'
          ? roundMoney(s.debit - s.credit)
          : roundMoney(s.credit - s.debit);
      return {
        accountId: a.id,
        code: a.code,
        name: a.name,
        categoryCode: catMap.get(a.categoryId)?.code ?? '-',
        normalBalance: a.normalBalance,
        debit: s.debit,
        credit: s.credit,
        endingBalance: net,
      };
    });

    const sumCat = (code: string) =>
      roundMoney(
        trialBalance
          .filter((t) => t.categoryCode === code)
          .reduce((acc, t) => acc + t.endingBalance, 0)
      );

    // Contra-revenue accounts (debit normal inside REVENUE) reduce revenue
    const revenueTotal = roundMoney(
      trialBalance
        .filter((t) => t.categoryCode === 'REVENUE')
        .reduce((acc, t) => acc + (t.normalBalance === 'credit' ? t.endingBalance : -t.endingBalance), 0)
    );
    const otherIncome = sumCat('OTHER_INCOME');
    const cogsTotal = sumCat('COGS');
    const grossProfit = roundMoney(revenueTotal - cogsTotal);
    const opexTotal = sumCat('OPEX');
    const otherExpense = sumCat('OTHER_EXPENSE');
    const netProfit = roundMoney(grossProfit - opexTotal + otherIncome - otherExpense);

    const assetsTotal = sumCat('ASSET');
    const liabilitiesTotal = sumCat('LIABILITY');
    const equityTotal = roundMoney(sumCat('EQUITY') + netProfit);

    // Cash flow summary from bank_transactions
    const bankTxs = await db
      .select()
      .from(bankTransactions)
      .where(and(gte(bankTransactions.txDate, startDate), lte(bankTransactions.txDate, endDate)));
    const cashIn = roundMoney(
      bankTxs.filter((t) => t.type === 'in').reduce((s, t) => s + toNum(t.amount), 0)
    );
    const cashOut = roundMoney(
      bankTxs.filter((t) => t.type === 'out').reduce((s, t) => s + toNum(t.amount), 0)
    );

    const totalTbDebit = roundMoney(trialBalance.reduce((s, t) => s + t.debit, 0));
    const totalTbCredit = roundMoney(trialBalance.reduce((s, t) => s + t.credit, 0));

    res.json({
      period: { startDate, endDate, outletId },
      trialBalance: trialBalance.filter((t) => t.debit !== 0 || t.credit !== 0),
      trialBalanceTotals: {
        debit: totalTbDebit,
        credit: totalTbCredit,
        isBalanced: Math.abs(totalTbDebit - totalTbCredit) < 0.01,
      },
      pnl: {
        revenue: revenueTotal,
        cogs: cogsTotal,
        grossProfit,
        grossMarginPct: revenueTotal > 0 ? roundMoney((grossProfit / revenueTotal) * 100) : 0,
        opex: opexTotal,
        otherIncome,
        otherExpense,
        netProfit,
        netMarginPct: revenueTotal > 0 ? roundMoney((netProfit / revenueTotal) * 100) : 0,
      },
      balanceSheet: {
        assets: assetsTotal,
        liabilities: liabilitiesTotal,
        equity: equityTotal,
        isBalanced: Math.abs(assetsTotal - (liabilitiesTotal + equityTotal)) < 0.01,
      },
      cashFlow: {
        cashIn,
        cashOut,
        netCashFlow: roundMoney(cashIn - cashOut),
      },
      journalCount: journalIds.length,
    });
  } catch (err) {
    console.error('GET /accounting/reports error:', err);
    res.status(500).json({ error: 'Gagal menghitung laporan keuangan.' });
  }
});

export default router;
