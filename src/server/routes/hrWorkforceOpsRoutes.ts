import { Router } from 'express';
import { and, asc, desc, eq, inArray, isNull, lte, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  approvalActions,
  approvalRequests,
  approvalWorkflows,
  attendanceRecords,
  checklistExecutions,
  checklistTemplates,
  employeeDepartments,
  employeePositions,
  employees,
  employeeShifts,
  expenseTransactions,
  ingredients,
  inventoryBatches,
  journalEntries,
  leaveRequests,
  marketingCampaigns,
  nonConformances,
  notifications,
  payrollRuns,
  productionOrders,
  purchaseOrders,
  purchaseRequisitions,
  shiftTemplates,
  stockTransfers,
  supplierInvoices,
  suppliers,
  tasks,
  warehouseStockBalances,
  wasteRecords,
} from '../../db/schema.ts';
import { canAccessOutlet, requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import { roundMoney, toNum } from '../costing.ts';
import {
  createApprovalRequestForEntity,
  createNotification,
  generateDocNumber,
  getDefaultCompanyId,
  getOutletNameMap,
  getUserNameMap,
  todayDateStr,
} from '../workflow.ts';

const router = Router();

// ============================================================
// HRIS BASIC (M14)
// ============================================================

router.get('/hr/meta', requirePermission('hr.view'), async (_req, res) => {
  try {
    const departments = await db.select().from(employeeDepartments).orderBy(employeeDepartments.name);
    const positions = await db.select().from(employeePositions).orderBy(employeePositions.name);
    const templates = await db.select().from(shiftTemplates).orderBy(shiftTemplates.startTime);
    res.json({ departments, positions, shiftTemplates: templates });
  } catch (err) {
    console.error('GET /hr/meta error:', err);
    res.status(500).json({ error: 'Gagal memuat master HR & shift.' });
  }
});

router.get('/employees', requirePermission('hr.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(employees)
      .where(isNull(employees.deletedAt))
      .orderBy(employees.fullName);
    const visible = rows.filter((e) => canAccessOutlet(user, e.outletId));
    const depts = await db.select().from(employeeDepartments);
    const pos = await db.select().from(employeePositions);
    const deptMap = new Map(depts.map((d) => [d.id, d.name]));
    const posMap = new Map(pos.map((p) => [p.id, p.name]));
    const outletMap = await getOutletNameMap();

    const soonCutoff = new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10);
    const today = todayDateStr();

    res.json({
      employees: visible.map((e) => ({
        ...e,
        departmentName: e.departmentId ? (deptMap.get(e.departmentId) ?? '-') : '-',
        positionName: e.positionId ? (posMap.get(e.positionId) ?? '-') : '-',
        outletName: outletMap.get(e.outletId) ?? '-',
        contractExpiringSoon: Boolean(
          e.contractEndDate && e.contractEndDate >= today && e.contractEndDate <= soonCutoff
        ),
      })),
    });
  } catch (err) {
    console.error('GET /employees error:', err);
    res.status(500).json({ error: 'Gagal memuat data karyawan.' });
  }
});

router.post('/employees', requirePermission('hr.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const {
      employeeCode,
      fullName,
      email,
      phone,
      address,
      outletId,
      departmentId,
      positionId,
      joinDate,
      contractEndDate,
      status,
      userId,
      notes,
    } = req.body ?? {};
    const targetOutletId = Number(outletId);
    if (!fullName || !Number.isInteger(targetOutletId) || !canAccessOutlet(user, targetOutletId)) {
      res.status(400).json({ error: 'Nama karyawan dan outlet valid wajib diisi.' });
      return;
    }

    const companyId = await getDefaultCompanyId();
    const cleanStatus = ['active', 'probation', 'on_leave', 'suspended', 'resigned', 'terminated'].includes(status)
      ? status
      : 'active';

    const [created] = await db
      .insert(employees)
      .values({
        companyId,
        userId: userId ? Number(userId) : null,
        employeeCode: employeeCode ? String(employeeCode).trim().toUpperCase() : generateDocNumber('EMP'),
        fullName: String(fullName).trim(),
        email: email ? String(email).trim() : null,
        phone: phone ? String(phone).trim() : null,
        address: address ? String(address).trim() : null,
        outletId: targetOutletId,
        departmentId: departmentId ? Number(departmentId) : null,
        positionId: positionId ? Number(positionId) : null,
        joinDate: joinDate ? String(joinDate) : todayDateStr(),
        contractEndDate: contractEndDate ? String(contractEndDate) : null,
        status: cleanStatus,
        notes: notes ? String(notes).trim() : null,
      })
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: targetOutletId,
      action: 'employee.create',
      entity: 'employees',
      entityId: created.id,
      newValue: { employeeCode: created.employeeCode, fullName: created.fullName },
    });

    res.status(201).json({ employee: created });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === '23505') {
      res.status(409).json({ error: 'Kode karyawan sudah digunakan.' });
      return;
    }
    console.error('POST /employees error:', err);
    res.status(500).json({ error: 'Gagal menambahkan karyawan.' });
  }
});

