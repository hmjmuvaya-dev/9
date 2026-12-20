export type FactClassification = 'FAKTA' | 'ASUMSI' | 'VALIDASI' | 'BELUM TERSEDIA';

export type DeliverableStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Completed'
  | 'Blocked'
  | 'Needs Validation';

export type BusinessScale = 'single' | 'multi' | 'enterprise';

export type ModuleCategory = 'Core' | 'Supporting' | 'Optional' | 'Advanced' | 'Future';

export type PriorityLevel = 'Must Have' | 'Should Have' | 'Could Have' | "Won't Have Yet";

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface DiscoveryField {
  id: string;
  number: number;
  label: string;
  group:
    | 'Profil & Skala'
    | 'Produk & Pasar'
    | 'Keuangan'
    | 'Operasional & Sistem'
    | 'Organisasi & Strategi';
  question: string;
  hint: string;
  value: string;
  classification: FactClassification;
  priority: 'Tinggi' | 'Sedang';
  systemImpact: string;
}

export interface DeliverableMeta {
  code: string;
  number: number;
  title: string;
  part: string;
  bab: string;
  stage: string;
  owner: string;
  summary: string;
  dependencies: string[];
  sections: DeliverableSection[];
  defaultStatus: DeliverableStatus;
}

export interface DeliverableSection {
  heading: string;
  content: string[];
  table?: {
    headers: string[];
    rows: string[][];
    numericCols?: number[];
  };
  diagramId?: string;
  callout?: {
    label: string;
    text: string;
  };
}

export interface BusinessModule {
  id: string;
  name: string;
  nameId: string;
  category: ModuleCategory;
  phase: 'Fase 2 (MVP)' | 'Fase 3 (Operasional)' | 'Fase 4 (Optimasi)' | 'Fase 5 (Ekspansi)';
  owner: string;
  purpose: string;
  scope: string;
  features: string[];
  dependencies: string[];
  businessRules: string[];
  kpis: string[];
  requiredData: string[];
}

export interface PlatformModule {
  id: string;
  name: string;
  purpose: string;
  scope: string;
  owner: string;
  usedBy: string;
}

export interface OrganizationPosition {
  id: string;
  title: string;
  department: string;
  level: 'Strategic' | 'Tactical' | 'Operational';
  minScale: BusinessScale;
  purpose: string;
  responsibilities: string[];
  authority: string;
  accountability: string;
  reportingTo: string;
  kpis: string[];
  competencies: string[];
  approvalLimitIDR: string;
}

export interface BusinessProcessItem {
  id: string;
  name: string;
  group: 'Management' | 'Core' | 'Support' | 'Control';
  objective: string;
  owner: string;
  trigger: string;
  input: string;
  activities: string[];
  decisionPoints: string;
  output: string;
  customer: string;
  relatedDepartments: string;
  risk: string;
  controlPoint: string;
  kpi: string;
  relatedSop: string;
}

export interface BusinessRequirement {
  id: string;
  name: string;
  description: string;
  objective: string;
  owner: string;
  priority: PriorityLevel;
  businessValue: string;
  dependency: string;
  acceptanceCriteria: string;
  moduleRef: string;
}

export interface MasterDataEntity {
  id: string;
  name: string;
  ssotPriority: boolean;
  owner: string;
  keyFields: string;
  usedByModules: string;
  governanceNote: string;
}

export interface UserRoleMatrixRow {
  role: string;
  objective: string;
  activities: string;
  pos: string;
  order: string;
  inventory: string;
  procurement: string;
  finance: string;
  masterData: string;
  approvalRights: string;
  restrictions: string;
}

export interface ControlFrameworkItem {
  id: string;
  area: string;
  risk: string;
  objective: string;
  preventive: string;
  detective: string;
  corrective: string;
  responsible: string;
  evidence: string;
  monitoring: string;
}

export interface KpiDefinition {
  id: string;
  category: 'Sales' | 'Financial' | 'Inventory' | 'Operational' | 'Human Resource' | 'Customer';
  name: string;
  definition: string;
  formula: string;
  dataSource: string;
  frequency: string;
  owner: string;
  reportingLevel: string;
}

export interface RiskItem {
  id: string;
  category: string;
  name: string;
  description: string;
  rootCause: string;
  impact: 1 | 2 | 3 | 4 | 5;
  likelihood: 1 | 2 | 3 | 4 | 5;
  level: RiskLevel;
  mitigation: string;
  owner: string;
  monitoring: string;
}

export interface MvpModuleItem {
  id: string;
  name: string;
  businessNeed: string;
  mvpScope: string;
  essentialFeatures: string[];
  outOfScope: string[];
  dependency: string;
  risk: string;
  acceptanceCriteria: string;
}

export interface AdrItem {
  id: string;
  title: string;
  context: string;
  problem: string;
  options: string[];
  decision: string;
  reasoning: string;
  consequences: string;
  risks: string;
  status: 'Proposed' | 'Accepted' | 'Needs Review' | 'Superseded';
}

export interface ReadinessItem {
  id: number;
  indicator: string;
  deliverableRef: string;
  defaultStatus: DeliverableStatus;
  notes: string;
}

export interface QualityAuditFinding {
  id: string;
  category: string;
  finding: string;
  risk: string;
  recommendation: string;
  decisionNeeded: string;
}

export interface DiagramSpec {
  id: string;
  title: string;
  category: string;
  description: string;
  relatedDeliverable: string;
  code: string;
}

export interface ApprovalThresholds {
  refundOutletMgr: number;
  refundAreaMgr: number;
  poOutletMgr: number;
  poOpsMgr: number;
  poGm: number;
  varianceGm: number;
}

export type QcFindingStatus = 'Open' | 'Reviewed' | 'Resolved';

export interface AppState {
  discoveryFields: Record<string, { value: string; classification: FactClassification }>;
  deliverableStatuses: Record<string, DeliverableStatus>;
  readinessStatuses: Record<number, DeliverableStatus>;
  readinessNotes: Record<number, string>;
  companyScale: BusinessScale;
  scaleConfirmed?: boolean;
  approvalThresholds?: ApprovalThresholds;
  approvalThresholdsConfirmed?: boolean;
  mvpBudgetEvaluated?: boolean;
  adrStatuses?: Record<string, AdrItem['status']>;
  adrNotes?: Record<string, string>;
  qcStatuses?: Record<string, QcFindingStatus>;
  qcNotes?: Record<string, string>;
  approvalSignOffName: string;
  approvalSignOffDate: string;
  activeTab: string;
}
