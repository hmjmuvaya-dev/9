import { Router } from 'express';
import { and, asc, desc, eq, gte, inArray, isNull, lte } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  attendanceRecords,
  customerFeedback,
  customers,
  employeeCompensations,
  employees,
  loyaltyLedger,
  marketingCampaigns,
  membershipTiers,
  payComponents,
  payrollLines,
  payrollRuns,
  voucherRedemptions,
  vouchers,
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
import { getAccountByMapping, postBalancedJournal } from '../accountingEngine.ts';

const router = Router();

// ============================================================
// PAYROLL & COMPENSATION (M16)
// ============================================================

router.get('/payroll/overview', requirePermission('payroll.view'), async (_req, res) => {
  try {
    const [components, emps, comps, runs] = await Promise.all([
      db.select().from(payComponents).orderBy(asc(payComponents.code)),
      db
        .select()
        .from(employees)
        .where(and(eq(employees.status, 'active'), isNull(employees.deletedAt)))
        .orderBy(asc(employees.fullName)),
      db.select().from(employeeCompensations),
      db.select().from(payrollRuns).orderBy(desc(payrollRuns.createdAt)).limit(50),
    ]);
    const compMap = new Map(comps.map((c) => [c.employeeId, c]));
    const outletMap = await getOutletNameMap();
    const userMap = await getUserNameMap();

    res.json({
      components,
      employees: emps.map((e) => ({
        id: e.id,
        employeeCode: e.employeeCode,
        fullName: e.fullName,
        outletId: e.outletId,
        outletName: outletMap.get(e.outletId) ?? '-',
        compensation: compMap.get(e.id) ?? null,
      })),
      runs: runs.map((r) => ({
        ...r,
        createdByName: userMap.get(r.createdBy) ?? '-',
        approvedByName: r.approvedBy ? (userMap.get(r.approvedBy) ?? '-') : null,
      })),
    });
  } catch (err) {
    console.error('GET /payroll/overview error:', err);
    res.status(500).json({ error: 'Gagal memuat data payroll.' });
  }
});

router.put('/payroll/compensations/:employeeId', requirePermission('payroll.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const employeeId = Number(req.params.employeeId);
    const {
      basicSalary,
      fixedAllowance,
      transportAllowance,
      mealAllowancePerDay,
      overtimeRatePerHour,
      bpjsDeductionPct,
      taxDeductionPct,
      bankName,
      bankAccountNumber,
      ptkpStatus,
      effectiveDate,
    } = req.body ?? {};

    const payload = {
      employeeId,
      basicSalary: roundMoney(Math.max(0, toNum(basicSalary))).toFixed(2),
      fixedAllowance: roundMoney(Math.max(0, toNum(fixedAllowance))).toFixed(2),
      transportAllowance: roundMoney(Math.max(0, toNum(transportAllowance))).toFixed(2),
      mealAllowancePerDay: roundMoney(Math.max(0, toNum(mealAllowancePerDay))).toFixed(2),
      overtimeRatePerHour: roundMoney(Math.max(0, toNum(overtimeRatePerHour))).toFixed(2),
      bpjsDeductionPct: roundMoney(Math.max(0, Math.min(20, toNum(bpjsDeductionPct)))).toFixed(2),
      taxDeductionPct: roundMoney(Math.max(0, Math.min(35, toNum(taxDeductionPct)))).toFixed(2),
      bankName: bankName ? String(bankName).trim() : null,
      bankAccountNumber: bankAccountNumber ? String(bankAccountNumber).trim() : null,
      ptkpStatus: ptkpStatus ? String(ptkpStatus).trim() : 'TK/0',
      effectiveDate: effectiveDate ? String(effectiveDate) : todayDateStr(),
      updatedBy: user.id,
      updatedAt: new Date(),
    };

    const [existing] = await db
      .select()
      .from(employeeCompensations)
      .where(eq(employeeCompensations.employeeId, employeeId));

    const [saved] = existing
      ? await db
          .update(employeeCompensations)
          .set(payload)
          .where(eq(employeeCompensations.employeeId, employeeId))
          .returning()
      : await db.insert(employeeCompensations).values(payload).returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'payroll.compensation_upsert',
      entity: 'employee_compensations',
      entityId: saved.id,
      newValue: { employeeId, basicSalary: payload.basicSalary },
    });

    res.json({ compensation: saved });
  } catch (err) {
    console.error('PUT /payroll/compensations/:employeeId error:', err);
    res.status(500).json({ error: 'Gagal menyimpan kompensasi karyawan.' });
  }
});

