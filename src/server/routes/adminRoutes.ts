import { Router } from 'express';
import { desc, eq, inArray, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  auditLogs,
  companies,
  loginHistory,
  outlets,
  permissions,
  rolePermissions,
  roles,
  syncConflicts,
  userOutlets,
  users,
} from '../../db/schema.ts';
import {
  canAccessOutlet,
  hashPin,
  requirePermission,
  type AuthRequest,
} from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import { roundMoney } from '../costing.ts';

const router = Router();

function safeError(res: { status: (c: number) => { json: (b: unknown) => void } }, label: string, err: unknown) {
  console.error(label, err);
  res.status(500).json({ error: 'Terjadi kesalahan sistem saat memproses permintaan.' });
}

// Current authenticated user profile, permissions & accessible outlets
router.get('/me', async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const [company] = await db.select().from(companies).limit(1);
    const outletRows = u.allOutlets
      ? await db.select().from(outlets).where(isNull(outlets.deletedAt))
      : u.outletIds.length > 0
        ? await db.select().from(outlets).where(inArray(outlets.id, u.outletIds))
        : [];
    const [dbUser] = await db
      .select({ hasPin: users.approvalPinHash })
      .from(users)
      .where(eq(users.id, u.id));

    res.json({
      user: {
        id: u.id,
        uid: u.uid,
        email: u.email,
        fullName: u.fullName,
        roleCode: u.roleCode,
        roleName: u.roleName,
        roleLevel: u.roleLevel,
        permissions: Array.from(u.permissions),
        allOutlets: u.allOutlets,
        hasApprovalPin: Boolean(dbUser?.hasPin),
      },
      company: company || null,
      outlets: outletRows.filter((o) => !o.deletedAt),
    });
  } catch (err) {
    safeError(res, 'GET /me error:', err);
  }
});

// Update own approval PIN (for void/refund/discount overrides)
router.put('/me/pin', async (req: AuthRequest, res) => {
  const schema = z.object({
    pin: z.string().regex(/^\d{4,8}$/, 'PIN harus terdiri dari 4–8 digit angka.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'PIN tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    await db
      .update(users)
      .set({ approvalPinHash: hashPin(parsed.data.pin), updatedAt: new Date() })
      .where(eq(users.id, u.id));
    await logAudit({
      userId: u.id,
      userEmail: u.email,
      action: 'update_approval_pin',
      entity: 'user',
      entityId: u.id,
      ipAddress: req.ip,
    });
    res.json({ ok: true });
  } catch (err) {
    safeError(res, 'PUT /me/pin error:', err);
  }
});

// Company settings
router.put('/company', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    name: z.string().min(2).max(150),
    legalName: z.string().max(200).optional().nullable(),
    npwp: z.string().max(50).optional().nullable(),
    phone: z.string().max(40).optional().nullable(),
    email: z.string().max(120).optional().nullable(),
    address: z.string().max(300).optional().nullable(),
    timezone: z.string().min(3).max(60).optional(),
    taxIncluded: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data perusahaan tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [existing] = await db.select().from(companies).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Data perusahaan belum ditemukan.' });
      return;
    }
    const [updated] = await db
      .update(companies)
      .set({
        name: parsed.data.name,
        legalName: parsed.data.legalName ?? existing.legalName,
        npwp: parsed.data.npwp ?? existing.npwp,
        phone: parsed.data.phone ?? existing.phone,
        email: parsed.data.email ?? existing.email,
        address: parsed.data.address ?? existing.address,
        timezone: parsed.data.timezone ?? existing.timezone,
        taxIncluded: parsed.data.taxIncluded ?? existing.taxIncluded,
        updatedAt: new Date(),
      })
      .where(eq(companies.id, existing.id))
      .returning();

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      action: 'update_company',
      entity: 'company',
      entityId: existing.id,
      previousValue: existing,
      newValue: updated,
      ipAddress: req.ip,
    });
    res.json({ company: updated });
  } catch (err) {
    safeError(res, 'PUT /company error:', err);
  }
});

// Outlets list / create / update
router.get('/outlets', async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const rows = u.allOutlets
      ? await db.select().from(outlets).where(isNull(outlets.deletedAt))
      : u.outletIds.length > 0
        ? await db.select().from(outlets).where(inArray(outlets.id, u.outletIds))
        : [];
    res.json({ outlets: rows.filter((o) => !o.deletedAt) });
  } catch (err) {
    safeError(res, 'GET /outlets error:', err);
  }
});

