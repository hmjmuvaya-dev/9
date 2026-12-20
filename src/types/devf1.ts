export type DevF1SectionId =
  | 'df1-overview'
  | 'df1-business'
  | 'df1-tech-db'
  | 'df1-control-ux'
  | 'df1-delivery';

export type DevF1Tag = 'ASUMSI' | 'VALIDASI' | 'REKOMENDASI TEKNIS' | 'KONFIRMASI';

export type DevF1Priority = 'P0' | 'P1' | 'P2' | 'P3';

export type DevF1DeliverableStatus =
  | 'Pending Review'
  | 'Draft'
  | 'Approved'
  | 'Needs Clarification';

export interface DevF1State {
  deliverableStatuses: Record<string, DevF1DeliverableStatus>;
  qcChecks: Record<string, boolean>;
  exitChecks: Record<string, boolean>;
  decisionNotes: Record<string, string>;
  signOff: Record<string, { name: string; date: string; approved: boolean }>;
}

export interface DevF1Chapter {
  num: number;
  title: string;
  docFile: string;
  folder: string;
  summary: string;
  targetSection: DevF1SectionId;
}

export interface DevF1DocFile {
  folder: string;
  file: string;
  path: string;
  description: string;
  phaseNote: string;
}

export interface DevF1Question {
  id: string;
  topic: string;
  question: string;
  impact: string;
  tag: DevF1Tag;
}

export interface DevF1Process {
  id: string;
  name: string;
  owner: string;
  trigger: string;
  input: string;
  activity: string;
  decision: string;
  output: string;
  controlPoint: string;
  relatedModule: string;
  relatedSop: string;
  relatedKpi: string;
}

export interface DevF1Persona {
  id: string;
  role: string;
  focus: string;
  primaryApp: string;
  keyGoals: string[];
  journey: string;
}

export interface DevF1Module {
  id: string;
  name: string;
  group: 'Business (M01–M26)' | 'Platform (P01–P06)';
  scopeTier: 'Core' | 'Supporting' | 'Optional' | 'Advanced' | 'Future';
  priority: DevF1Priority;
  phase: 'Fase 2 (MVP)' | 'Fase 3 (Ops Control)' | 'Fase 4 (Enterprise)' | 'Fase 5 (Advanced)';
  businessPurpose: string;
  features: string;
  userRoles: string;
  dependencies: string;
  entities: string;
  businessRules: string;
}

export interface DevF1MvpRow {
  module: string;
  feature: string;
  priority: DevF1Priority;
  dependencies: string;
  phase: string;
  offlineNote?: string;
}

export interface DevF1Entity {
  domain: string;
  entity: string;
  pk: string;
  fks: string;
  keyFields: string;
  constraints: string;
  owner: string;
}

export interface DevF1ApiEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  endpoint: string;
  purpose: string;
  auth: string;
  validation: string;
  idempotency: string;
}

export interface DevF1StackItem {
  layer: string;
  recommendation: string;
  note: string;
  evaluation: string;
  status: DevF1Tag;
}

export interface DevF1RoleMatrixRow {
  role: string;
  dashboard: string;
  pos: string;
  inventory: string;
  finance: string;
  settings: string;
  scope: string;
}

export interface DevF1Workflow {
  id: string;
  name: string;
  trigger: string;
  initiator: string;
  approver: string;
  levels: string;
  condition: string;
  rejection: string;
  escalation: string;
  sla: string;
  ruleRef: string;
}

export interface DevF1Rule {
  id: string;
  domain: string;
  title: string;
  statement: string;
  control: string;
  tag?: DevF1Tag;
}

export interface DevF1Screen {
  id: string;
  title: string;
  app: 'Web Back Office' | 'POS Application' | 'Owner Dashboard' | 'System Admin';
  purpose: string;
  roles: string;
  components: string;
  actions: string;
  validation: string;
  emptyState: string;
  loadingState: string;
  errorState: string;
  wireframe: string;
}

export interface DevF1Nfr {
  id: string;
  category: string;
  requirement: string;
  measurement: string;
  priority: DevF1Priority;
  tag?: DevF1Tag;
}

export interface DevF1BacklogItem {
  id: string;
  epic: string;
  feature: string;
  userStory: string;
  tasks: string[];
  acceptanceCriteria: string[];
  priority: DevF1Priority;
  dependencies: string;
  complexity: 'Rendah' | 'Sedang' | 'Tinggi';
  phase: string;
}

export interface DevF1TestScenario {
  id: string;
  area: string;
  type: string;
  scenario: string;
  expectedResult: string;
  priority: 'Blocker' | 'Kritis' | 'Tinggi';
}

export interface DevF1RoadmapPhase {
  phase: string;
  title: string;
  objective: string;
  scope: string[];
  deliverables: string;
  dependencies: string;
  risks: string;
  successCriteria: string;
  exitCriteria: string;
}

export interface DevF1Risk {
  id: string;
  category: string;
  title: string;
  level: 'Kritis' | 'Tinggi' | 'Sedang';
  mitigation: string;
  owner: string;
}

export interface DevF1Deliverable {
  num: number;
  code: string;
  title: string;
  docPath: string;
  targetSection: DevF1SectionId;
  defaultStatus: DevF1DeliverableStatus;
}

export interface DevF1QcItem {
  id: string;
  group:
    | 'Business Consistency'
    | 'Product Consistency'
    | 'Database Consistency'
    | 'Security Consistency'
    | 'Technical Consistency'
    | 'Development Readiness';
  statement: string;
  defaultChecked: boolean;
}