router.post('/payroll/runs', requirePermission('payroll.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { periodCode, startDate, endDate, notes } = req.body ?? {};
    const pCode = String(periodCode ?? todayDateStr().slice(0, 7)).trim();
    if (!/^\d{4}-\d{2}$/.test(pCode)) {
      res.status(400).json({ error: 'Format periode harus YYYY-MM.' });
      return;
    }
    const [yStr, mStr] = pCode.split('-');
    const lastDay = new Date(Number(yStr), Number(mStr), 0).getDate();
    const sDate = startDate ? String(startDate) : `${pCode}-01`;
    const eDate = endDate ? String(endDate) : `${pCode}-${String(lastDay).padStart(2, '0')}`;

    const [emps, comps, attRows] = await Promise.all([
      db
        .select()
        .from(employees)
        .where(and(eq(employees.status, 'active'), isNull(employees.deletedAt))),
      db.select().from(employeeCompensations),
      db
        .select()
        .from(attendanceRecords)
        .where(and(gte(attendanceRecords.attendanceDate, sDate), lte(attendanceRecords.attendanceDate, eDate))),
    ]);

    if (emps.length === 0) {
      res.status(400).json({ error: 'Belum ada karyawan aktif di Phase 2 HR Master.' });
      return;
    }

    const compMap = new Map(comps.map((c) => [c.employeeId, c]));
    const companyId = await getDefaultCompanyId();
    const runNum = generateDocNumber('PAY');

    const linesToInsert: {
      employeeId: number;
      outletId: number;
      daysPresent: number;
      lateMinutes: number;
      overtimeHours: string;
      basicSalary: string;
      allowancesTotal: string;
      overtimePay: string;
      serviceChargePay: string;
      grossPay: string;
      bpjsDeduction: string;
      taxDeduction: string;
      lateDeduction: string;
      otherDeduction: string;
      totalDeduction: string;
      netPay: string;
      detailJson: Record<string, unknown>;
    }[] = [];

    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;

    for (const emp of emps) {
      const comp = compMap.get(emp.id);
      const empAtt = attRows.filter((a) => a.employeeId === emp.id && a.status !== 'absent');
      const daysPresent = empAtt.length;
      const lateMinutes = empAtt.reduce((s, a) => s + (a.lateMinutes ?? 0), 0);

      const basic = toNum(comp?.basicSalary);
      const fixedAllow = toNum(comp?.fixedAllowance);
      const transport = toNum(comp?.transportAllowance);
      const meal = roundMoney(toNum(comp?.mealAllowancePerDay) * daysPresent);
      const allowancesTotal = roundMoney(fixedAllow + transport + meal);
      const overtimePay = 0;
      const grossPay = roundMoney(basic + allowancesTotal + overtimePay);

      // [VALIDASI] Persentase BPJS & PPh 21 configurable per karyawan; tidak di-hardcode tarif final pajak
      const bpjsDed = roundMoney(grossPay * (toNum(comp?.bpjsDeductionPct) / 100));
      const taxDed = roundMoney(grossPay * (toNum(comp?.taxDeductionPct) / 100));
      const lateDed = 0;
      const totalDed = roundMoney(bpjsDed + taxDed + lateDed);
      const netPay = roundMoney(Math.max(0, grossPay - totalDed));

      totalGross = roundMoney(totalGross + grossPay);
      totalDeductions = roundMoney(totalDeductions + totalDed);
      totalNet = roundMoney(totalNet + netPay);

      linesToInsert.push({
        employeeId: emp.id,
        outletId: emp.outletId,
        daysPresent,
        lateMinutes,
        overtimeHours: '0.00',
        basicSalary: basic.toFixed(2),
        allowancesTotal: allowancesTotal.toFixed(2),
        overtimePay: overtimePay.toFixed(2),
        serviceChargePay: '0.00',
        grossPay: grossPay.toFixed(2),
        bpjsDeduction: bpjsDed.toFixed(2),
        taxDeduction: taxDed.toFixed(2),
        lateDeduction: lateDed.toFixed(2),
        otherDeduction: '0.00',
        totalDeduction: totalDed.toFixed(2),
        netPay: netPay.toFixed(2),
        detailJson: {
          employeeName: emp.fullName,
          employeeCode: emp.employeeCode,
          fixedAllowance: fixedAllow,
          transportAllowance: transport,
          mealAllowance: meal,
          ptkpStatus: comp?.ptkpStatus ?? 'TK/0',
          validationNote: 'Potongan BPJS & PPh 21 menggunakan parameter karyawan [VALIDASI].',
        },
      });
    }

    const [run] = await db
      .insert(payrollRuns)
      .values({
        runNumber: runNum,
        companyId,
        periodCode: pCode,
        startDate: sDate,
        endDate: eDate,
        status: 'pending_approval',
        totalGross: totalGross.toFixed(2),
        totalDeductions: totalDeductions.toFixed(2),
        totalNet: totalNet.toFixed(2),
        employeeCount: linesToInsert.length,
        createdBy: user.id,
        notes: notes ? String(notes).trim() : null,
      })
      .returning();

    await db.insert(payrollLines).values(linesToInsert.map((l) => ({ runId: run.id, ...l })));

    await createApprovalRequestForEntity({
      transactionType: 'payroll_run',
      entityId: run.id,
      refNumber: runNum,
      title: `Payroll Periode ${pCode} (${linesToInsert.length} karyawan)`,
      amount: totalGross,
      requestedBy: user.id,
      fallbackRoleCode: 'owner',
    });

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'payroll.run_create',
      entity: 'payroll_runs',
      entityId: run.id,
      newValue: { runNum, periodCode: pCode, totalGross, totalNet },
    });

    res.status(201).json({ run });
  } catch (err) {
    console.error('POST /payroll/runs error:', err);
    res.status(500).json({ error: 'Gagal memproses kalkulasi payroll.' });
  }
});