router.post('/outlets', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    code: z.string().min(2).max(20),
    name: z.string().min(2).max(120),
    address: z.string().max(300).optional(),
    city: z.string().max(80).optional(),
    phone: z.string().max(40).optional(),
    openingHours: z.string().max(80).optional(),
    taxRatePercent: z.number().min(0).max(25).optional(),
    openingCashDefault: z.number().min(0).optional(),
    maxCashierDiscountPct: z.number().min(0).max(100).optional(),
    receiptHeader: z.string().max(200).optional(),
    receiptFooter: z.string().max(200).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data outlet tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [company] = await db.select().from(companies).limit(1);
    const [created] = await db
      .insert(outlets)
      .values({
        companyId: company.id,
        code: parsed.data.code.toUpperCase().trim(),
        name: parsed.data.name.trim(),
        address: parsed.data.address ?? null,
        city: parsed.data.city ?? null,
        phone: parsed.data.phone ?? null,
        openingHours: parsed.data.openingHours || '07:00 - 22:00',
        taxRatePercent: (parsed.data.taxRatePercent ?? 10).toFixed(2),
        openingCashDefault: roundMoney(parsed.data.openingCashDefault ?? 500000).toFixed(2),
        maxCashierDiscountPct: (parsed.data.maxCashierDiscountPct ?? 10).toFixed(2),
        receiptHeader: parsed.data.receiptHeader ?? parsed.data.name.trim(),
        receiptFooter: parsed.data.receiptFooter ?? 'Terima kasih atas kunjungan Anda!',
        createdBy: u.id,
        updatedBy: u.id,
      })
      .returning();

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: created.id,
      action: 'create_outlet',
      entity: 'outlet',
      entityId: created.id,
      newValue: created,
      ipAddress: req.ip,
    });
    res.status(201).json({ outlet: created });
  } catch (err) {
    safeError(res, 'POST /outlets error:', err);
  }
});

router.put('/outlets/:id', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  const outletId = Number(req.params.id);
  if (!Number.isInteger(outletId) || outletId <= 0) {
    res.status(400).json({ error: 'ID outlet tidak valid.' });
    return;
  }
  const u = req.appUser!;
  if (!canAccessOutlet(u, outletId)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  const schema = z.object({
    name: z.string().min(2).max(120).optional(),
    address: z.string().max(300).optional().nullable(),
    city: z.string().max(80).optional().nullable(),
    phone: z.string().max(40).optional().nullable(),
    openingHours: z.string().max(80).optional(),
    taxRatePercent: z.number().min(0).max(25).optional(),
    serviceChargePercent: z.number().min(0).max(25).optional(),
    openingCashDefault: z.number().min(0).optional(),
    maxCashierDiscountPct: z.number().min(0).max(100).optional(),
    receiptHeader: z.string().max(200).optional().nullable(),
    receiptFooter: z.string().max(200).optional().nullable(),
    status: z.enum(['active', 'inactive', 'maintenance']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Perubahan outlet tidak valid.' });
    return;
  }
  try {
    const [existing] = await db.select().from(outlets).where(eq(outlets.id, outletId));
    if (!existing) {
      res.status(404).json({ error: 'Outlet tidak ditemukan.' });
      return;
    }
    const d = parsed.data;
    const [updated] = await db
      .update(outlets)
      .set({
        name: d.name ?? existing.name,
        address: d.address !== undefined ? d.address : existing.address,
        city: d.city !== undefined ? d.city : existing.city,
        phone: d.phone !== undefined ? d.phone : existing.phone,
        openingHours: d.openingHours ?? existing.openingHours,
        taxRatePercent: d.taxRatePercent !== undefined ? d.taxRatePercent.toFixed(2) : existing.taxRatePercent,
        serviceChargePercent: d.serviceChargePercent !== undefined ? d.serviceChargePercent.toFixed(2) : existing.serviceChargePercent,
        openingCashDefault: d.openingCashDefault !== undefined ? roundMoney(d.openingCashDefault).toFixed(2) : existing.openingCashDefault,
        maxCashierDiscountPct: d.maxCashierDiscountPct !== undefined ? d.maxCashierDiscountPct.toFixed(2) : existing.maxCashierDiscountPct,
        receiptHeader: d.receiptHeader !== undefined ? d.receiptHeader : existing.receiptHeader,
        receiptFooter: d.receiptFooter !== undefined ? d.receiptFooter : existing.receiptFooter,
        status: d.status ?? existing.status,
        updatedBy: u.id,
        updatedAt: new Date(),
      })
      .where(eq(outlets.id, outletId))
      .returning();

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId,
      action: 'update_outlet',
      entity: 'outlet',
      entityId: outletId,
      previousValue: existing,
      newValue: updated,
      ipAddress: req.ip,
    });
    res.json({ outlet: updated });
  } catch (err) {
    safeError(res, 'PUT /outlets/:id error:', err);
  }
});

