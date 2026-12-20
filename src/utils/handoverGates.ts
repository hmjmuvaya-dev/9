import { DISCOVERY_FIELDS } from '../data/discoveryData';
import { READINESS_CHECKLIST } from '../data/governanceData';
import type { AppState, ApprovalThresholds, BusinessScale } from '../types/bos';

export const F1_D30_REQUIRED_DISCOVERY_IDS = [
  'D01',
  'D03',
  'D04',
  'D05',
  'D07',
  'D08',
  'D09',
  'D12',
  'D13',
  'D14',
  'D15',
  'D16',
  'D18',
] as const;

export const DEFAULT_APPROVAL_THRESHOLDS: ApprovalThresholds = {
  refundOutletMgr: 250_000,
  refundAreaMgr: 1_000_000,
  poOutletMgr: 2_000_000,
  poOpsMgr: 10_000_000,
  poGm: 25_000_000,
  varianceGm: 2_000_000,
};

export const SCALE_LABELS: Record<BusinessScale, string> = {
  single: 'Single / Starter Outlet (1–2)',
  multi: 'Multi-Outlet Coffee Shop (3–10)',
  enterprise: 'Enterprise / Roastery / Franchise (>10)',
};

export interface BlueprintSnapshotAudit {
  sourceFile: string;
  exportDate: string;
  scaleLabel: string;
  discoveryFilled: number;
  discoveryTotal: number;
  anomalies: string[];
  needsValidationDeliverables: string[];
  inProgressDeliverables: string[];
  blockedDeliverables: string[];
  openAdrs: string[];
  signOffStatus: string;
}

export const REFERENCE_BLUEPRINT_AUDIT: BlueprintSnapshotAudit = {
  sourceFile: 'FnB-Coffee-BOS-Fase1-Blueprint-2026-12-19 (3).md',
  exportDate: '20 Desember 2026',
  scaleLabel: 'Multi-Outlet Coffee Shop',
  discoveryFilled: 0,
  discoveryTotal: 20,
  anomalies: [
    'D14 (Sistem Operasional Saat Ini) bernilai [BELUM TERSEDIA] tetapi berlabel [FAKTA] — koreksi otomatis aktif saat ekspor.',
  ],
  needsValidationDeliverables: [
    'F1-D02',
    'F1-D05',
    'F1-D08',
    'F1-D12',
    'F1-D13',
    'F1-D24',
    'F1-D26',
    'F1-D27',
  ],
  inProgressDeliverables: ['F1-D22', 'F1-D29'],
  blockedDeliverables: ['F1-D30'],
  openAdrs: ['ADR-004 (Proposed)', 'ADR-005 (Needs Review)'],
  signOffStatus: '[BELUM DITANDATANGANI]',
};

export function formatIdr(value: number): string {
  const safe = Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function getEffectiveThresholds(state: AppState): ApprovalThresholds {
  return {
    ...DEFAULT_APPROVAL_THRESHOLDS,
    ...(state.approvalThresholds || {}),
  };
}

export interface HandoverGateEvaluation {
  requiredFilledIds: string[];
  requiredMissingIds: string[];
  requiredMissingLabels: { id: string; label: string }[];
  discoveryGatePassed: boolean;
  scaleGatePassed: boolean;
  thresholdsGatePassed: boolean;
  signOffGatePassed: boolean;
  readinessCompletedCount: number;
  readinessTotalCount: number;
  readinessBlockedCount: number;
  readinessNeedsValidationCount: number;
  allGatesPassed: boolean;
  effectiveF1D30Status: 'Blocked' | 'Completed';
}

export function evaluateHandoverGates(state: AppState): HandoverGateEvaluation {
  const requiredFilledIds: string[] = [];
  const requiredMissingIds: string[] = [];
  const requiredMissingLabels: { id: string; label: string }[] = [];

  for (const id of F1_D30_REQUIRED_DISCOVERY_IDS) {
    const val = (state.discoveryFields[id]?.value || '').trim();
    if (val.length > 0) {
      requiredFilledIds.push(id);
    } else {
      requiredMissingIds.push(id);
      const field = DISCOVERY_FIELDS.find((f) => f.id === id);
      requiredMissingLabels.push({ id, label: field?.label || id });
    }
  }

  const discoveryGatePassed = requiredMissingIds.length === 0;
  const scaleGatePassed = Boolean(state.scaleConfirmed);
  const thresholdsGatePassed = Boolean(state.approvalThresholdsConfirmed);
  const signOffGatePassed =
    Boolean(state.mvpBudgetEvaluated) &&
    state.approvalSignOffName.trim().length > 0 &&
    state.approvalSignOffDate.trim().length > 0;

  let readinessCompletedCount = 0;
  let readinessBlockedCount = 0;
  let readinessNeedsValidationCount = 0;

  for (const item of READINESS_CHECKLIST) {
    const st = state.readinessStatuses[item.id] || item.defaultStatus;
    if (st === 'Completed') readinessCompletedCount += 1;
    if (st === 'Blocked') readinessBlockedCount += 1;
    if (st === 'Needs Validation') readinessNeedsValidationCount += 1;
  }

  const allGatesPassed =
    discoveryGatePassed &&
    scaleGatePassed &&
    thresholdsGatePassed &&
    signOffGatePassed &&
    readinessCompletedCount === READINESS_CHECKLIST.length;

  return {
    requiredFilledIds,
    requiredMissingIds,
    requiredMissingLabels,
    discoveryGatePassed,
    scaleGatePassed,
    thresholdsGatePassed,
    signOffGatePassed,
    readinessCompletedCount,
    readinessTotalCount: READINESS_CHECKLIST.length,
    readinessBlockedCount,
    readinessNeedsValidationCount,
    allGatesPassed,
    effectiveF1D30Status: allGatesPassed ? 'Completed' : 'Blocked',
  };
}