router.put('/employees/:id', requirePermission('hr.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const [existing] = await db.select().from(employees).where(eq(employees.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Karyawan tidak ditemukan.' });
      return;
    }
    const b = req.body ?? {};
    const [updated] = await db
      .update(employees)
      .set({
        fullName: b.fullName ? String(b.fullName).trim() : existing.fullName,
        phone: b.phone !== undefined ? (b.phone ? String(b.phone).trim() : null) : existing.phone,
        email: b.email !== undefined ? (b.email ? String(b.email).trim() : null) : existing.email,
        departmentId: b.departmentId !== undefined ? (b.departmentId ? Number(b.departmentId) : null) : existing.departmentId,
        positionId: b.positionId !== undefined ? (b.positionId ? Number(b.positionId) : null) : existing.positionId,
        contractEndDate: b.contractEndDate !== undefined ? (b.contractEndDate ? String(b.contractEndDate) : null) : existing.contractEndDate,
        status: ['active', 'probation', 'on_leave', 'suspended', 'resigned', 'terminated'].includes(b.status)
          ? b.status
          : existing.status,
        notes: b.notes !== undefined ? (b.notes ? String(b.notes).trim() : null) : existing.notes,
        updatedAt: new Date(),
      })
      .where(eq(employees.id, id))
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: existing.outletId,
      action: 'employee.update',
      entity: 'employees',
      entityId: id,
      previousValue: { status: existing.status },
      newValue: { status: updated.status },
    });

    res.json({ employee: updated });
  } catch (err) {
    console.error('PUT /employees/:id error:', err);
    res.status(500).json({ error: 'Gagal memperbarui data karyawan.' });
  }
});

// ============================================================
// WORKFORCE, SHIFT SCHEDULING, ATTENDANCE & LEAVE (M15)
// ============================================================

router.get('/workforce/shifts', requirePermission('workforce.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(employeeShifts)
      .orderBy(desc(employeeShifts.shiftDate))
      .limit(200);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const emps = await db.select({ id: employees.id, fullName: employees.fullName }).from(employees);
    const empMap = new Map(emps.map((e) => [e.id, e.fullName]));
    const tpls = await db.select().from(shiftTemplates);
    const tplMap = new Map(tpls.map((t) => [t.id, t]));
    const outletMap = await getOutletNameMap();

    res.json({
      shifts: visible.map((s) => {
        const tpl = tplMap.get(s.shiftTemplateId);
        return {
          ...s,
          employeeName: empMap.get(s.employeeId) ?? '-',
          shiftName: tpl?.name ?? '-',
          startTime: tpl?.startTime ?? '-',
          endTime: tpl?.endTime ?? '-',
          outletName: outletMap.get(s.outletId) ?? '-',
        };
      }),
      templates: tpls,
    });
  } catch (err) {
    console.error('GET /workforce/shifts error:', err);
    res.status(500).json({ error: 'Gagal memuat jadwal shift.' });
  }
});

router.post('/workforce/shifts', requirePermission('workforce.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { outletId, employeeId, shiftTemplateId, shiftDate, notes } = req.body ?? {};
    const targetOutletId = Number(outletId);
    if (!Number.isInteger(targetOutletId) || !canAccessOutlet(user, targetOutletId)) {
      res.status(403).json({ error: 'Outlet tidak valid atau di luar akses Anda.' });
      return;
    }
    if (!employeeId || !shiftTemplateId || !shiftDate) {
      res.status(400).json({ error: 'Karyawan, template shift, dan tanggal wajib diisi.' });
      return;
    }
    const [created] = await db
      .insert(employeeShifts)
      .values({
        outletId: targetOutletId,
        employeeId: Number(employeeId),
        shiftTemplateId: Number(shiftTemplateId),
        shiftDate: String(shiftDate),
        notes: notes ? String(notes).trim() : null,
        assignedBy: user.id,
      })
      .returning();

    res.status(201).json({ shift: created });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === '23505') {
      res.status(409).json({ error: 'Karyawan sudah memiliki jadwal pada shift dan tanggal tersebut.' });
      return;
    }
    console.error('POST /workforce/shifts error:', err);
    res.status(500).json({ error: 'Gagal menjadwalkan shift karyawan.' });
  }
});