router.get('/payroll/runs/:id', requirePermission('payroll.view'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [run] = await db.select().from(payrollRuns).where(eq(payrollRuns.id, id));
    if (!run) {
      res.status(404).json({ error: 'Payroll run tidak ditemukan.' });
      return;
    }
    const lines = await db.select().from(payrollLines).where(eq(payrollLines.runId, id));
    const empRows = await db.select().from(employees);
    const empMap = new Map(empRows.map((e) => [e.id, e]));
    const outletMap = await getOutletNameMap();

    res.json({
      run,
      lines: lines.map((l) => ({
        ...l,
        employeeName: empMap.get(l.employeeId)?.fullName ?? '-',
        employeeCode: empMap.get(l.employeeId)?.employeeCode ?? '-',
        outletName: outletMap.get(l.outletId) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /payroll/runs/:id error:', err);
    res.status(500).json({ error: 'Gagal memuat detail slip gaji.' });
  }
});

router.post('/payroll/runs/:id/post-journal', requirePermission('payroll.approve'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const [run] = await db.select().from(payrollRuns).where(eq(payrollRuns.id, id));
    if (!run) {
      res.status(404).json({ error: 'Payroll run tidak ditemukan.' });
      return;
    }
    if (run.status !== 'approved' && run.status !== 'locked') {
      res.status(400).json({ error: 'Payroll harus disetujui (approved) sebelum diposting ke GL.' });
      return;
    }
    if (run.journalId) {
      res.status(400).json({ error: 'Payroll ini sudah diposting ke jurnal GL.' });
      return;
    }
    const [expAcc, payAcc, taxAcc] = await Promise.all([
      getAccountByMapping('payroll_expense'),
      getAccountByMapping('payroll_payable'),
      getAccountByMapping('payroll_tax_payable'),
    ]);
    if (!expAcc || !payAcc) {
      res.status(400).json({ error: 'Mapping CoA payroll_expense / payroll_payable belum lengkap.' });
      return;
    }
    const gross = toNum(run.totalGross);
    const ded = toNum(run.totalDeductions);
    const net = toNum(run.totalNet);
    if (gross <= 0) {
      res.status(400).json({ error: 'Total beban gaji nol. Lengkapi kompensasi karyawan terlebih dahulu.' });
      return;
    }

    const lines = [
      { accountId: expAcc.id, description: `Beban Gaji ${run.periodCode}`, debit: gross, credit: 0 },
      { accountId: payAcc.id, description: `Hutang Gaji Bersih ${run.periodCode}`, debit: 0, credit: net },
    ];
    if (ded > 0) {
      lines.push({
        accountId: (taxAcc ?? payAcc).id,
        description: `Hutang BPJS & PPh 21 [VALIDASI] ${run.periodCode}`,
        debit: 0,
        credit: ded,
      });
    }

    const { journal } = await postBalancedJournal({
      entryDate: run.endDate,
      sourceModule: 'payroll',
      sourceRef: run.runNumber,
      idempotencyKey: `PAY-JRN-${run.id}`,
      description: `Posting Beban Payroll ${run.runNumber} (${run.periodCode})`,
      lines,
      createdBy: user.id,
      approvedBy: user.id,
      status: 'posted',
    });

    const [updated] = await db
      .update(payrollRuns)
      .set({ status: 'paid', journalId: journal.id, paidAt: new Date(), approvedBy: user.id })
      .where(eq(payrollRuns.id, id))
      .returning();

    res.json({ run: updated, journal });
  } catch (err: any) {
    console.error('POST /payroll/runs/:id/post-journal error:', err);
    res.status(400).json({ error: err?.message || 'Gagal memposting jurnal payroll.' });
  }
});

// ============================================================
// CRM, LOYALTY & MARKETING (M18, M19, M20)
// ============================================================

function computeSegment(totalSpend: number, visitCount: number): string {
  if (totalSpend >= 1500000) return 'high_value';
  if (visitCount >= 8) return 'frequent';
  if (visitCount >= 2) return 'active';
  return 'new';
}

router.get('/crm/overview', requirePermission('crm.view'), async (_req, res) => {
  try {
    const [tiers, custRows, feedbackRows, ledgerRows, campaignRows, voucherRows, redemptions] =
      await Promise.all([
        db.select().from(membershipTiers).orderBy(asc(membershipTiers.sortOrder)),
        db.select().from(customers).orderBy(desc(customers.totalSpend)).limit(200),
        db.select().from(customerFeedback).orderBy(desc(customerFeedback.createdAt)).limit(100),
        db.select().from(loyaltyLedger).orderBy(desc(loyaltyLedger.createdAt)).limit(100),
        db.select().from(marketingCampaigns).orderBy(desc(marketingCampaigns.createdAt)).limit(100),
        db.select().from(vouchers).orderBy(desc(vouchers.createdAt)).limit(100),
        db.select().from(voucherRedemptions).orderBy(desc(voucherRedemptions.redeemedAt)).limit(100),
      ]);

    const tierMap = new Map(tiers.map((t) => [t.id, t]));
    const custMap = new Map(custRows.map((c) => [c.id, c.fullName]));
    const outletMap = await getOutletNameMap();
    const campMap = new Map(campaignRows.map((c) => [c.id, c.name]));

    const totalOutstandingPoints = custRows.reduce((s, c) => s + c.pointBalance, 0);
    const defaultPointValue = tiers[0] ? toNum(tiers[0].pointValueIdr) : 100;
    const loyaltyLiabilityIdr = roundMoney(totalOutstandingPoints * defaultPointValue);

    res.json({
      tiers,
      customers: custRows.map((c) => ({
        ...c,
        tierName: c.tierId ? (tierMap.get(c.tierId)?.name ?? 'Basic') : 'Basic',
      })),
      feedback: feedbackRows.map((f) => ({
        ...f,
        customerName: f.customerId ? (custMap.get(f.customerId) ?? 'Anonim') : 'Walk-in',
        outletName: f.outletId ? (outletMap.get(f.outletId) ?? '-') : 'Global',
      })),
      loyaltyLedger: ledgerRows.map((l) => ({
        ...l,
        customerName: custMap.get(l.customerId) ?? '-',
      })),
      loyaltySummary: {
        totalMembers: custRows.filter((c) => c.status === 'active').length,
        consentCount: custRows.filter((c) => c.marketingConsent).length,
        totalOutstandingPoints,
        loyaltyLiabilityIdr,
      },
      campaigns: campaignRows.map((c) => {
        const cost = toNum(c.actualCost) > 0 ? toNum(c.actualCost) : toNum(c.budgetAmount);
        const sales = toNum(c.attributedSales);
        const roiPct = cost > 0 ? roundMoney(((sales - cost) / cost) * 100) : 0;
        return { ...c, roiPct };
      }),
      vouchers: voucherRows.map((v) => ({
        ...v,
        campaignName: v.campaignId ? (campMap.get(v.campaignId) ?? '-') : 'Umum',
      })),
      redemptions: redemptions.length,
    });
  } catch (err) {
    console.error('GET /crm/overview error:', err);
    res.status(500).json({ error: 'Gagal memuat data CRM, Loyalty & Marketing.' });
  }
});

router.post('/customers', requirePermission('crm.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { fullName, phone, email, birthDate, marketingConsent, notes } = req.body ?? {};
    if (!fullName || String(fullName).trim().length < 2) {
      res.status(400).json({ error: 'Nama pelanggan wajib diisi.' });
      return;
    }
    const [basicTier] = await db.select().from(membershipTiers).orderBy(asc(membershipTiers.sortOrder)).limit(1);
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(customers)
      .values({
        companyId,
        customerCode: generateDocNumber('CUS'),
        fullName: String(fullName).trim(),
        phone: phone ? String(phone).trim() : null,
        email: email ? String(email).trim() : null,
        birthDate: birthDate ? String(birthDate) : null,
        tierId: basicTier?.id ?? null,
        segment: 'new',
        status: 'active',
        marketingConsent: Boolean(marketingConsent),
        notes: notes ? String(notes).trim() : null,
      })
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'customer.create',
      entity: 'customers',
      entityId: created.id,
      newValue: { code: created.customerCode, fullName: created.fullName },
    });
    res.status(201).json({ customer: created });
  } catch (err: any) {
    if (err?.code === '23505') {
      res.status(409).json({ error: 'Nomor telepon sudah terdaftar.' });
      return;
    }
    console.error('POST /customers error:', err);
    res.status(500).json({ error: 'Gagal menambahkan pelanggan.' });
  }
});

