export type Phase4SectionId =
  | 'f4-overview'
  | 'f4-domains'
  | 'f4-org-process'
  | 'f4-arch-data'
  | 'f4-product-kpi'
  | 'f4-roadmap-risk'
  | 'f4-readiness';

export type Phase4MarkerTag = 'ASUMSI' | 'VALIDASI' | 'KEPUTUSAN';

export type Phase4Priority = 'P0' | 'P1' | 'P2' | 'P3';

export type Phase4DeliverableStatus =
  | 'Belum Dimulai'
  | 'Draft'
  | 'Dalam Review'
  | 'Disetujui';

export type Phase4QcStatus =
  | 'PASS'
  | 'PARTIAL'
  | 'FAIL'
  | 'NOT APPLICABLE';

export interface Phase4State {
  readinessVerified: Record<string, boolean>;
  deliverableStatus: Record<string, Phase4DeliverableStatus>;
  decisionNotes: Record<string, string>;
  signOff: Record<string, { name: string; date: string; approved: boolean }>;
  exitChecks: Record<string, boolean>;
}

export interface Phase4ReadinessItem {
  id: string;
  category: 'Operasional' | 'Finansial' | 'Teknis' | 'Organisasi' | 'Keamanan' | 'Data';
  requirement: string;
  evidenceExpected: string;
  severity: 'Blocker' | 'Kritis' | 'Penting';
  defaultVerified: boolean;
  note?: string;
}

export interface Phase4OpenDecision {
  id: string;
  topic: string;
  context: string;
  options: { label: string; pros: string; cons: string; risk: 'Rendah' | 'Sedang' | 'Tinggi' }[];
  recommendation: string;
  owner: string;
  tag: Phase4MarkerTag;
}

export interface Phase4StrategicObjective {
  id: string;
  title: string;
  description: string;
  domainRef: string;
  outcomeMeasure: string;
}

export interface Phase4PartIndex {
  part: string;
  title: string;
  chapters: { num: string; title: string; targetSection: Phase4SectionId }[];
}

export interface Phase4DomainCapability {
  code: string;
  title: string;
  objective: string;
  scope: string[];
  inputs: string[];
  outputs: string[];
  guardrails: string[];
  marker?: Phase4MarkerTag;
  markerNote?: string;
}

export interface Phase4DomainSpec {
  id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  code: string;
  title: string;
  subtitle: string;
  summary: string;
  strategicValue: string;
  complexity: 'Sedang' | 'Tinggi' | 'Sangat Tinggi';
  diagramId?: string;
  capabilities: Phase4DomainCapability[];
  keyDecisions: string[];
}

export interface Phase4OrgRole {
  id: string;
  role: string;
  layer: 'Platform SaaS' | 'AI & Data' | 'Keamanan & Infra' | 'Franchise & Bisnis';
  responsibility: string;
  authority: string;
  reportsTo: string;
  kpiFocus: string;
}

export interface Phase4RaciRow {
  activity: string;
  domain: string;
  platformOwner: string;
  productLead: string;
  techArch: string;
  aiDataLead: string;
  secLead: string;
  franchiseLead: string;
  financeBilling: string;
}

export interface Phase4Process {
  id: string;
  code: string;
  name: string;
  domain: string;
  trigger: string;
  actors: string;
  inputs: string;
  steps: string[];
  businessRules: string;
  systemTouchpoints: string;
  outputs: string;
  exceptions: string;
  slaTarget: string;
  auditTrail: string;
  controls: string;
  owner: string;
  marker?: Phase4MarkerTag;
}

export interface Phase4BusinessRule {
  id: string;
  category: 'SaaS' | 'BIL' | 'FRC' | 'AI' | 'AUTO' | 'DATA' | 'SEC' | 'MNT';
  title: string;
  statement: string;
  enforcement: string;
  exceptionPolicy: string;
  owner: string;
  marker?: Phase4MarkerTag;
}

export interface Phase4Sop {
  id: string;
  category: string;
  title: string;
  purpose: string;
  scope: string;
  owner: string;
  frequency: string;
  prerequisites: string;
  steps: string[];
  controls: string;
  escalation: string;
  records: string;
  sla: string;
  reviewCycle: string;
}

export interface Phase4ArchOption {
  pattern: string;
  fit: 'Direkomendasikan' | 'Alternatif' | 'Tidak Disarankan Awal';
  pros: string;
  cons: string;
  whenToUse: string;
  decisionNote: string;
}