router.get('/workforce/attendance', requirePermission('workforce.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(attendanceRecords)
      .orderBy(desc(attendanceRecords.attendanceDate), desc(attendanceRecords.createdAt))
      .limit(200);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const emps = await db.select({ id: employees.id, fullName: employees.fullName }).from(employees);
    const empMap = new Map(emps.map((e) => [e.id, e.fullName]));
    const outletMap = await getOutletNameMap();

    res.json({
      records: visible.map((r) => ({
        ...r,
        employeeName: empMap.get(r.employeeId) ?? '-',
        outletName: outletMap.get(r.outletId) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /workforce/attendance error:', err);
    res.status(500).json({ error: 'Gagal memuat data absensi.' });
  }
});

router.post('/workforce/attendance/clock', requirePermission('workforce.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { employeeId, action, notes } = req.body ?? {};
    const [emp] = await db.select().from(employees).where(eq(employees.id, Number(employeeId)));
    if (!emp || !canAccessOutlet(user, emp.outletId)) {
      res.status(404).json({ error: 'Karyawan tidak ditemukan atau di luar akses Anda.' });
      return;
    }
    const today = todayDateStr();
    const now = new Date();

    if (action === 'clock_in') {
      const [existing] = await db
        .select()
        .from(attendanceRecords)
        .where(
          and(
            eq(attendanceRecords.employeeId, emp.id),
            eq(attendanceRecords.attendanceDate, today)
          )
        );
      if (existing?.clockInAt) {
        res.status(409).json({ error: 'Karyawan sudah melakukan clock-in hari ini.' });
        return;
      }

      // Compute late minutes if employee has a scheduled shift today
      let lateMinutes = 0;
      let empShiftId: number | null = null;
      const [shiftRow] = await db
        .select()
        .from(employeeShifts)
        .where(and(eq(employeeShifts.employeeId, emp.id), eq(employeeShifts.shiftDate, today)));
      if (shiftRow) {
        empShiftId = shiftRow.id;
        const [tpl] = await db
          .select()
          .from(shiftTemplates)
          .where(eq(shiftTemplates.id, shiftRow.shiftTemplateId));
        if (tpl) {
          const [shH, shM] = tpl.startTime.split(':').map(Number);
          const nowM = now.getHours() * 60 + now.getMinutes();
          const startM = (shH || 0) * 60 + (shM || 0);
          const diff = nowM - startM;
          if (diff > (tpl.graceLateMinutes || 10)) {
            lateMinutes = diff;
          }
        }
      }

      const [created] = await db
        .insert(attendanceRecords)
        .values({
          outletId: emp.outletId,
          employeeId: emp.id,
          employeeShiftId: empShiftId,
          attendanceDate: today,
          clockInAt: now,
          lateMinutes,
          status: lateMinutes > 0 ? 'late' : 'present',
          notes: notes ? String(notes).trim() : null,
          recordedBy: user.id,
        })
        .returning();
      res.status(201).json({ record: created });
      return;
    }

    if (action === 'clock_out') {
      const [existing] = await db
        .select()
        .from(attendanceRecords)
        .where(
          and(
            eq(attendanceRecords.employeeId, emp.id),
            eq(attendanceRecords.attendanceDate, today)
          )
        );
      if (!existing || !existing.clockInAt) {
        res.status(400).json({ error: 'Karyawan belum melakukan clock-in hari ini.' });
        return;
      }
      const workMinutes = Math.max(
        0,
        Math.round((now.getTime() - new Date(existing.clockInAt).getTime()) / 60000)
      );
      const [updated] = await db
        .update(attendanceRecords)
        .set({ clockOutAt: now, workMinutes })
        .where(eq(attendanceRecords.id, existing.id))
        .returning();
      if (existing.employeeShiftId) {
        await db
          .update(employeeShifts)
          .set({ status: 'completed' })
          .where(eq(employeeShifts.id, existing.employeeShiftId));
      }
      res.json({ record: updated });
      return;
    }

    res.status(400).json({ error: 'Aksi absensi harus clock_in atau clock_out.' });
  } catch (err) {
    console.error('POST /workforce/attendance/clock error:', err);
    res.status(500).json({ error: 'Gagal mencatat absensi.' });
  }
});

router.get('/workforce/leaves', requirePermission('workforce.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(leaveRequests)
      .orderBy(desc(leaveRequests.createdAt))
      .limit(100);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const emps = await db.select({ id: employees.id, fullName: employees.fullName }).from(employees);
    const empMap = new Map(emps.map((e) => [e.id, e.fullName]));
    const outletMap = await getOutletNameMap();

    res.json({
      leaves: visible.map((l) => ({
        ...l,
        employeeName: empMap.get(l.employeeId) ?? '-',
        outletName: outletMap.get(l.outletId) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /workforce/leaves error:', err);
    res.status(500).json({ error: 'Gagal memuat pengajuan cuti.' });
  }
});

router.post('/workforce/leaves', requirePermission('workforce.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { employeeId, leaveType, startDate, endDate, reason } = req.body ?? {};
    const [emp] = await db.select().from(employees).where(eq(employees.id, Number(employeeId)));
    if (!emp || !canAccessOutlet(user, emp.outletId)) {
      res.status(404).json({ error: 'Karyawan tidak ditemukan.' });
      return;
    }
    if (!startDate || !endDate || !reason) {
      res.status(400).json({ error: 'Tanggal mulai, selesai, dan alasan cuti wajib diisi.' });
      return;
    }
    const diffDays = Math.max(
      1,
      Math.round((new Date(String(endDate)).getTime() - new Date(String(startDate)).getTime()) / 86400000) + 1
    );
    const [created] = await db
      .insert(leaveRequests)
      .values({
        outletId: emp.outletId,
        employeeId: emp.id,
        leaveType: ['annual', 'sick', 'unpaid', 'permit'].includes(leaveType) ? leaveType : 'annual',
        startDate: String(startDate),
        endDate: String(endDate),
        daysCount: diffDays,
        reason: String(reason).trim(),
        status: 'pending',
      })
      .returning();

    await createApprovalRequestForEntity({
      transactionType: 'leave_request',
      entityId: created.id,
      refNumber: `LV-${created.id}`,
      title: `Cuti ${emp.fullName} (${diffDays} hari)`,
      amount: 0,
      outletId: emp.outletId,
      requestedBy: user.id,
      fallbackRoleCode: 'hr_manager',
    });

    res.status(201).json({ leave: created });
  } catch (err) {
    console.error('POST /workforce/leaves error:', err);
    res.status(500).json({ error: 'Gagal mengajukan cuti.' });
  }
});

router.post('/workforce/leaves/:id/decide', requirePermission('workforce.approve'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { decision, reviewNote } = req.body ?? {};
    if (decision !== 'approve' && decision !== 'reject') {
      res.status(400).json({ error: 'Keputusan harus approve atau reject.' });
      return;
    }
    const nextStatus = decision === 'approve' ? 'approved' : 'rejected';
    const [updated] = await db
      .update(leaveRequests)
      .set({
        status: nextStatus,
        reviewedBy: user.id,
        reviewedAt: new Date(),
        reviewNote: reviewNote ? String(reviewNote).trim() : null,
      })
      .where(eq(leaveRequests.id, id))
      .returning();

    if (updated) {
      await db
        .update(approvalRequests)
        .set({ status: nextStatus, decidedBy: user.id, decidedAt: new Date() })
        .where(
          and(
            eq(approvalRequests.transactionType, 'leave_request'),
            eq(approvalRequests.entityId, id),
            eq(approvalRequests.status, 'pending')
          )
        );
    }

    res.json({ leave: updated });
  } catch (err) {
    console.error('POST /workforce/leaves/:id/decide error:', err);
    res.status(500).json({ error: 'Gagal memproses keputusan cuti.' });
  }
});

// ============================================================
// APPROVAL ENGINE & WORKFLOWS (P02)
// ============================================================

router.get('/approvals', requirePermission('approval.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(approvalRequests)
      .orderBy(desc(approvalRequests.createdAt))
      .limit(150);
    const visible = rows.filter((r) => !r.outletId || canAccessOutlet(user, r.outletId) || user.allOutlets);
    const ids = visible.map((r) => r.id);
    const actions = ids.length
      ? await db
          .select()
          .from(approvalActions)
          .where(inArray(approvalActions.requestId, ids))
          .orderBy(asc(approvalActions.createdAt))
      : [];
    const workflows = await db.select().from(approvalWorkflows).orderBy(approvalWorkflows.transactionType, approvalWorkflows.minAmount);
    const userMap = await getUserNameMap();
    const outletMap = await getOutletNameMap();

    res.json({
      requests: visible.map((r) => ({
        ...r,
        outletName: r.outletId ? (outletMap.get(r.outletId) ?? '-') : 'Global',
        requestedByName: userMap.get(r.requestedBy) ?? '-',
        decidedByName: r.decidedBy ? (userMap.get(r.decidedBy) ?? '-') : null,
        actions: actions
          .filter((a) => a.requestId === r.id)
          .map((a) => ({ ...a, actorName: userMap.get(a.actorId) ?? '-' })),
      })),
      workflows,
    });
  } catch (err) {
    console.error('GET /approvals error:', err);
    res.status(500).json({ error: 'Gagal memuat antrean persetujuan.' });
  }
});

router.post('/approvals/:id/decide', requirePermission('approval.act'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { action, comment } = req.body ?? {};
    if (!['approve', 'reject', 'request_revision'].includes(action)) {
      res.status(400).json({ error: 'Aksi persetujuan tidak valid.' });
      return;
    }

    const [reqRow] = await db.select().from(approvalRequests).where(eq(approvalRequests.id, id));
    if (!reqRow) {
      res.status(404).json({ error: 'Permintaan persetujuan tidak ditemukan.' });
      return;
    }
    if (reqRow.status !== 'pending') {
      res.status(400).json({ error: 'Permintaan ini sudah diputuskan sebelumnya.' });
      return;
    }

    // Separation of duties: initiator cannot approve/reject their own request
    if (reqRow.requestedBy === user.id && action === 'approve') {
      res.status(403).json({
        error: 'Pemisahan tugas: Anda tidak dapat menyetujui pengajuan Anda sendiri.',
      });
      return;
    }

    // Strict RBAC check (owner & super_admin can override any approval tier for another user)
    const isTopExecutive = user.roleCode === 'owner' || user.roleCode === 'super_admin';
    if (!isTopExecutive && user.roleCode !== reqRow.requiredRoleCode) {
      res.status(403).json({
        error: `Persetujuan ini membutuhkan peran ${reqRow.requiredRoleCode}.`,
      });
      return;
    }

    const nextStatus =
      action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'revision_requested';

    const [updated] = await db
      .update(approvalRequests)
      .set({
        status: nextStatus,
        decidedBy: user.id,
        decidedAt: new Date(),
        comment: comment ? String(comment).trim() : null,
      })
      .where(eq(approvalRequests.id, id))
      .returning();

    await db.insert(approvalActions).values({
      requestId: id,
      action,
      actorId: user.id,
      comment: comment ? String(comment).trim() : null,
    });

    // Propagate decision back to the linked entity
    if (reqRow.transactionType === 'purchase_requisition') {
      await db
        .update(purchaseRequisitions)
        .set({
          status: action === 'approve' ? 'approved' : 'rejected',
          approvedBy: user.id,
          approvedAt: new Date(),
          rejectionReason: action !== 'approve' ? (comment ? String(comment).trim() : 'Ditolak / Revisi') : null,
          updatedAt: new Date(),
        })
        .where(eq(purchaseRequisitions.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'purchase_order') {
      await db
        .update(purchaseOrders)
        .set({
          status: action === 'approve' ? 'approved' : action === 'reject' ? 'cancelled' : 'draft',
          approvedBy: user.id,
          approvedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(purchaseOrders.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'stock_transfer') {
      await db
        .update(stockTransfers)
        .set({
          status: action === 'approve' ? 'approved' : action === 'reject' ? 'cancelled' : 'draft',
          approvedBy: user.id,
        })
        .where(eq(stockTransfers.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'leave_request') {
      await db
        .update(leaveRequests)
        .set({
          status: action === 'approve' ? 'approved' : 'rejected',
          reviewedBy: user.id,
          reviewedAt: new Date(),
          reviewNote: comment ? String(comment).trim() : null,
        })
        .where(eq(leaveRequests.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'waste') {
      await db
        .update(wasteRecords)
        .set({
          approvalStatus: action === 'approve' ? 'approved' : 'rejected',
          approvedBy: user.id,
        })
        .where(eq(wasteRecords.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'journal_entry') {
      await db
        .update(journalEntries)
        .set({
          status: action === 'approve' ? 'posted' : action === 'reject' ? 'draft' : 'draft',
          approvedBy: action === 'approve' ? user.id : null,
          postedAt: action === 'approve' ? new Date() : null,
        })
        .where(eq(journalEntries.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'expense') {
      await db
        .update(expenseTransactions)
        .set({
          status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'draft',
          approvedBy: user.id,
          approvedAt: new Date(),
        })
        .where(eq(expenseTransactions.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'payroll_run') {
      await db
        .update(payrollRuns)
        .set({
          status: action === 'approve' ? 'approved' : action === 'reject' ? 'draft' : 'draft',
          approvedBy: action === 'approve' ? user.id : null,
        })
        .where(eq(payrollRuns.id, reqRow.entityId));
    } else if (reqRow.transactionType === 'marketing_campaign') {
      await db
        .update(marketingCampaigns)
        .set({
          status: action === 'approve' ? 'active' : action === 'reject' ? 'rejected' : 'draft',
          approvedBy: action === 'approve' ? user.id : null,
        })
        .where(eq(marketingCampaigns.id, reqRow.entityId));
    }

    await createNotification({
      userId: reqRow.requestedBy,
      outletId: reqRow.outletId,
      severity: action === 'approve' ? 'info' : 'warning',
      category: 'approval',
      title: `${reqRow.refNumber} ${nextStatus.toUpperCase()}`,
      message: `${reqRow.title} diputuskan oleh ${user.fullName}.`,
      refType: reqRow.transactionType,
      refId: reqRow.entityId,
    });

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: reqRow.outletId,
      action: `approval.${action}`,
      entity: 'approval_requests',
      entityId: id,
      newValue: { refNumber: reqRow.refNumber, nextStatus },
      reason: comment ?? null,
    });

    res.json({ request: updated });
  } catch (err) {
    console.error('POST /approvals/:id/decide error:', err);
    res.status(500).json({ error: 'Gagal memproses keputusan approval.' });
  }
});

router.put('/approval-workflows/:id', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { minAmount, approverRoleCode, slaHours, isActive } = req.body ?? {};
    const [existing] = await db.select().from(approvalWorkflows).where(eq(approvalWorkflows.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Aturan workflow tidak ditemukan.' });
      return;
    }
    const [updated] = await db
      .update(approvalWorkflows)
      .set({
        minAmount: minAmount !== undefined ? roundMoney(Math.max(0, toNum(minAmount))).toFixed(2) : existing.minAmount,
        approverRoleCode: approverRoleCode ? String(approverRoleCode).trim() : existing.approverRoleCode,
        slaHours: slaHours !== undefined ? Math.max(1, Math.min(720, Number(slaHours) || 24)) : existing.slaHours,
        isActive: typeof isActive === 'boolean' ? isActive : existing.isActive,
      })
      .where(eq(approvalWorkflows.id, id))
      .returning();
    res.json({ workflow: updated });
  } catch (err) {
    console.error('PUT /approval-workflows/:id error:', err);
    res.status(500).json({ error: 'Gagal memperbarui aturan approval.' });
  }
});

// ============================================================
// TASKS, NOTIFICATIONS & OPERATIONAL CHECKLISTS (P03)
// ============================================================

router.get('/tasks', async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db.select().from(tasks).orderBy(desc(tasks.createdAt)).limit(150);
    const visible = rows.filter((t) => !t.outletId || canAccessOutlet(user, t.outletId) || user.allOutlets);
    const userMap = await getUserNameMap();
    const outletMap = await getOutletNameMap();

    res.json({
      tasks: visible.map((t) => ({
        ...t,
        outletName: t.outletId ? (outletMap.get(t.outletId) ?? '-') : 'Semua Outlet',
        assignedToName: t.assignedTo ? (userMap.get(t.assignedTo) ?? '-') : 'Belum ditugaskan',
        createdByName: userMap.get(t.createdBy) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /tasks error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar tugas.' });
  }
});

router.post('/tasks', requirePermission('task.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { title, description, outletId, priority, assignedTo, dueDate } = req.body ?? {};
    if (!title || String(title).trim().length < 2) {
      res.status(400).json({ error: 'Judul tugas wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(tasks)
      .values({
        companyId,
        outletId: outletId ? Number(outletId) : null,
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        priority: ['low', 'medium', 'high', 'urgent'].includes(priority) ? priority : 'medium',
        status: 'open',
        assignedTo: assignedTo ? Number(assignedTo) : null,
        dueDate: dueDate ? String(dueDate) : null,
        createdBy: user.id,
      })
      .returning();

    if (created.assignedTo) {
      await createNotification({
        userId: created.assignedTo,
        outletId: created.outletId,
        severity: created.priority === 'urgent' ? 'urgent' : 'info',
        category: 'task',
        title: `Tugas Baru: ${created.title}`,
        message: created.description || 'Segera periksa daftar tugas operasional Anda.',
        refType: 'task',
        refId: created.id,
      });
    }

    res.status(201).json({ task: created });
  } catch (err) {
    console.error('POST /tasks error:', err);
    res.status(500).json({ error: 'Gagal membuat tugas.' });
  }
});

router.put('/tasks/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body ?? {};
    if (!['open', 'in_progress', 'done', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Status tugas tidak valid.' });
      return;
    }
    const [updated] = await db
      .update(tasks)
      .set({
        status,
        completedAt: status === 'done' ? new Date() : null,
      })
      .where(eq(tasks.id, id))
      .returning();
    res.json({ task: updated });
  } catch (err) {
    console.error('PUT /tasks/:id error:', err);
    res.status(500).json({ error: 'Gagal memperbarui status tugas.' });
  }
});

router.get('/notifications', async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(notifications)
      .orderBy(desc(notifications.createdAt))
      .limit(100);
    const visible = rows.filter((n) => !n.userId || n.userId === user.id || user.allOutlets);
    res.json({
      notifications: visible,
      unreadCount: visible.filter((n) => !n.isRead).length,
    });
  } catch (err) {
    console.error('GET /notifications error:', err);
    res.status(500).json({ error: 'Gagal memuat notifikasi.' });
  }
});

router.post('/notifications/read-all', async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.isRead, false));
    void user;
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /notifications/read-all error:', err);
    res.status(500).json({ error: 'Gagal menandai notifikasi.' });
  }
});

router.get('/checklists', async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const templates = await db
      .select()
      .from(checklistTemplates)
      .where(eq(checklistTemplates.isActive, true))
      .orderBy(checklistTemplates.category, checklistTemplates.name);
    const executions = await db
      .select()
      .from(checklistExecutions)
      .orderBy(desc(checklistExecutions.createdAt))
      .limit(100);
    const visibleExec = executions.filter((e) => canAccessOutlet(user, e.outletId));
    const tplMap = new Map(templates.map((t) => [t.id, t.name]));
    const userMap = await getUserNameMap();
    const outletMap = await getOutletNameMap();

    res.json({
      templates,
      executions: visibleExec.map((e) => ({
        ...e,
        templateName: tplMap.get(e.templateId) ?? '-',
        outletName: outletMap.get(e.outletId) ?? '-',
        executedByName: userMap.get(e.executedBy) ?? '-',
        verifiedByName: e.verifiedBy ? (userMap.get(e.verifiedBy) ?? '-') : null,
      })),
    });
  } catch (err) {
    console.error('GET /checklists error:', err);
    res.status(500).json({ error: 'Gagal memuat checklist operasional.' });
  }
});

router.post('/checklists/execute', requirePermission('checklist.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { templateId, outletId, resultsJson, issueNotes } = req.body ?? {};
    const targetOutletId = Number(outletId);
    if (!Number.isInteger(targetOutletId) || !canAccessOutlet(user, targetOutletId)) {
      res.status(403).json({ error: 'Outlet tidak valid atau di luar akses Anda.' });
      return;
    }
    if (!Array.isArray(resultsJson) || resultsJson.length === 0) {
      res.status(400).json({ error: 'Daftar pemeriksaan checklist wajib diisi.' });
      return;
    }
    const checkedCount = resultsJson.filter((r: { checked?: boolean }) => Boolean(r.checked)).length;
    const completionPct = roundMoney((checkedCount / resultsJson.length) * 100);
    const status = completionPct < 100 || (issueNotes && String(issueNotes).trim()) ? 'flagged' : 'submitted';

    const [created] = await db
      .insert(checklistExecutions)
      .values({
        templateId: Number(templateId),
        outletId: targetOutletId,
        executionDate: todayDateStr(),
        resultsJson,
        completionPct: completionPct.toFixed(2),
        status,
        issueNotes: issueNotes ? String(issueNotes).trim() : null,
        executedBy: user.id,
      })
      .returning();

    res.status(201).json({ execution: created });
  } catch (err) {
    console.error('POST /checklists/execute error:', err);
    res.status(500).json({ error: 'Gagal menyimpan hasil checklist.' });
  }
});

router.post('/checklists/:id/verify', requirePermission('checklist.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const [updated] = await db
      .update(checklistExecutions)
      .set({
        status: 'verified',
        verifiedBy: user.id,
        verifiedAt: new Date(),
      })
      .where(eq(checklistExecutions.id, id))
      .returning();
    res.json({ execution: updated });
  } catch (err) {
    console.error('POST /checklists/:id/verify error:', err);
    res.status(500).json({ error: 'Gagal memverifikasi checklist.' });
  }
});

// ============================================================
// INTEGRATED PHASE 2 DASHBOARD KPIs
// ============================================================

router.get('/ops-dashboard', requirePermission('dashboard.view'), async (_req, res) => {
  try {
    const today = todayDateStr();
    const soon14 = new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 10);
    const soon30 = new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10);

    const [
      supCount,
      prPending,
      poOpen,
      poTotals,
      invFlagged,
      trfTransit,
      prodActive,
      ncOpen,
      empActive,
      attToday,
      leavePending,
      appPending,
      taskOpen,
      notifUnread,
      checklistToday,
    ] = await Promise.all([
      db.select({ cnt: sql<number>`count(*)::int` }).from(suppliers).where(and(eq(suppliers.isActive, true), isNull(suppliers.deletedAt))),
      db.select({ cnt: sql<number>`count(*)::int` }).from(purchaseRequisitions).where(eq(purchaseRequisitions.status, 'pending_approval')),
      db.select({ cnt: sql<number>`count(*)::int` }).from(purchaseOrders).where(inArray(purchaseOrders.status, ['approved', 'sent', 'partially_received'])),
      db.select({ total: sql<string>`coalesce(sum(${purchaseOrders.grandTotal}), 0)::text` }).from(purchaseOrders).where(inArray(purchaseOrders.status, ['approved', 'sent', 'partially_received', 'fully_received', 'closed'])),
      db.select({ cnt: sql<number>`count(*)::int` }).from(supplierInvoices).where(eq(supplierInvoices.matchStatus, 'variance_flagged')),
      db.select({ cnt: sql<number>`count(*)::int` }).from(stockTransfers).where(eq(stockTransfers.status, 'in_transit')),
      db.select({ cnt: sql<number>`count(*)::int` }).from(productionOrders).where(inArray(productionOrders.status, ['planned', 'in_progress', 'qc_pending'])),
      db.select({ cnt: sql<number>`count(*)::int` }).from(nonConformances).where(inArray(nonConformances.status, ['open', 'in_progress'])),
      db.select({ cnt: sql<number>`count(*)::int` }).from(employees).where(and(eq(employees.status, 'active'), isNull(employees.deletedAt))),
      db.select({ cnt: sql<number>`count(*)::int` }).from(attendanceRecords).where(eq(attendanceRecords.attendanceDate, today)),
      db.select({ cnt: sql<number>`count(*)::int` }).from(leaveRequests).where(eq(leaveRequests.status, 'pending')),
      db.select({ cnt: sql<number>`count(*)::int` }).from(approvalRequests).where(eq(approvalRequests.status, 'pending')),
      db.select({ cnt: sql<number>`count(*)::int` }).from(tasks).where(inArray(tasks.status, ['open', 'in_progress'])),
      db.select({ cnt: sql<number>`count(*)::int` }).from(notifications).where(eq(notifications.isRead, false)),
      db.select({ cnt: sql<number>`count(*)::int`, avgPct: sql<string>`coalesce(avg(${checklistExecutions.completionPct}), 0)::text` }).from(checklistExecutions).where(eq(checklistExecutions.executionDate, today)),
    ]);

    const expBatches = await db
      .select()
      .from(inventoryBatches)
      .where(and(lte(inventoryBatches.expiryDate, soon14), eq(inventoryBatches.status, 'available')));
    const expiringCount = expBatches.filter((b) => toNum(b.remainingQty) > 0).length;

    const quarantineBatches = await db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(inventoryBatches)
      .where(eq(inventoryBatches.status, 'quarantine'));

    const allIngs = await db
      .select({ id: ingredients.id, minimumStock: ingredients.minimumStock, reorderPoint: ingredients.reorderPoint })
      .from(ingredients)
      .where(and(eq(ingredients.isActive, true), isNull(ingredients.deletedAt)));
    const whTotals = await db
      .select({ ingredientId: warehouseStockBalances.ingredientId, qty: sql<string>`coalesce(sum(${warehouseStockBalances.currentQty}), 0)::text` })
      .from(warehouseStockBalances)
      .groupBy(warehouseStockBalances.ingredientId);
    const qtyMap = new Map(whTotals.map((w) => [w.ingredientId, toNum(w.qty)]));
    const lowStockReorderCount = allIngs.filter((i) => {
      const th = toNum(i.reorderPoint) > 0 ? toNum(i.reorderPoint) : toNum(i.minimumStock);
      return (qtyMap.get(i.id) ?? 0) <= th;
    }).length;

    const empExpiring = await db
      .select()
      .from(employees)
      .where(and(lte(employees.contractEndDate, soon30), isNull(employees.deletedAt)));
    const contractsExpiringSoon = empExpiring.filter((e) => e.contractEndDate && e.contractEndDate >= today).length;

    res.json({
      procurement: {
        activeSuppliers: supCount[0]?.cnt ?? 0,
        pendingPr: prPending[0]?.cnt ?? 0,
        openPo: poOpen[0]?.cnt ?? 0,
        totalCommittedSpend: toNum(poTotals[0]?.total),
        flaggedInvoices: invFlagged[0]?.cnt ?? 0,
      },
      inventory: {
        lowStockReorderCount,
        expiringBatches14d: expiringCount,
        quarantineBatches: quarantineBatches[0]?.cnt ?? 0,
        inTransitTransfers: trfTransit[0]?.cnt ?? 0,
      },
      productionQc: {
        activeProductionOrders: prodActive[0]?.cnt ?? 0,
        openNonConformances: ncOpen[0]?.cnt ?? 0,
      },
      hrWorkforce: {
        activeEmployees: empActive[0]?.cnt ?? 0,
        presentToday: attToday[0]?.cnt ?? 0,
        pendingLeaves: leavePending[0]?.cnt ?? 0,
        contractsExpiringSoon,
      },
      operations: {
        pendingApprovals: appPending[0]?.cnt ?? 0,
        openTasks: taskOpen[0]?.cnt ?? 0,
        unreadNotifications: notifUnread[0]?.cnt ?? 0,
        checklistsToday: checklistToday[0]?.cnt ?? 0,
        checklistAvgPct: roundMoney(toNum(checklistToday[0]?.avgPct)),
      },
    });
  } catch (err) {
    console.error('GET /ops-dashboard error:', err);
    res.status(500).json({ error: 'Gagal memuat KPI operasional Phase 2.' });
  }
});

export default router;