router.post('/customers/:id/anonymize', requirePermission('crm.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const [updated] = await db
      .update(customers)
      .set({
        fullName: `Anonim #${id}`,
        phone: null,
        email: null,
        birthDate: null,
        marketingConsent: false,
        status: 'anonymized',
        notes: 'Data pribadi dianonimkan atas permintaan pelanggan.',
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id))
      .returning();
    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'customer.anonymize',
      entity: 'customers',
      entityId: id,
    });
    res.json({ customer: updated });
  } catch (err) {
    console.error('POST /customers/:id/anonymize error:', err);
    res.status(500).json({ error: 'Gagal menganonimkan data pelanggan.' });
  }
});

router.post('/crm/feedback', requirePermission('crm.view'), async (req: AuthRequest, res) => {
  try {
    const { outletId, customerId, type, category, priority, rating, message } = req.body ?? {};
    if (!message || String(message).trim().length < 3) {
      res.status(400).json({ error: 'Isi pesan feedback/keluhan wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(customerFeedback)
      .values({
        companyId,
        outletId: outletId ? Number(outletId) : null,
        customerId: customerId ? Number(customerId) : null,
        type: ['feedback', 'complaint', 'suggestion'].includes(type) ? type : 'feedback',
        category: category ? String(category) : 'service',
        priority: ['low', 'medium', 'high', 'urgent'].includes(priority) ? priority : 'medium',
        rating: Math.max(1, Math.min(5, Number(rating) || 5)),
        message: String(message).trim(),
        status: 'open',
      })
      .returning();
    res.status(201).json({ feedback: created });
  } catch (err) {
    console.error('POST /crm/feedback error:', err);
    res.status(500).json({ error: 'Gagal menyimpan feedback pelanggan.' });
  }
});

router.post('/crm/feedback/:id/resolve', requirePermission('crm.manage'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { resolutionNote } = req.body ?? {};
    const [updated] = await db
      .update(customerFeedback)
      .set({
        status: 'resolved',
        resolutionNote: resolutionNote ? String(resolutionNote).trim() : 'Telah ditindaklanjuti.',
        resolvedAt: new Date(),
      })
      .where(eq(customerFeedback.id, id))
      .returning();
    res.json({ feedback: updated });
  } catch (err) {
    console.error('POST /crm/feedback/:id/resolve error:', err);
    res.status(500).json({ error: 'Gagal menyelesaikan tiket feedback.' });
  }
});

router.post('/loyalty/transact', requirePermission('loyalty.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { customerId, outletId, txType, points, spendAmount, reason, idempotencyKey } = req.body ?? {};
    const cid = Number(customerId);
    const pts = Math.round(Math.abs(Number(points) || 0));
    if (!cid || !['earn', 'redeem', 'adjustment', 'reversal'].includes(txType) || pts <= 0) {
      res.status(400).json({ error: 'Pelanggan, tipe transaksi, dan jumlah poin wajib valid.' });
      return;
    }
    if (outletId && !canAccessOutlet(user, Number(outletId))) {
      res.status(403).json({ error: 'Outlet di luar akses Anda.' });
      return;
    }
    if (idempotencyKey) {
      const [dup] = await db
        .select()
        .from(loyaltyLedger)
        .where(eq(loyaltyLedger.idempotencyKey, String(idempotencyKey)))
        .limit(1);
      if (dup) {
        res.json({ entry: dup, duplicate: true });
        return;
      }
    }

    const [cust] = await db.select().from(customers).where(eq(customers.id, cid));
    if (!cust) {
      res.status(404).json({ error: 'Pelanggan tidak ditemukan.' });
      return;
    }
    const delta = txType === 'redeem' ? -pts : pts;
    const balanceAfter = cust.pointBalance + delta;
    if (balanceAfter < 0) {
      res.status(400).json({ error: `Saldo poin tidak cukup (tersisa ${cust.pointBalance} poin).` });
      return;
    }

    const [entry] = await db
      .insert(loyaltyLedger)
      .values({
        customerId: cid,
        outletId: outletId ? Number(outletId) : null,
        txType,
        pointsDelta: delta,
        balanceAfter,
        refType: 'manual',
        refId: generateDocNumber('LYL'),
        idempotencyKey: idempotencyKey ? String(idempotencyKey) : null,
        reason: reason ? String(reason).trim() : null,
        recordedBy: user.id,
      })
      .returning();

    const addSpend = Math.max(0, toNum(spendAmount));
    const newTotalSpend = roundMoney(toNum(cust.totalSpend) + addSpend);
    const newVisits = txType === 'earn' ? cust.visitCount + 1 : cust.visitCount;

    // Auto-upgrade membership tier
    const tiers = await db.select().from(membershipTiers).orderBy(desc(membershipTiers.minTotalSpend));
    const matchedTier = tiers.find((t) => newTotalSpend >= toNum(t.minTotalSpend));

    await db
      .update(customers)
      .set({
        pointBalance: balanceAfter,
        totalSpend: newTotalSpend.toFixed(2),
        visitCount: newVisits,
        tierId: matchedTier?.id ?? cust.tierId,
        segment: computeSegment(newTotalSpend, newVisits),
        lastPurchaseAt: txType === 'earn' ? new Date() : cust.lastPurchaseAt,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, cid));

    res.status(201).json({ entry, balanceAfter });
  } catch (err) {
    console.error('POST /loyalty/transact error:', err);
    res.status(500).json({ error: 'Gagal memproses transaksi poin loyalty.' });
  }
});

router.get('/campaigns', requirePermission('crm.view'), async (_req, res) => {
  try {
    const rows = await db.select().from(marketingCampaigns).orderBy(desc(marketingCampaigns.createdAt));
    res.json({ campaigns: rows });
  } catch (err) {
    console.error('GET /campaigns error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar kampanye.' });
  }
});

