import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq, inArray, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import {
  loginHistory,
  outlets,
  permissions,
  rolePermissions,
  roles,
  userOutlets,
  users,
} from '../db/schema.ts';
import { ensureSeeded } from '../server/bootstrap.ts';
import { ALL_OUTLET_ROLES, type PermissionCode } from '../server/permissions.ts';

export interface AppUserContext {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  roleId: number;
  roleCode: string;
  roleName: string;
  roleLevel: number;
  permissions: Set<string>;
  outletIds: number[];
  allOutlets: boolean;
}

export interface AuthRequest extends Request {
  appUser?: AppUserContext;
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !pin) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(pin, salt, 32);
  const stored = Buffer.from(hexHash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

const LOCAL_OWNER_UID = 'local-owner';
const LOCAL_OWNER_EMAIL = 'owner@local.bos';
const LOCAL_TOKEN_PREFIX = 'local.';
const LOCAL_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

const passcodeAttempts = new Map<string, { count: number; resetAt: number }>();
const PASSCODE_WINDOW_MS = 15 * 60 * 1000;
const PASSCODE_MAX_ATTEMPTS = 10;

function getSessionSecret(): string {
  const configured = process.env['SESSION_SECRET']?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SESSION_SECRET;
}

export function isPasscodeRequired(): boolean {
  return Boolean(process.env['OWNER_ACCESS_CODE']?.trim());
}

function safeEqualText(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function checkPasscodeRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = passcodeAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    passcodeAttempts.set(ip, { count: 0, resetAt: now + PASSCODE_WINDOW_MS });
    return true;
  }
  return entry.count < PASSCODE_MAX_ATTEMPTS;
}

