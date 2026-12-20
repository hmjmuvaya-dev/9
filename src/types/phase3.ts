import type { DeliverableStatus, RiskLevel } from './bos';
import type { CapabilityTier } from './phase2';

export interface Phase3ReadinessItem {
  id: string;
  capability: string;
  sourcePhase: string;
  evidenceRequired: string;
  defaultVerified: boolean;
}

export interface Phase3GapItem {
  id: string;
  domain: string;
  description: string;
  businessImpact: string;
  riskLevel: RiskLevel;
  recommendedAction: string;
  owner: string;
  targetResolution: string;
  defaultStatus: 'Open' | 'In Progress' | 'Resolved';
}

export interface Phase3ModuleSpec {
  id: string;
  refCodes: string;
  name: string;
  shortName: string;
  domain: string;
  tier: CapabilityTier;
  purpose: string;
  objectives: string[];
  problemsSolved: string[];
  scope: string[];
  stakeholders: string;
  userRoles: string;
  orgResponsibility: string;
  coreFunctionalities: string[];
  businessProcesses: string[];
  endToEndWorkflow: string;
  businessRules: string[];
  dataRequirements: string;
  input: string;
  output: string;
  kpi: string[];
  reporting: string[];
  approvalRequirements: string;
  internalControl: string[];
  auditTrail: string;
  exceptionHandling: string;
  riskAndMitigation: string;
  integrationPoints: string[];
  digitalRequirements: string;
  dependencies: string;
  priority: 'P0 - Fondasi' | 'P1 - Utama' | 'P2 - Lanjutan' | 'P3 - Opsional';
  acceptanceCriteria: string[];
  validationNote?: string;
}

export interface Phase3CoaAccount {
  code: string;
  name: string;
  category: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'COGS' | 'OpEx';
  subCategory: string;
  normalBalance: 'Debit' | 'Credit';
  level: 'Header' | 'Detail';
  outletScoped: boolean;
  note: string;
}

export interface Phase3AccountingMapping {
  id: string;
  transaction: string;
  sourceModule: string;
  debitAccount: string;
  creditAccount: string;
  trigger: string;
  controlNote: string;
}

export interface Phase3Process {
  id: string;
  name: string;
  owner: string;
  trigger: string;
  input: string;
  precondition: string;
  steps: string[];
  decisionPoint: string;
  approval: string;
  exceptionHandling: string;
  output: string;
  dataRecorded: string;
  kpi: string;
  relatedSop: string;
  relatedModule: string;
}

export interface Phase3Sop {
  id: string;
  name: string;
  domain: string;
  purpose: string;
  scope: string;
  pic: string;
  trigger: string;
  input: string;
  procedure: string[];
  approval: string;
  controlPoint: string;
  exception: string;
  output: string;
  kpi: string;
  relatedForm: string;
}

export interface Phase3BusinessRule {
  id: string;
  domain: string;
  name: string;
  condition: string;
  action: string;
  owner: string;
  approval: string;
  audit: string;
  tag?: '[ASUMSI]' | '[VALIDASI]';
}

export interface Phase3Kpi {
  id: string;
  category:
    | 'Financial'
    | 'HR & Payroll'
    | 'Customer & Loyalty'
    | 'Marketing'
    | 'Multi-Outlet'
    | 'Production & Roastery';
  name: string;
  purpose: string;
  definition: string;
  formula: string;
  unit: string;
  dataSource: string;
  frequency: string;
  owner: string;
  target: string;
  warningThreshold: string;
  criticalThreshold: string;
  correctiveAction: string;
}

export interface Phase3DbEntity {
  id: string;
  name: string;
  group:
    | 'Finance & Accounting'
    | 'HR & Payroll'
    | 'CRM & Consent'
    | 'Loyalty & Membership'
    | 'Marketing'
    | 'BI & Multi-Outlet'
    | 'Production & Roastery';
  purpose: string;
  pk: string;
  fk: string;
  attributes: string;
  dataTypes: string;
  relationships: string;
  owner: string;
  validation: string;
  audit: string;
}

export interface Phase3RbacRow {
  role: string;
  scope: string;
  finance: string;
  payroll: string;
  crmLoyalty: string;
  marketing: string;
  biOutlet: string;
  production: string;
  approve: string;
  sodNote: string;
}

export interface Phase3RaciRow {
  domain: string;
  activity: string;
  ownerCeo: string;
  cfo: string;
  coo: string;
  hr: string;
  marketing: string;
  storeMgr: string;
  prodMgr: string;
}

export interface Phase3AuthorityRow {
  transaction: string;
  initiator: string;
  reviewer: string;
  approver: string;
  limitPolicy: string;
  escalation: string;
}

export interface Phase3OperatingCadence {
  cadence: 'Harian' | 'Mingguan' | 'Bulanan' | 'Rapat Manajemen' | 'Review & CA';
  chapterRef: string;
  title: string;
  owner: string;
  participants: string;
  agenda: string[];
  inputs: string;
  outputs: string;
}

export interface Phase3Workstream {
  id: string;
  name: string;
  weeks: string;
  objective: string;
  scope: string[];
  deliverables: string[];
  dependencies: string;
  resources: string;
  risks: string;
  testing: string;
  acceptance: string;
  exitCriteria: string;
}

export interface Phase3Risk {
  id: string;
  domain: string;
  description: string;
  impact: 1 | 2 | 3 | 4 | 5;
  likelihood: 1 | 2 | 3 | 4 | 5;
  level: RiskLevel;
  preventive: string;
  detective: string;
  corrective: string;
  owner: string;
}

export interface Phase3ScreenSpec {
  id: string;
  platform: string;
  module: string;
  name: string;
  purpose: string;
  fields: string;
  validation: string;
  actions: string;
  tableColumns: string;
  filters: string;
  permissions: string;
  audit: string;
}

export interface Phase3UserStory {
  id: string;
  role: string;
  story: string;
  acceptanceCriteria: string;
  module: string;
  tier: CapabilityTier;
}

export interface Phase3BacklogItem {
  id: string;
  workstream: string;
  epic: string;
  item: string;
  tier: CapabilityTier;
  dependency: string;
  criteria: string;
}

export interface Phase3Deliverable {
  code: string;
  number: number;
  title: string;
  outputType: string;
  tier: CapabilityTier;
  owner: string;
  summary: string;
  defaultStatus: DeliverableStatus;
  linkedTab: string;
}

export interface Phase3PartIndex {
  part: string;
  title: string;
  chapters: string;
  chapterRange: string;
  focus: string;
  linkedTab: string;
}

export interface Phase3QcItem {
  no: number;
  question: string;
  status: 'Terpenuhi' | 'Perlu Validasi' | 'Perlu Tindak Lanjut';
  evidence: string;
}

export interface Phase3State {
  readinessVerified: Record<string, boolean>;
  gapStatuses: Record<string, 'Open' | 'In Progress' | 'Resolved'>;
  deliverableStatuses: Record<string, DeliverableStatus>;
  exitCriteriaStatuses: Record<number, boolean>;
  f3ApprovalName: string;
  f3ApprovalDate: string;
}