// Roles & permissions
router.get('/roles', requirePermission('user.manage'), async (_req, res) => {
  try {
    const roleRows = await db.select().from(roles);
    const permRows = await db.select().from(permissions);
    const rpRows = await db.select().from(rolePermissions);

    const mapped = roleRows.map((r) => ({
      ...r,
      permissions: rpRows
        .filter((rp) => rp.roleId === r.id)
        .map((rp) => permRows.find((p) => p.id === rp.permissionId)?.code)
        .filter(Boolean),
    }));

    res.json({ roles: mapped, permissions: permRows });
  } catch (err) {
    safeError(res, 'GET /roles error:', err);
  }
});

// User management
router.get('/users', requirePermission('user.manage'), async (_req, res) => {
  try {
    const userRows = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        employeeCode: users.employeeCode,
        phone: users.phone,
        roleId: users.roleId,
        roleCode: roles.code,
        roleName: roles.name,
        isActive: users.isActive,
        lastLoginAt: users.lastLoginAt,
        hasPin: users.approvalPinHash,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(isNull(users.deletedAt));

    const assignments = await db.select().from(userOutlets);
    const result = userRows.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      employeeCode: u.employeeCode,
      phone: u.phone,
      roleId: u.roleId,
      roleCode: u.roleCode,
      roleName: u.roleName,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      hasApprovalPin: Boolean(u.hasPin),
      outletIds: assignments.filter((a) => a.userId === u.id).map((a) => a.outletId),
    }));

    res.json({ users: result });
  } catch (err) {
    safeError(res, 'GET /users error:', err);
  }
});

router.put('/users/:id', requirePermission('user.manage'), async (req: AuthRequest, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(400).json({ error: 'ID pengguna tidak valid.' });
    return;
  }
  const schema = z.object({
    fullName: z.string().min(2).max(120).optional(),
    roleId: z.number().int().positive().optional(),
    isActive: z.boolean().optional(),
    outletIds: z.array(z.number().int().positive()).optional(),
    approvalPin: z.string().regex(/^\d{4,8}$/).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Perubahan pengguna tidak valid.' });
    return;
  }
  try {
    const actor = req.appUser!;
    const [existing] = await db.select().from(users).where(eq(users.id, userId));
    if (!existing) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }

    const d = parsed.data;
    const [updated] = await db
      .update(users)
      .set({
        fullName: d.fullName ?? existing.fullName,
        roleId: d.roleId ?? existing.roleId,
        isActive: d.isActive !== undefined ? d.isActive : existing.isActive,
        approvalPinHash: d.approvalPin ? hashPin(d.approvalPin) : existing.approvalPinHash,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (d.outletIds) {
      await db.delete(userOutlets).where(eq(userOutlets.userId, userId));
      for (let i = 0; i < d.outletIds.length; i++) {
        await db
          .insert(userOutlets)
          .values({ userId, outletId: d.outletIds[i], isPrimary: i === 0 })
          .onConflictDoNothing();
      }
    }

    await logAudit({
      userId: actor.id,
      userEmail: actor.email,
      action: 'update_user',
      entity: 'user',
      entityId: userId,
      previousValue: { roleId: existing.roleId, isActive: existing.isActive },
      newValue: { roleId: updated.roleId, isActive: updated.isActive, outletIds: d.outletIds },
      ipAddress: req.ip,
    });

    res.json({ ok: true });
  } catch (err) {
    safeError(res, 'PUT /users/:id error:', err);
  }
});

// Audit logs & login history
router.get('/audit-logs', requirePermission('audit.view'), async (req: AuthRequest, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 300);
    const logs = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
    const logins = await db
      .select()
      .from(loginHistory)
      .orderBy(desc(loginHistory.createdAt))
      .limit(50);
    res.json({ auditLogs: logs, loginHistory: logins });
  } catch (err) {
    safeError(res, 'GET /audit-logs error:', err);
  }
});

// Offline sync conflicts
router.get('/sync-conflicts', requirePermission('audit.view'), async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(syncConflicts)
      .orderBy(desc(syncConflicts.createdAt))
      .limit(100);
    res.json({ conflicts: rows });
  } catch (err) {
    safeError(res, 'GET /sync-conflicts error:', err);
  }
});

router.post('/sync-conflicts/:id/resolve', requirePermission('audit.view'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID konflik tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    await db
      .update(syncConflicts)
      .set({ status: 'resolved', resolvedBy: u.id, resolvedAt: new Date() })
      .where(eq(syncConflicts.id, id));
    await logAudit({
      userId: u.id,
      userEmail: u.email,
      action: 'resolve_sync_conflict',
      entity: 'sync_conflict',
      entityId: id,
      ipAddress: req.ip,
    });
    res.json({ ok: true });
  } catch (err) {
    safeError(res, 'POST /sync-conflicts/:id/resolve error:', err);
  }
});

export default router;