router.post('/campaigns', requirePermission('marketing.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { name, objective, channel, targetSegment, startDate, endDate, budgetAmount, description } = req.body ?? {};
    if (!name || !startDate || !endDate) {
      res.status(400).json({ error: 'Nama kampanye, tanggal mulai, dan tanggal selesai wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const code = generateDocNumber('CMP');
    const budget = roundMoney(Math.max(0, toNum(budgetAmount)));
    const [created] = await db
      .insert(marketingCampaigns)
      .values({
        companyId,
        code,
        name: String(name).trim(),
        objective: objective ? String(objective) : 'retention',
        channel: channel ? String(channel) : 'in_store',
        targetSegment: targetSegment ? String(targetSegment) : 'all',
        startDate: String(startDate),
        endDate: String(endDate),
        budgetAmount: budget.toFixed(2),
        status: budget > 0 ? 'pending_approval' : 'active',
        description: description ? String(description).trim() : null,
        createdBy: user.id,
      })
      .returning();

    if (budget > 0) {
      await createApprovalRequestForEntity({
        transactionType: 'marketing_campaign',
        entityId: created.id,
        refNumber: code,
        title: `Budget Kampanye: ${created.name}`,
        amount: budget,
        requestedBy: user.id,
        fallbackRoleCode: 'owner',
      });
    }

    res.status(201).json({ campaign: created });
  } catch (err) {
    console.error('POST /campaigns error:', err);
    res.status(500).json({ error: 'Gagal membuat kampanye marketing.' });
  }
});

router.post('/vouchers', requirePermission('marketing.manage'), async (req: AuthRequest, res) => {
  try {
    const { campaignId, code, name, discountType, discountValue, minTransaction, usageLimit, validFrom, validUntil } =
      req.body ?? {};
    if (!code || !name || toNum(discountValue) <= 0 || !validFrom || !validUntil) {
      res.status(400).json({ error: 'Kode, nama, nilai diskon, dan masa berlaku voucher wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(vouchers)
      .values({
        companyId,
        campaignId: campaignId ? Number(campaignId) : null,
        code: String(code).trim().toUpperCase(),
        name: String(name).trim(),
        discountType: discountType === 'percent' ? 'percent' : 'fixed',
        discountValue: roundMoney(toNum(discountValue)).toFixed(2),
        minTransaction: roundMoney(Math.max(0, toNum(minTransaction))).toFixed(2),
        usageLimit: Math.max(1, Number(usageLimit) || 100),
        validFrom: String(validFrom),
        validUntil: String(validUntil),
        isActive: true,
      })
      .returning();
    res.status(201).json({ voucher: created });
  } catch (err: any) {
    if (err?.code === '23505') {
      res.status(409).json({ error: 'Kode voucher sudah digunakan.' });
      return;
    }
    console.error('POST /vouchers error:', err);
    res.status(500).json({ error: 'Gagal membuat voucher promo.' });
  }
});

router.post('/vouchers/redeem', requirePermission('crm.view'), async (req: AuthRequest, res) => {
  try {
    const { code, customerId, orderAmount } = req.body ?? {};
    const vCode = String(code ?? '').trim().toUpperCase();
    const [v] = await db.select().from(vouchers).where(eq(vouchers.code, vCode));
    if (!v || !v.isActive) {
      res.status(404).json({ error: 'Voucher tidak ditemukan atau nonaktif.' });
      return;
    }
    const today = todayDateStr();
    if (today < v.validFrom || today > v.validUntil) {
      res.status(400).json({ error: 'Voucher di luar masa berlaku.' });
      return;
    }
    if (v.usedCount >= v.usageLimit) {
      res.status(400).json({ error: 'Kuota penggunaan voucher sudah habis.' });
      return;
    }
    const amt = toNum(orderAmount);
    if (amt < toNum(v.minTransaction)) {
      res.status(400).json({ error: `Minimum transaksi Rp${toNum(v.minTransaction).toLocaleString('id-ID')}.` });
      return;
    }
    const disc =
      v.discountType === 'percent'
        ? roundMoney((amt * toNum(v.discountValue)) / 100)
        : Math.min(amt, roundMoney(toNum(v.discountValue)));

    await db.insert(voucherRedemptions).values({
      voucherId: v.id,
      customerId: customerId ? Number(customerId) : null,
      discountApplied: disc.toFixed(2),
    });
    await db
      .update(vouchers)
      .set({ usedCount: v.usedCount + 1 })
      .where(eq(vouchers.id, v.id));

    if (v.campaignId) {
      const [camp] = await db.select().from(marketingCampaigns).where(eq(marketingCampaigns.id, v.campaignId));
      if (camp) {
        await db
          .update(marketingCampaigns)
          .set({
            redemptionCount: camp.redemptionCount + 1,
            attributedSales: roundMoney(toNum(camp.attributedSales) + amt).toFixed(2),
          })
          .where(eq(marketingCampaigns.id, camp.id));
      }
    }

    res.json({ ok: true, discountApplied: disc, voucherName: v.name });
  } catch (err) {
    console.error('POST /vouchers/redeem error:', err);
    res.status(500).json({ error: 'Gagal menukarkan voucher.' });
  }
});

// Expose unused imports guard check not needed — inArray kept clean
void inArray;

export default router;
