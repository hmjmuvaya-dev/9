import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  approvalActions,
  approvalRequests,
  approvalWorkflows,
  companies,
  notifications,
  outlets,
  users,
  warehouses,
} from '../db/schema.ts';
import { toNum } from './costing.ts';

export async function getDefaultCompanyId(): Promise<number> {
  const [company] = await db.select({ id: companies.id }).from(companies).limit(1);
  if (!company) {
    throw new Error('Data perusahaan belum tersedia.');
  }
  return company.id;
}

export function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function generateDocNumber(prefix: string): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export async function resolveOutletWarehouseId(outletId: number): Promise<number | null> {
  const [wh] = await db
    .select({ id: warehouses.id })
    .from(warehouses)
    .where(and(eq(warehouses.outletId, outletId), eq(warehouses.isActive, true)))
    .limit(1);
  if (wh) return wh.id;
  const [central] = await db
    .select({ id: warehouses.id })
    .from(warehouses)
    .where(and(eq(warehouses.type, 'central'), eq(warehouses.isActive, true)))
    .limit(1);
  return central?.id ?? null;
}

export async function getApplicableWorkflow(
  transactionType: string,
  amount: number
) {
  const rows = await db
    .select()
    .from(approvalWorkflows)
    .where(
      and(
        eq(approvalWorkflows.transactionType, transactionType),
        eq(approvalWorkflows.isActive, true)
      )
    )
    .orderBy(desc(approvalWorkflows.minAmount));

  const matched = rows.find((w) => amount >= toNum(w.minAmount));
  return matched ?? null;
}

export async function createNotification(input: {
  userId?: number | null;
  outletId?: number | null;
  severity?: 'info' | 'warning' | 'urgent';
  category: string;
  title: string;
  message: string;
  refType?: string | null;
  refId?: string | number | null;
}) {
  try {
    await db.insert(notifications).values({
      userId: input.userId ?? null,
      outletId: input.outletId ?? null,
      severity: input.severity ?? 'info',
      category: input.category,
      title: input.title,
      message: input.message,
      refType: input.refType ?? null,
      refId: input.refId != null ? String(input.refId) : null,
      isRead: false,
    });
  } catch (err) {
    console.error('Notification insert failed:', err);
  }
}

export async function createApprovalRequestForEntity(input: {
  transactionType: string;
  entityId: number;
  refNumber: string;
  title: string;
  amount: number;
  outletId?: number | null;
  requestedBy: number;
  fallbackRoleCode?: string;
}) {
  const companyId = await getDefaultCompanyId();
  const wf = await getApplicableWorkflow(input.transactionType, input.amount);
  const requiredRoleCode = wf?.approverRoleCode ?? input.fallbackRoleCode ?? 'owner';
  const slaHours = wf?.slaHours ?? 24;
  const slaDueAt = new Date(Date.now() + slaHours * 3600 * 1000);

  // If a pending request already exists for this entity, reuse it
  const [existing] = await db
    .select()
    .from(approvalRequests)
    .where(
      and(
        eq(approvalRequests.transactionType, input.transactionType),
        eq(approvalRequests.entityId, input.entityId),
        eq(approvalRequests.status, 'pending')
      )
    );
  if (existing) return existing;

  const [reqRow] = await db
    .insert(approvalRequests)
    .values({
      companyId,
      outletId: input.outletId ?? null,
      transactionType: input.transactionType,
      entityId: input.entityId,
      refNumber: input.refNumber,
      title: input.title,
      amount: input.amount.toFixed(2),
      requiredRoleCode,
      status: 'pending',
      requestedBy: input.requestedBy,
      slaDueAt,
    })
    .returning();

  await db.insert(approvalActions).values({
    requestId: reqRow.id,
    action: 'comment',
    actorId: input.requestedBy,
    comment: `Diajukan untuk persetujuan (${requiredRoleCode}).`,
  });

  await createNotification({
    outletId: input.outletId ?? null,
    severity: input.amount >= 5000000 ? 'urgent' : 'warning',
    category: 'approval',
    title: `Persetujuan diperlukan: ${input.refNumber}`,
    message: `${input.title} menunggu tinjauan (${requiredRoleCode}).`,
    refType: input.transactionType,
    refId: input.entityId,
  });

  return reqRow;
}

export async function getOutletNameMap(): Promise<Map<number, string>> {
  const rows = await db.select({ id: outlets.id, name: outlets.name }).from(outlets);
  return new Map(rows.map((r) => [r.id, r.name]));
}

export async function getUserNameMap(): Promise<Map<number, string>> {
  const rows = await db.select({ id: users.id, fullName: users.fullName }).from(users);
  return new Map(rows.map((r) => [r.id, r.fullName]));
}