export interface Phase4ArchLayer {
  layer: number;
  name: string;
  components: string;
  responsibility: string;
  keyTech: string;
}

export interface Phase4DbEntity {
  name: string;
  group:
    | 'SaaS Multi-Tenant'
    | 'Franchise'
    | 'AI & Analytics'
    | 'Automation & Event'
    | 'Maintenance'
    | 'Platform Ops';
  tenantScope: 'Global Platform' | 'tenant_id + RLS' | 'tenant_id + company_id + RLS';
  primaryKey: string;
  foreignKeys: string;
  keyAttributes: string;
  owner: string;
  retention: string;
  auditLevel: 'Penuh (Immutable)' | 'Standar (created/updated)' | 'Time-Series Append';
}

export interface Phase4ApiSpec {
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  domain: string;
  purpose: string;
  auth: string;
  tenantScope: string;
  rateLimit: string;
  idempotency: string;
}

export interface Phase4FeatureItem {
  id: string;
  name: string;
  domain: string;
  tier: 'Core Platform' | 'Advanced' | 'Enterprise' | 'Optional' | 'Future';
  priority: Phase4Priority;
  targetPersona: string;
  summary: string;
  dependency: string;
}

export interface Phase4UserJourney {
  id: string;
  persona: string;
  goal: string;
  touchpoint: 'Super Admin Console' | 'Tenant Business App' | 'Franchise Portal';
  stages: string[];
  painPointSolved: string;
  successMetric: string;
}

export interface Phase4ScreenSpec {
  id: string;
  appSurface: 'Super Admin Console' | 'Tenant Business App' | 'Franchise Portal';
  route: string;
  title: string;
  purpose: string;
  keyWidgets: string[];
  actions: string[];
  emptyState: string;
  errorState: string;
  roles: string;
}

export interface Phase4Kpi {
  id: string;
  category:
    | 'AI & Forecasting'
    | 'Customer Analytics'
    | 'Franchise'
    | 'SaaS Unit Economics'
    | 'Platform Reliability';
  name: string;
  formula: string;
  unit: string;
  cadence: string;
  owner: string;
  target: string;
  marker?: Phase4MarkerTag;
}

export interface Phase4Requirement {
  id: string;
  type: 'FR' | 'NFR';
  dimension: string;
  title: string;
  description: string;
  metricOrCriteria: string;
  priority: Phase4Priority;
  marker?: Phase4MarkerTag;
}

export interface Phase4UserStory {
  id: string;
  epicRef: string;
  asA: string;
  iWant: string;
  soThat: string;
  acId: string;
  given: string;
  when: string;
  then: string;
}

export interface Phase4Epic {
  id: string;
  title: string;
  workstream: string;
  priority: Phase4Priority;
  estWeeks: string;
  dependencies: string;
  scopeSummary: string;
  exitCriteria: string;
}

export interface Phase4TestScenario {
  id: string;
  type: string;
  title: string;
  riskFocus: string;
  precondition: string;
  expectedResult: string;
  severity: 'Blocker' | 'Kritis' | 'Tinggi';
}

export interface Phase4Workstream {
  id: string;
  name: string;
  window: string;
  leadRole: string;
  objectives: string[];
  deliverables: string;
  gateCriteria: string;
}

export interface Phase4ResourceRow {
  role: string;
  stream: string;
  fte: string;
  phaseFocus: string;
  notes: string;
}

export interface Phase4CostItem {
  category: string;
  components: string;
  driver: string;
  optimization: string;
  estimateNote: string;
}

export interface Phase4Risk {
  id: string;
  category: 'Multi-Tenant' | 'AI/ML' | 'Billing' | 'Franchise' | 'Keamanan' | 'Infra' | 'Bisnis';
  title: string;
  impact: 1 | 2 | 3 | 4 | 5;
  likelihood: 1 | 2 | 3 | 4 | 5;
  mitigation: string;
  contingency: string;
  owner: string;
  earlyIndicator: string;
}

export interface Phase4Deliverable {
  id: string;
  code: string;
  category: string;
  title: string;
  format: string;
  owner: string;
  targetSection: Phase4SectionId;
  defaultStatus: Phase4DeliverableStatus;
}

export interface Phase4QcCheck {
  id: string;
  criterion: string;
  status: Phase4QcStatus;
  evidence: string;
  gap: string;
  recommendation: string;
}

export interface Phase4ExitCriterion {
  id: string;
  gate: string;
  description: string;
  mandatory: boolean;
}