function recordPasscodeFailure(ip: string): void {
  const now = Date.now();
  const entry = passcodeAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    passcodeAttempts.set(ip, { count: 1, resetAt: now + PASSCODE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function issueLocalSessionToken(uid: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, exp: Date.now() + LOCAL_SESSION_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const signingInput = `${LOCAL_TOKEN_PREFIX}${payload}`;
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${sig}`;
}

export function verifyLocalSessionToken(token: string): string | null {
  if (!token.startsWith(LOCAL_TOKEN_PREFIX)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [prefix, payloadB64, sigB64] = parts;
  if (prefix !== 'local' || !payloadB64 || !sigB64) return null;

  const signingInput = `${LOCAL_TOKEN_PREFIX}${payloadB64}`;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(signingInput)
    .digest('base64url');
  if (!safeEqualText(sigB64, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      uid?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.uid !== 'string' ||
      parsed.uid.length === 0 ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

async function buildUserContext(dbUser: typeof users.$inferSelect): Promise<AppUserContext> {
  if (!dbUser.isActive || dbUser.deletedAt) {
    throw new Error('ACCOUNT_DISABLED');
  }

  const [roleRow] = await db.select().from(roles).where(eq(roles.id, dbUser.roleId));
  if (!roleRow) {
    throw new Error('Peran pengguna tidak valid.');
  }

  const permRows = await db
    .select({ code: permissions.code })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, roleRow.id));

  const allOutlets = ALL_OUTLET_ROLES.has(roleRow.code);
  let outletIds: number[] = [];
  if (allOutlets) {
    const allOutletRows = await db.select({ id: outlets.id }).from(outlets);
    outletIds = allOutletRows.map((o) => o.id);
  } else {
    const assigned = await db
      .select({ outletId: userOutlets.outletId })
      .from(userOutlets)
      .where(eq(userOutlets.userId, dbUser.id));
    outletIds = assigned.map((a) => a.outletId);
  }

  return {
    id: dbUser.id,
    uid: dbUser.uid,
    email: dbUser.email,
    fullName: dbUser.fullName,
    roleId: roleRow.id,
    roleCode: roleRow.code,
    roleName: roleRow.name,
    roleLevel: roleRow.level,
    permissions: new Set(permRows.map((p) => p.code)),
    outletIds,
    allOutlets,
  };
}

async function resolveLocalOwnerContext(recordLogin: boolean): Promise<AppUserContext> {
  await ensureSeeded();

  const [existing] = await db.select().from(users).where(eq(users.uid, LOCAL_OWNER_UID));
  let dbUser = existing;

  if (!dbUser) {
    const [ownerRole] = await db.select().from(roles).where(eq(roles.code, 'owner'));
    if (!ownerRole) {
      throw new Error('Role owner belum tersedia.');
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: LOCAL_OWNER_UID,
        email: LOCAL_OWNER_EMAIL,
        fullName: 'Pemilik (Akses Langsung)',
        roleId: ownerRole.id,
        isActive: true,
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { lastLoginAt: new Date(), updatedAt: new Date() },
      })
      .returning();
    dbUser = created;

    const activeOutlets = await db.select({ id: outlets.id }).from(outlets).limit(1);
    if (activeOutlets[0]) {
      await db
        .insert(userOutlets)
        .values({
          userId: dbUser.id,
          outletId: activeOutlets[0].id,
          isPrimary: true,
        })
        .onConflictDoNothing();
    }

    if (recordLogin) {
      await db.insert(loginHistory).values({
        userId: dbUser.id,
        email: dbUser.email,
        action: 'local_session',
      });
    }
  } else if (recordLogin) {
    await db
      .update(users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, dbUser.id));
  }

  return buildUserContext(dbUser);
}

export async function resolveUserByUid(uid: string): Promise<AppUserContext> {
  await ensureSeeded();
  const [dbUser] = await db.select().from(users).where(eq(users.uid, uid));
  if (!dbUser) {
    throw new Error('USER_NOT_FOUND');
  }
  return buildUserContext(dbUser);
}

async function resolveUserContext(uid: string, email: string, displayName?: string): Promise<AppUserContext> {
  await ensureSeeded();

  const existingRows = await db.select().from(users).where(eq(users.uid, uid));
  let dbUser = existingRows[0];

  if (!dbUser) {
    // Check if an account with this email already exists (e.g., pre-created)
    const byEmail = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (byEmail[0]) {
      const [updated] = await db
        .update(users)
        .set({ uid, lastLoginAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, byEmail[0].id))
        .returning();
      dbUser = updated;
    } else {
      // First user becomes Owner; subsequent self-signups default to Cashier (least privilege)
      const [{ cnt }] = await db
        .select({ cnt: sql<number>`count(*)::int` })
        .from(users);
      const targetRoleCode = cnt === 0 ? 'owner' : 'cashier';
      const [roleRow] = await db.select().from(roles).where(eq(roles.code, targetRoleCode));
      if (!roleRow) {
        throw new Error('Role default belum tersedia.');
      }

      const safeName = (displayName || email.split('@')[0] || 'Pengguna Baru').slice(0, 120);
      const [created] = await db
        .insert(users)
        .values({
          uid,
          email: email.toLowerCase(),
          fullName: safeName,
          roleId: roleRow.id,
          isActive: true,
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { lastLoginAt: new Date(), updatedAt: new Date() },
        })
        .returning();
      dbUser = created;

      // Assign pilot outlet automatically on first login
      const activeOutlets = await db.select({ id: outlets.id }).from(outlets).limit(1);
      if (activeOutlets[0]) {
        await db
          .insert(userOutlets)
          .values({
            userId: dbUser.id,
            outletId: activeOutlets[0].id,
            isPrimary: true,
          })
          .onConflictDoNothing();
      }

      await db.insert(loginHistory).values({
        userId: dbUser.id,
        email: dbUser.email,
        action: 'login',
      });
    }
  }

  return buildUserContext(dbUser);
}

export async function createLocalSessionHandler(req: Request, res: Response): Promise<void> {
  try {
    const requiredPasscode = process.env['OWNER_ACCESS_CODE']?.trim() || '';
    if (requiredPasscode) {
      const ip = req.ip || 'unknown';
      if (!checkPasscodeRateLimit(ip)) {
        res.status(429).json({ error: 'Terlalu banyak percobaan kode akses. Coba lagi beberapa menit.' });
        return;
      }
      const supplied = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (!supplied || !safeEqualText(supplied, requiredPasscode)) {
        recordPasscodeFailure(ip);
        res.status(401).json({ error: 'Kode akses tidak sesuai.' });
        return;
      }
      passcodeAttempts.delete(ip);
    }

    const appUser = await resolveLocalOwnerContext(true);
    const token = issueLocalSessionToken(appUser.uid);

    res.json({
      token,
      expiresInMs: LOCAL_SESSION_TTL_MS,
      user: {
        id: appUser.id,
        uid: appUser.uid,
        email: appUser.email,
        fullName: appUser.fullName,
        roleCode: appUser.roleCode,
        roleName: appUser.roleName,
        roleLevel: appUser.roleLevel,
        permissions: Array.from(appUser.permissions),
        allOutlets: appUser.allOutlets,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'ACCOUNT_DISABLED') {
      res.status(403).json({ error: 'Akun lokal sedang dinonaktifkan.' });
      return;
    }
    console.error('Local session creation failed:', error);
    res.status(500).json({ error: 'Gagal memulai sesi ruang kerja.' });
  }
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Akses ditolak: token autentikasi tidak ditemukan.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Akses ditolak: token kosong.' });
    return;
  }

  try {
    if (token.startsWith(LOCAL_TOKEN_PREFIX)) {
      const localUid = verifyLocalSessionToken(token);
      if (!localUid) {
        res.status(401).json({ error: 'Sesi lokal tidak valid atau telah berakhir. Silakan muat ulang.' });
        return;
      }
      const appUser = await resolveUserByUid(localUid);
      req.appUser = appUser;
      next();
      return;
    }

    // Reject obviously malformed non-JWT bearer strings before invoking Firebase Admin
    if (token.split('.').length !== 3) {
      res.status(401).json({ error: 'Format token autentikasi tidak valid.' });
      return;
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email ?? '';
    if (!email) {
      res.status(401).json({ error: 'Akun Google tidak menyertakan alamat email.' });
      return;
    }
    const appUser = await resolveUserContext(decoded.uid, email, decoded.name);
    req.appUser = appUser;
    next();
  } catch (error) {
    if (error instanceof Error && error.message === 'ACCOUNT_DISABLED') {
      res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan. Hubungi administrator.' });
      return;
    }
    if (error instanceof Error && error.message === 'USER_NOT_FOUND') {
      res.status(401).json({ error: 'Sesi pengguna tidak ditemukan. Silakan muat ulang.' });
      return;
    }
    res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
  }
}

export function requirePermission(...required: PermissionCode[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const user = req.appUser;
    if (!user) {
      res.status(401).json({ error: 'Belum terautentikasi.' });
      return;
    }
    const allowed = required.every((perm) => user.permissions.has(perm));
    if (!allowed) {
      res.status(403).json({ error: 'Anda tidak memiliki izin untuk melakukan tindakan ini.' });
      return;
    }
    next();
  };
}

export function canAccessOutlet(user: AppUserContext, outletId: number): boolean {
  if (user.allOutlets) return true;
  return user.outletIds.includes(outletId);
}

export async function verifySupervisorPin(
  outletId: number,
  pin: string,
  requiredPermission: PermissionCode
): Promise<{ id: number; fullName: string } | null> {
  if (!pin || pin.trim().length < 4) return null;

  const eligibleRoles = await db
    .select({ roleId: rolePermissions.roleId })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(permissions.code, requiredPermission));
  if (eligibleRoles.length === 0) return null;

  const roleIds = eligibleRoles.map((r) => r.roleId);
  const candidates = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      approvalPinHash: users.approvalPinHash,
      roleCode: roles.code,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(inArray(users.roleId, roleIds));

  for (const c of candidates) {
    if (!c.approvalPinHash) continue;
    if (!verifyPin(pin.trim(), c.approvalPinHash)) continue;
    if (ALL_OUTLET_ROLES.has(c.roleCode)) {
      return { id: c.id, fullName: c.fullName };
    }
    const assigned = await db
      .select({ outletId: userOutlets.outletId })
      .from(userOutlets)
      .where(eq(userOutlets.userId, c.id));
    if (assigned.some((a) => a.outletId === outletId)) {
      return { id: c.id, fullName: c.fullName };
    }
  }
  return null;
}
