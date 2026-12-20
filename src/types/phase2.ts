import type { DeliverableStatus, RiskLevel } from './bos';

export type CapabilityTier = 'Core' | 'Supporting' | 'Optional' | 'Advanced' | 'Future';

export interface Phase2DomainSpec {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  tier: CapabilityTier;
  summary: string;
  keyControls: string[];
  subsections: {
    code: string;
    title: string;
    items: string[];
    note?: string;
  }[];
  reports: string[];
}

export interface Phase2Process {
  id: string;
  name: string;
  objective: string;
  trigger: string;
  input: string;
  owner: string;
  department: string;
  role: string;
  activities: string[];
  decisionPoint: string;
  businessRules: string[];
  approvalReq: string;
  output: string;
  exceptionHandling: string;
  risk: string;
  internalControl: string;
  kpi: string;
  relatedSop: string;
  relatedModule: string;
}

export interface Phase2Sop {
  id: string;
  name: string;
  department: string;
  owner: string;
  objective: string;
  scope: string;
  roles: string;
  tools: string;
  documents: string;
  procedure: string[];
  controlPoints: string;
  approval: string;
  exceptionHandling: string;
  evidence: string;
  kpi: string;
  businessRules: string;
  version: string;
  effectiveDate: string;
}

export interface Phase2BusinessRule {
  id: string;
  domain: string;
  name: string;
  description: string;
  trigger: string;
  condition: string;
  systemAction: string;
  role: string;
  approval: string;
  exception: string;
  auditReq: string;
}

export interface Phase2Kpi {
  id: string;
  category:
    | 'Procurement'
    | 'Inventory'
    | 'Warehouse'
    | 'Production'
    | 'Waste'
    | 'Operational'
    | 'HR & Workforce'
    | 'Workflow';
  name: string;
  definition: string;
  objective: string;
  formula: string;
  unit: string;
  dataSource: string;
  frequency: string;
  target: string;
  threshold: string;
  owner: string;
  dashboard: string;
}

export interface Phase2ScreenSpec {
  id: string;
  module: string;
  name: string;
  platform: 'Web Back Office' | 'Mobile App' | 'Warehouse App' | 'POS Integration' | 'Owner Dashboard' | 'Employee Self-Service';
  role: string;
  purpose: string;
  components: string;
  formFields: string;
  tableColumns: string;
  filters: string;
  actions: string;
  validation: string;
  workflow: string;
  permission: string;
  errorHandling: string;
}

export interface Phase2DbEntity {
  name: string;
  group:
    | 'Procurement'
    | 'Warehouse & Inventory'
    | 'Production'
    | 'Waste'
    | 'Operational Checklist'
    | 'HR & Workforce'
    | 'Workflow'
    | 'System Governance';
  purpose: string;
  pk: string;
  fk: string;
  attributes: string;
  relationships: string;
  owner: string;
  validation: string;
  audit: string;
}

export interface Phase2RbacRow {
  role: string;
  scope: string;
  create: string;
  read: string;
  update: string;
  delete: string;
  submit: string;
  approve: string;
  reject: string;
  export: string;
  configure: string;
  note: string;
}

export interface Phase2Risk {
  id: string;
  description: string;
  rootCause: string;
  impact: 1 | 2 | 3 | 4 | 5;
  likelihood: 1 | 2 | 3 | 4 | 5;
  level: RiskLevel;
  preventive: string;
  detective: string;
  corrective: string;
  owner: string;
  monitoringKpi: string;
}

export interface Phase2Workstream {
  id: string;
  name: string;
  weeks: string;
  objective: string;
  scope: string[];
  activities: string[];
  dependencies: string;
  deliverables: string[];
  team: string;
  risks: string;
  testing: string;
  acceptance: string;
}

export interface Phase2UatScenario {
  id: string;
  testType: string;
  scenario: string;
  steps: string;
  expectedResult: string;
  module: string;
}

export interface Phase2Deliverable {
  code: string;
  number: number;
  title: string;
  section: string;
  tier: CapabilityTier;
  owner: string;
  summary: string;
  defaultStatus: DeliverableStatus;
  linkedTab: string;
}

export interface Phase2UserJourney {
  role: string;
  goal: string;
  steps: string[];
  primaryPlatform: string;
}

export interface Phase2BacklogItem {
  id: string;
  epic: string;
  item: string;
  tier: CapabilityTier;
  workstream: string;
  dependency: string;
  criteria: string;
}

export interface Phase2State {
  deliverableStatuses: Record<string, DeliverableStatus>;
  exitCriteriaStatuses: Record<number, boolean>;
  f2ApprovalName: string;
  f2ApprovalDate: string;
}
