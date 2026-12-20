import { useEffect, useState } from 'react';
import {
  BookOpen,
  Boxes,
  Building2,
  CheckSquare,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Database,
  Download,
  GitBranch,
  Landmark,
  Layers,
  LayoutDashboard,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Target,
  Workflow,
  X,
} from 'lucide-react';
import { HorizonLogo } from './components/HorizonLogo';
import { HorizonHeaderArt } from './components/ui5/HorizonHeaderArt';
import { OverviewView } from './components/views/OverviewView';
import { DiscoveryView } from './components/views/DiscoveryView';
import { BlueprintView } from './components/views/BlueprintView';
import { ModulesView } from './components/views/ModulesView';
import { OrganizationProcessView } from './components/views/OrganizationProcessView';
import { RequirementsMvpView } from './components/views/RequirementsMvpView';
import { DataRolesView } from './components/views/DataRolesView';
import { ControlsRisksKpiView } from './components/views/ControlsRisksKpiView';
import { DiagramsView } from './components/views/DiagramsView';
import { ReadinessView } from './components/views/ReadinessView';
import { Phase2OverviewView } from './components/views/phase2/Phase2OverviewView';
import { Phase2DomainsView } from './components/views/phase2/Phase2DomainsView';
import { Phase2ProcessSopView } from './components/views/phase2/Phase2ProcessSopView';
import { Phase2RulesKpiView } from './components/views/phase2/Phase2RulesKpiView';
import { Phase2AppDbView } from './components/views/phase2/Phase2AppDbView';
import { Phase2RbacRiskView } from './components/views/phase2/Phase2RbacRiskView';
import { Phase2ReadinessView } from './components/views/phase2/Phase2ReadinessView';
import { Phase3OverviewView } from './components/views/phase3/Phase3OverviewView';
import { Phase3FoundationOrgView } from './components/views/phase3/Phase3FoundationOrgView';
import { Phase3FinanceView } from './components/views/phase3/Phase3FinanceView';
import { Phase3DomainsView } from './components/views/phase3/Phase3DomainsView';
import { Phase3ProcessKpiView } from './components/views/phase3/Phase3ProcessKpiView';
import { Phase3AppDbView } from './components/views/phase3/Phase3AppDbView';
import { Phase3ReadinessView } from './components/views/phase3/Phase3ReadinessView';
import { Phase4OverviewView } from './components/views/phase4/Phase4OverviewView';
import { Phase4DomainsView } from './components/views/phase4/Phase4DomainsView';
import { Phase4OrgProcessView } from './components/views/phase4/Phase4OrgProcessView';
import { Phase4ArchDataView } from './components/views/phase4/Phase4ArchDataView';
import { Phase4ProductKpiView } from './components/views/phase4/Phase4ProductKpiView';
import { Phase4RoadmapRiskView } from './components/views/phase4/Phase4RoadmapRiskView';
import { Phase4ReadinessView } from './components/views/phase4/Phase4ReadinessView';
import { DevF1OverviewView } from './components/views/devf1/DevF1OverviewView';
import { DevF1BusinessView } from './components/views/devf1/DevF1BusinessView';
import { DevF1TechDbView } from './components/views/devf1/DevF1TechDbView';
import { DevF1ControlUxView } from './components/views/devf1/DevF1ControlUxView';
import { DevF1DeliveryView } from './components/views/devf1/DevF1DeliveryView';
import { MvpWorkspace } from './components/mvp/MvpWorkspace';
import { downloadBlueprintMarkdown } from './utils/exportBlueprint';
import { downloadPhase2Markdown } from './utils/exportPhase2';
import { downloadPhase3Markdown } from './utils/exportPhase3';
import { downloadPhase4Markdown } from './utils/exportPhase4';
import { downloadDevF1Markdown } from './utils/exportDevF1';
import { PHASE3_READINESS_ITEMS } from './data/phase3/foundationF3';
import { PHASE4_READINESS_ITEMS } from './data/phase4/strategyDomainsF4';
import { DEV_F1_QC_ITEMS } from './data/devf1/deliveryDevF1';
import { DEFAULT_APPROVAL_THRESHOLDS } from './utils/handoverGates';
import type {
  AdrItem,
  AppState,
  ApprovalThresholds,
  BusinessScale,
  DeliverableStatus,
  FactClassification,
  QcFindingStatus,
} from './types/bos';
import type { Phase2State } from './types/phase2';
import type { Phase3State } from './types/phase3';
import type { Phase4DeliverableStatus, Phase4State } from './types/phase4';
import type { DevF1DeliverableStatus, DevF1State } from './types/devf1';

const STORAGE_KEY = 'fnb_coffee_bos_fase1_state_v1';
const STORAGE_KEY_F2 = 'fnb_coffee_bos_fase2_state_v1';
const STORAGE_KEY_F3 = 'fnb_coffee_bos_fase3_state_v1';
const STORAGE_KEY_F4 = 'fnb_coffee_bos_fase4_state_v1';
const STORAGE_KEY_DF1 = 'fnb_coffee_bos_dev_f1_state_v1';
const STORAGE_KEY_MODE = 'fnb_coffee_bos_mode_v1';

const DEFAULT_STATE: AppState = {
  discoveryFields: {},
  deliverableStatuses: {},
  readinessStatuses: {},
  readinessNotes: {},
  companyScale: 'multi',
  approvalSignOffName: '',
  approvalSignOffDate: '',
  activeTab: 'overview',
};

const DEFAULT_P2_STATE: Phase2State = {
  deliverableStatuses: {},
  exitCriteriaStatuses: {},
  f2ApprovalName: '',
  f2ApprovalDate: '',
};

const DEFAULT_P3_STATE: Phase3State = {
  readinessVerified: {},
  gapStatuses: {},
  deliverableStatuses: {},
  exitCriteriaStatuses: {},
  f3ApprovalName: '',
  f3ApprovalDate: '',
};

const DEFAULT_P4_STATE: Phase4State = {
  readinessVerified: {},
  deliverableStatus: {},
  decisionNotes: {},
  signOff: {},
  exitChecks: {},
};

const DEFAULT_DF1_STATE: DevF1State = {
  deliverableStatuses: {},
  qcChecks: {},
  exitChecks: {},
  decisionNotes: {},
  signOff: {},
};

const NAV_ITEMS = [
  { id: 'overview', label: 'Ringkasan', section: 'Fase 1', icon: LayoutDashboard },
  { id: 'discovery', label: 'Discovery (D01–D20)', section: 'Fase 1', icon: ClipboardList },
  { id: 'blueprint', label: '30 Deliverable', section: 'Blueprint', icon: BookOpen },
  { id: 'org-process', label: 'Organisasi & Proses', section: 'Blueprint', icon: Network },
  { id: 'modules', label: 'Modul (M01–M26)', section: 'Sistem', icon: Layers },
  { id: 'requirements', label: 'Kebutuhan & MVP', section: 'Sistem', icon: Target },
  { id: 'data-roles', label: 'Data & Role', section: 'Sistem', icon: Database },
  { id: 'controls-kpi', label: 'Kontrol, Risiko & KPI', section: 'Governance', icon: ShieldCheck },
  { id: 'diagrams', label: 'Diagram Mermaid', section: 'Governance', icon: GitBranch },
  { id: 'readiness', label: 'Readiness & Handover', section: 'Phase Gate', icon: CheckSquare },
] as const;

const F2_NAV_ITEMS = [
  { id: 'f2-overview', label: 'Ringkasan Fase 2', section: 'Fase 2', icon: LayoutDashboard },
  { id: 'f2-domains', label: '9 Domain Kontrol', section: 'Arsitektur', icon: Boxes },
  { id: 'f2-process-sop', label: '14 Proses & 24 SOP', section: 'Arsitektur', icon: Workflow },
  { id: 'f2-rules-kpi', label: 'Rules (18) & KPI (39)', section: 'Sistem', icon: Scale },
  { id: 'f2-app-db', label: 'App, Journey & DB (49)', section: 'Sistem', icon: Database },
  { id: 'f2-rbac-risk', label: 'RBAC, Risiko & Roadmap', section: 'Governance', icon: ShieldAlert },
  { id: 'f2-readiness', label: 'Readiness & Transisi F3', section: 'Phase Gate', icon: ClipboardCheck },
] as const;

const F3_NAV_ITEMS = [
  { id: 'f3-overview', label: 'Kesiapan & Gap (F3)', section: 'Fase 3', icon: LayoutDashboard },
  { id: 'f3-foundation', label: 'Fondasi, RACI & Cadence', section: 'Enterprise', icon: Building2 },
  { id: 'f3-finance', label: 'Finance, COA & Jurnal', section: 'Enterprise', icon: Landmark },
  { id: 'f3-domains', label: '8 Modul Enterprise', section: 'Modul', icon: Boxes },
  { id: 'f3-process-kpi', label: 'Proses, SOP, Rules & KPI', section: 'Modul', icon: Workflow },
  { id: 'f3-app-db', label: 'App, DB (40) & Roadmap', section: 'Teknologi', icon: Database },
  { id: 'f3-readiness', label: '28 Deliverable & Gate F4', section: 'Phase Gate', icon: ClipboardCheck },
] as const;

const F4_NAV_ITEMS = [
  { id: 'f4-overview', label: 'Ringkasan & 73 Bab', section: 'Fase 4', icon: LayoutDashboard },
  { id: 'f4-domains', label: '8 Domain (A–H)', section: 'Platform', icon: Boxes },
  { id: 'f4-org-process', label: 'Org, Proses & SOP', section: 'Platform', icon: Workflow },
  { id: 'f4-arch-data', label: 'Arsitektur, DB & API', section: 'Teknologi', icon: Database },
  { id: 'f4-product-kpi', label: 'Fitur, UX, PRD & KPI', section: 'Produk', icon: Target },
  { id: 'f4-roadmap-risk', label: 'Roadmap, QA & Risiko', section: 'Delivery', icon: ShieldAlert },
  { id: 'f4-readiness', label: '40 Deliv, QC & Gate', section: 'Phase Gate', icon: ClipboardCheck },
] as const;

const DF1_NAV_ITEMS = [
  { id: 'df1-overview', label: 'Ringkasan & 41 File Docs', section: 'Dev F1/5', icon: LayoutDashboard },
  { id: 'df1-business', label: 'Bisnis, M01–M26 & MVP', section: 'Analisis', icon: Boxes },
  { id: 'df1-tech-db', label: 'App, ERD, API & Security', section: 'Arsitektur', icon: Database },
  { id: 'df1-control-ux', label: 'RBAC, Rules & Wireframe', section: 'Desain', icon: Workflow },
  { id: 'df1-delivery', label: 'Backlog, QA, 30 Out & Gate', section: 'Approval', icon: ClipboardCheck },
] as const;

const F1_SECTIONS = ['Fase 1', 'Blueprint', 'Sistem', 'Governance', 'Phase Gate'];
const F2_SECTIONS = ['Fase 2', 'Arsitektur', 'Sistem', 'Governance', 'Phase Gate'];
const F3_SECTIONS = ['Fase 3', 'Enterprise', 'Modul', 'Teknologi', 'Phase Gate'];
const F4_SECTIONS = ['Fase 4', 'Platform', 'Teknologi', 'Produk', 'Delivery', 'Phase Gate'];
const DF1_SECTIONS = ['Dev F1/5', 'Analisis', 'Arsitektur', 'Desain', 'Approval'];

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STATE;
  });

  const [p2State, setP2State] = useState<Phase2State>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_F2);
      if (saved) {
        return { ...DEFAULT_P2_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_P2_STATE;
  });

  const [p3State, setP3State] = useState<Phase3State>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_F3);
      if (saved) {
        return { ...DEFAULT_P3_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_P3_STATE;
  });

  const [p4State, setP4State] = useState<Phase4State>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_F4);
      if (saved) {
        return { ...DEFAULT_P4_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_P4_STATE;
  });

  const [df1State, setDf1State] = useState<DevF1State>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DF1);
      if (saved) {
        return { ...DEFAULT_DF1_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_DF1_STATE;
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [appMode, setAppMode] = useState<'mvp' | 'docs'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MODE);
      if (saved === 'docs') return 'docs';
    } catch {
      // ignore storage errors
    }
    return 'mvp';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MODE, appMode);
    } catch {
      // ignore storage errors
    }
  }, [appMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_F2, JSON.stringify(p2State));
    } catch {
      // ignore storage errors
    }
  }, [p2State]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_F3, JSON.stringify(p3State));
    } catch {
      // ignore storage errors
    }
  }, [p3State]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_F4, JSON.stringify(p4State));
    } catch {
      // ignore storage errors
    }
  }, [p4State]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DF1, JSON.stringify(df1State));
    } catch {
      // ignore storage errors
    }
  }, [df1State]);

  const activePhase: 'f1' | 'f2' | 'f3' | 'f4' | 'df1' = state.activeTab.startsWith('df1-')
    ? 'df1'
    : state.activeTab.startsWith('f4-')
      ? 'f4'
      : state.activeTab.startsWith('f3-')
        ? 'f3'
        : state.activeTab.startsWith('f2-')
          ? 'f2'
          : 'f1';
  const navItems =
    activePhase === 'df1'
      ? DF1_NAV_ITEMS
      : activePhase === 'f4'
        ? F4_NAV_ITEMS
        : activePhase === 'f3'
          ? F3_NAV_ITEMS
          : activePhase === 'f2'
            ? F2_NAV_ITEMS
            : NAV_ITEMS;
  const sections =
    activePhase === 'df1'
      ? DF1_SECTIONS
      : activePhase === 'f4'
        ? F4_SECTIONS
        : activePhase === 'f3'
          ? F3_SECTIONS
          : activePhase === 'f2'
            ? F2_SECTIONS
            : F1_SECTIONS;

  const activeNav =
    navItems.find((n) => n.id === state.activeTab) ||
    (activePhase === 'df1'
      ? DF1_NAV_ITEMS[0]
      : activePhase === 'f4'
        ? F4_NAV_ITEMS[0]
        : activePhase === 'f3'
          ? F3_NAV_ITEMS[0]
          : activePhase === 'f2'
            ? F2_NAV_ITEMS[0]
            : NAV_ITEMS[0]);

  const handleNavigate = (tab: string) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchPhase = (phase: 'f1' | 'f2' | 'f3' | 'f4' | 'df1') => {
    if (phase === activePhase) return;
    handleNavigate(
      phase === 'df1'
        ? 'df1-overview'
        : phase === 'f4'
          ? 'f4-overview'
          : phase === 'f3'
            ? 'f3-overview'
            : phase === 'f2'
              ? 'f2-overview'
              : 'overview'
    );
  };

  const handleUpdateDiscovery = (
    id: string,
    value: string,
    classification: FactClassification
  ) => {
    setState((prev) => ({
      ...prev,
      discoveryFields: {
        ...prev.discoveryFields,
        [id]: { value, classification },
      },
    }));
  };

  const handleChangeScale = (scale: BusinessScale) => {
    setState((prev) => ({ ...prev, companyScale: scale }));
  };

  const handleUpdateDeliverableStatus = (code: string, status: DeliverableStatus) => {
    setState((prev) => ({
      ...prev,
      deliverableStatuses: {
        ...prev.deliverableStatuses,
        [code]: status,
      },
    }));
  };

  const handleUpdateReadiness = (
    id: number,
    status: DeliverableStatus,
    note: string
  ) => {
    setState((prev) => ({
      ...prev,
      readinessStatuses: {
        ...prev.readinessStatuses,
        [id]: status,
      },
      readinessNotes: {
        ...prev.readinessNotes,
        [id]: note,
      },
    }));
  };

  const handleUpdateSignOff = (name: string, date: string) => {
    setState((prev) => ({
      ...prev,
      approvalSignOffName: name,
      approvalSignOffDate: date,
    }));
  };

  const handleToggleScaleConfirmed = (confirmed: boolean) => {
    setState((prev) => ({ ...prev, scaleConfirmed: confirmed }));
  };

  const handleUpdateThreshold = (key: keyof ApprovalThresholds, value: number) => {
    setState((prev) => ({
      ...prev,
      approvalThresholds: {
        ...DEFAULT_APPROVAL_THRESHOLDS,
        ...(prev.approvalThresholds || {}),
        [key]: value,
      },
    }));
  };

  const handleToggleThresholdsConfirmed = (confirmed: boolean) => {
    setState((prev) => ({ ...prev, approvalThresholdsConfirmed: confirmed }));
  };

  const handleToggleMvpBudgetEvaluated = (evaluated: boolean) => {
    setState((prev) => ({ ...prev, mvpBudgetEvaluated: evaluated }));
  };

  const handleUpdateAdr = (id: string, status: AdrItem['status'], note: string) => {
    setState((prev) => ({
      ...prev,
      adrStatuses: { ...(prev.adrStatuses || {}), [id]: status },
      adrNotes: { ...(prev.adrNotes || {}), [id]: note },
    }));
  };

  const handleUpdateQc = (id: string, status: QcFindingStatus, note: string) => {
    setState((prev) => ({
      ...prev,
      qcStatuses: { ...(prev.qcStatuses || {}), [id]: status },
      qcNotes: { ...(prev.qcNotes || {}), [id]: note },
    }));
  };

  const handleUpdateF2DeliverableStatus = (code: string, status: DeliverableStatus) => {
    setP2State((prev) => ({
      ...prev,
      deliverableStatuses: {
        ...prev.deliverableStatuses,
        [code]: status,
      },
    }));
  };

  const handleToggleF2ExitCriterion = (id: number) => {
    setP2State((prev) => ({
      ...prev,
      exitCriteriaStatuses: {
        ...prev.exitCriteriaStatuses,
        [id]: !prev.exitCriteriaStatuses[id],
      },
    }));
  };

  const handleUpdateF2SignOff = (name: string, date: string) => {
    setP2State((prev) => ({
      ...prev,
      f2ApprovalName: name,
      f2ApprovalDate: date,
    }));
  };

  const handleToggleF3Readiness = (id: string) => {
    setP3State((prev) => {
      const def = PHASE3_READINESS_ITEMS.find((r) => r.id === id)?.defaultVerified ?? false;
      const current = prev.readinessVerified[id] ?? def;
      return {
        ...prev,
        readinessVerified: {
          ...prev.readinessVerified,
          [id]: !current,
        },
      };
    });
  };

  const handleChangeF3GapStatus = (
    id: string,
    status: 'Open' | 'In Progress' | 'Resolved'
  ) => {
    setP3State((prev) => ({
      ...prev,
      gapStatuses: {
        ...prev.gapStatuses,
        [id]: status,
      },
    }));
  };

  const handleUpdateF3DeliverableStatus = (code: string, status: DeliverableStatus) => {
    setP3State((prev) => ({
      ...prev,
      deliverableStatuses: {
        ...prev.deliverableStatuses,
        [code]: status,
      },
    }));
  };

  const handleToggleF3ExitCriterion = (id: number) => {
    setP3State((prev) => ({
      ...prev,
      exitCriteriaStatuses: {
        ...prev.exitCriteriaStatuses,
        [id]: !prev.exitCriteriaStatuses[id],
      },
    }));
  };

  const handleUpdateF3SignOff = (name: string, date: string) => {
    setP3State((prev) => ({
      ...prev,
      f3ApprovalName: name,
      f3ApprovalDate: date,
    }));
  };

  const handleToggleF4Readiness = (id: string) => {
    setP4State((prev) => {
      const def = PHASE4_READINESS_ITEMS.find((r) => r.id === id)?.defaultVerified ?? false;
      const current = prev.readinessVerified[id] ?? def;
      return {
        ...prev,
        readinessVerified: {
          ...prev.readinessVerified,
          [id]: !current,
        },
      };
    });
  };

  const handleUpdateF4DecisionNote = (id: string, note: string) => {
    setP4State((prev) => ({
      ...prev,
      decisionNotes: {
        ...prev.decisionNotes,
        [id]: note,
      },
    }));
  };

  const handleUpdateF4DeliverableStatus = (code: string, status: Phase4DeliverableStatus) => {
    setP4State((prev) => ({
      ...prev,
      deliverableStatus: {
        ...prev.deliverableStatus,
        [code]: status,
      },
    }));
  };

  const handleToggleF4ExitCheck = (id: string) => {
    setP4State((prev) => ({
      ...prev,
      exitChecks: {
        ...prev.exitChecks,
        [id]: !prev.exitChecks[id],
      },
    }));
  };

  const handleUpdateF4SignOff = (
    role: string,
    name: string,
    date: string,
    approved: boolean
  ) => {
    setP4State((prev) => ({
      ...prev,
      signOff: {
        ...prev.signOff,
        [role]: { name, date, approved },
      },
    }));
  };

  const handleUpdateDf1DecisionNote = (id: string, note: string) => {
    setDf1State((prev) => ({
      ...prev,
      decisionNotes: {
        ...prev.decisionNotes,
        [id]: note,
      },
    }));
  };

  const handleUpdateDf1DeliverableStatus = (code: string, status: DevF1DeliverableStatus) => {
    setDf1State((prev) => ({
      ...prev,
      deliverableStatuses: {
        ...prev.deliverableStatuses,
        [code]: status,
      },
    }));
  };

  const handleToggleDf1Qc = (id: string) => {
    setDf1State((prev) => {
      const def = DEV_F1_QC_ITEMS.find((q) => q.id === id)?.defaultChecked ?? false;
      const current = prev.qcChecks[id] ?? def;
      return {
        ...prev,
        qcChecks: {
          ...prev.qcChecks,
          [id]: !current,
        },
      };
    });
  };

  const handleToggleDf1Exit = (id: string) => {
    setDf1State((prev) => ({
      ...prev,
      exitChecks: {
        ...prev.exitChecks,
        [id]: !prev.exitChecks[id],
      },
    }));
  };

  const handleUpdateDf1SignOff = (
    role: string,
    name: string,
    date: string,
    approved: boolean
  ) => {
    setDf1State((prev) => ({
      ...prev,
      signOff: {
        ...prev.signOff,
        [role]: { name, date, approved },
      },
    }));
  };

  const handleReset = () => {
    setState(DEFAULT_STATE);
    setP2State(DEFAULT_P2_STATE);
    setP3State(DEFAULT_P3_STATE);
    setP4State(DEFAULT_P4_STATE);
    setDf1State(DEFAULT_DF1_STATE);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_KEY_F2);
      localStorage.removeItem(STORAGE_KEY_F3);
      localStorage.removeItem(STORAGE_KEY_F4);
      localStorage.removeItem(STORAGE_KEY_DF1);
    } catch {
      // ignore
    }
  };

  const handleExportF1 = () => {
    downloadBlueprintMarkdown(state);
  };

  const handleExportF2 = () => {
    downloadPhase2Markdown(p2State, state.discoveryFields['D01']?.value);
  };

  const handleExportF3 = () => {
    downloadPhase3Markdown(p3State, state.discoveryFields['D01']?.value);
  };

  const handleExportF4 = () => {
    downloadPhase4Markdown(p4State, state.discoveryFields['D01']?.value);
  };

  const handleExportDf1 = () => {
    downloadDevF1Markdown(df1State);
  };

  const handleExport = () => {
    if (activePhase === 'df1') {
      handleExportDf1();
    } else if (activePhase === 'f4') {
      handleExportF4();
    } else if (activePhase === 'f3') {
      handleExportF3();
    } else if (activePhase === 'f2') {
      handleExportF2();
    } else {
      handleExportF1();
    }
  };

  if (appMode === 'mvp') {
    return <MvpWorkspace onOpenBlueprints={() => setAppMode('docs')} />;
  }

  const phaseLabel =
    activePhase === 'df1'
      ? 'Dev Fase 1/5 · System Foundation'
      : activePhase === 'f4'
        ? 'Fase 4 Blueprint'
        : activePhase === 'f3'
          ? 'Fase 3 Blueprint'
          : activePhase === 'f2'
            ? 'Fase 2 Blueprint'
            : 'Fase 1 Blueprint';

  const phaseSwitcher = (collapsed: boolean) => (
    <div className={`px-3 pt-3 pb-2.5 border-b border-[#E5E8EC] space-y-2 shrink-0 ${collapsed ? 'px-2' : ''}`}>
      {!collapsed ? (
        <>
          <button
            type="button"
            onClick={() => setAppMode('mvp')}
            className="w-full py-2 px-3 text-xs sap-btn-emphasized transition-colors cursor-pointer whitespace-nowrap text-left flex items-center justify-between"
          >
            <span>Operasional MVP (Live)</span>
            <span className="font-mono text-[10px] opacity-85">POS</span>
          </button>
          <div className="grid grid-cols-4 p-0.5 bg-[#EAECEE] rounded-lg gap-0.5">
            {(['f1', 'f2', 'f3', 'f4'] as const).map((ph) => (
              <button
                key={ph}
                type="button"
                title={
                  ph === 'f1'
                    ? 'Blueprint Fase 1 · Discovery & MVP'
                    : ph === 'f2'
                      ? 'Blueprint Fase 2 · Operational Control'
                      : ph === 'f3'
                        ? 'Blueprint Fase 3 · Enterprise Management'
                        : 'Blueprint Fase 4 · Advanced Platform'
                }
                onClick={() => handleSwitchPhase(ph)}
                className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap uppercase ${
                  activePhase === ph
                    ? 'bg-white text-[#0052B3] shadow-sm'
                    : 'text-[#475E75] hover:text-[#1D2D3E]'
                }`}
              >
                {ph}
              </button>
            ))}
          </div>
          <button
            type="button"
            title="System Foundation & Product Design (Fase 1 dari 5 Fase Implementasi)"
            onClick={() => handleSwitchPhase('df1')}
            className={`w-full py-1.5 px-2.5 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap text-left flex items-center justify-between ${
              activePhase === 'df1'
                ? 'bg-[#EBF5FF] border-[#B3D7FF] text-[#0052B3]'
                : 'bg-white border-[#D5DADD] text-[#475E75] hover:bg-[#EAECEE] hover:text-[#1D2D3E]'
            }`}
          >
            <span className="truncate">Dev F1/5 · Product Design</span>
            <span className="font-mono text-[10px] opacity-75">docs</span>
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setAppMode('mvp')}
          title="Kembali ke Operasional MVP"
          aria-label="Kembali ke Operasional MVP"
          className="w-10 h-10 mx-auto sap-btn-emphasized flex items-center justify-center cursor-pointer text-[10px] font-mono"
        >
          POS
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8] text-[#1D2D3E]">
      {/* SAP Fiori Horizon UI5 Compact ShellBar (48px) */}
      <header className="sticky top-0 z-30 h-12 sap-shellbar px-3 md:px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-1.5 rounded-md text-[#435A70] hover:bg-[#EAEFF4] hover:text-[#1D2D3E] cursor-pointer"
            aria-label="Buka navigasi"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-[#435A70] hover:bg-[#EAEFF4] hover:text-[#1D2D3E] transition-colors cursor-pointer"
            title={sidebarCollapsed ? 'Perluas Navigasi' : 'Ciutkan Navigasi'}
            aria-label={sidebarCollapsed ? 'Perluas Navigasi' : 'Ciutkan Navigasi'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              handleNavigate(
                activePhase === 'df1'
                  ? 'df1-overview'
                  : activePhase === 'f4'
                    ? 'f4-overview'
                    : activePhase === 'f3'
                      ? 'f3-overview'
                      : activePhase === 'f2'
                        ? 'f2-overview'
                        : 'overview'
              )
            }
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HorizonLogo className="w-6 h-6 shrink-0" />
            <span className="text-[14px] font-bold tracking-tight text-[#1D2D3E]">
              FnB Coffee BOS
            </span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 pl-2.5 ml-1 border-l border-[#CBD5E1] text-[11.5px] text-[#556B82] truncate whitespace-nowrap">
            <span>{phaseLabel}</span>
            <ChevronRight className="w-3 h-3 text-[#75879A] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[#1D2D3E] truncate">{activeNav.label}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAppMode('mvp')}
          className="inline-flex items-center h-8 px-3 text-xs sap-btn-default whitespace-nowrap shrink-0 cursor-pointer"
        >
          Kembali ke Operasional
        </button>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop UI5 Compact ToolPage SideNavigation */}
        <aside
          className={`hidden lg:flex lg:flex-col shrink-0 bg-white border-r border-[#D4DCE4] sticky top-12 h-[calc(100vh-3rem)] transition-[width] duration-150 z-20 ${
            sidebarCollapsed ? 'w-14' : 'w-56'
          }`}
        >
          {phaseSwitcher(sidebarCollapsed)}

          <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3">
            {sections.map((sec) => (
              <div key={sec} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <p className="px-2.5 text-[10.5px] font-semibold text-[#556B82] mb-0.5">
                    {sec}
                  </p>
                )}
                {navItems
                  .filter((n) => n.section === sec)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = state.activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={sidebarCollapsed ? item.label : undefined}
                        onClick={() => handleNavigate(item.id)}
                        className={`w-full flex items-center rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          sidebarCollapsed
                            ? 'justify-center h-8 w-8 mx-auto'
                            : 'gap-2 px-2.5 py-1.5 text-[12px]'
                        } ${
                          active
                            ? 'bg-[#EBF4FF] text-[#0052B3] font-semibold border border-[#A6D0FB]'
                            : 'text-[#1D2D3E] hover:bg-[#EAEFF4] font-medium border border-transparent'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-[#0064D9]' : 'text-[#435A70]'
                          }`}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
              </div>
            ))}
          </nav>

          <div className={`border-t border-[#E5E8EC] text-[10.5px] text-[#556B82] shrink-0 ${sidebarCollapsed ? 'p-1.5' : 'px-3 py-2.5 space-y-1.5'}`}>
            {!sidebarCollapsed && <p>Versi 1.0 · Indonesia (IDR)</p>}
            <button
              type="button"
              onClick={handleReset}
              title="Reset Input Lokal"
              aria-label="Reset Input Lokal"
              className={`inline-flex items-center gap-1.5 text-[#435A70] hover:text-[#AA0808] transition-colors cursor-pointer ${
                sidebarCollapsed ? 'w-8 h-8 justify-center mx-auto rounded-md hover:bg-[#FFF2F2]' : ''
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              {!sidebarCollapsed && <span>Reset Input Lokal</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#1D2D3E]/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-64 max-w-[85vw] bg-white h-full border-r border-[#D4DCE4] flex flex-col shadow-xl">
              <div className="px-3.5 h-12 flex items-center justify-between border-b border-[#E5E8EC]">
                <div className="flex items-center gap-2">
                  <HorizonLogo className="w-5 h-5" />
                  <span className="text-[13px] font-bold text-[#1D2D3E]">FnB Coffee BOS</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-md text-[#435A70] hover:bg-[#EAEFF4] cursor-pointer"
                  aria-label="Tutup menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {phaseSwitcher(false)}

              <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3">
                {sections.map((sec) => (
                  <div key={sec} className="space-y-0.5">
                    <p className="px-2.5 text-[10.5px] font-semibold text-[#556B82] mb-0.5">
                      {sec}
                    </p>
                    {navItems
                      .filter((n) => n.section === sec)
                      .map((item) => {
                        const Icon = item.icon;
                        const active = state.activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNavigate(item.id)}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[12px] rounded-md cursor-pointer ${
                              active
                                ? 'bg-[#EBF4FF] text-[#0052B3] font-semibold border border-[#A6D0FB]'
                                : 'text-[#1D2D3E] hover:bg-[#EAEFF4] font-medium border border-transparent'
                            }`}
                          >
                            <Icon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                active ? 'text-[#0064D9]' : 'text-[#435A70]'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                  </div>
                ))}
              </nav>
            </div>
          </div>
        )}

        <main className="flex-1 min-w-0 p-3 md:p-4 max-w-[1480px] w-full mx-auto space-y-3.5">
          <div className="sap-banner-strip px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 no-print">
            <HorizonHeaderArt />
            <div className="relative z-10 min-w-0 flex flex-wrap items-baseline gap-x-2">
              <p className="text-[14px] font-bold tracking-tight text-white truncate">
                {activeNav.label}
              </p>
              <p className="text-[11px] font-medium text-white/75 truncate">{phaseLabel}</p>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="relative z-10 inline-flex items-center gap-1.5 h-8 px-3 text-xs sap-btn-hero-primary cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {activePhase === 'df1'
                ? 'Ekspor Dev F1'
                : activePhase === 'f4'
                  ? 'Ekspor Fase 4'
                  : activePhase === 'f3'
                    ? 'Ekspor Fase 3'
                    : activePhase === 'f2'
                      ? 'Ekspor Fase 2'
                      : 'Ekspor Blueprint'}
            </button>
          </div>
          {/* Fase 1 Views */}
          {state.activeTab === 'overview' && (
            <OverviewView
              state={state}
              onNavigate={handleNavigate}
              onExport={handleExportF1}
            />
          )}
          {state.activeTab === 'discovery' && (
            <DiscoveryView
              state={state}
              onUpdateField={handleUpdateDiscovery}
              onChangeScale={handleChangeScale}
            />
          )}
          {state.activeTab === 'blueprint' && (
            <BlueprintView
              state={state}
              onUpdateStatus={handleUpdateDeliverableStatus}
            />
          )}
          {state.activeTab === 'org-process' && (
            <OrganizationProcessView
              state={state}
              onChangeScale={handleChangeScale}
            />
          )}
          {state.activeTab === 'modules' && <ModulesView />}
          {state.activeTab === 'requirements' && (
            <RequirementsMvpView state={state} onUpdateAdr={handleUpdateAdr} />
          )}
          {state.activeTab === 'data-roles' && <DataRolesView />}
          {state.activeTab === 'controls-kpi' && <ControlsRisksKpiView />}
          {state.activeTab === 'diagrams' && <DiagramsView />}
          {state.activeTab === 'readiness' && (
            <ReadinessView
              state={state}
              onUpdateReadiness={handleUpdateReadiness}
              onUpdateSignOff={handleUpdateSignOff}
              onChangeScale={handleChangeScale}
              onToggleScaleConfirmed={handleToggleScaleConfirmed}
              onUpdateThreshold={handleUpdateThreshold}
              onToggleThresholdsConfirmed={handleToggleThresholdsConfirmed}
              onToggleMvpBudgetEvaluated={handleToggleMvpBudgetEvaluated}
              onUpdateQc={handleUpdateQc}
              onNavigate={handleNavigate}
              onExport={handleExportF1}
            />
          )}

          {/* Fase 2 Views */}
          {state.activeTab === 'f2-overview' && (
            <Phase2OverviewView
              f1State={state}
              p2State={p2State}
              onNavigate={handleNavigate}
              onExportF2={handleExportF2}
            />
          )}
          {state.activeTab === 'f2-domains' && <Phase2DomainsView />}
          {state.activeTab === 'f2-process-sop' && <Phase2ProcessSopView />}
          {state.activeTab === 'f2-rules-kpi' && <Phase2RulesKpiView />}
          {state.activeTab === 'f2-app-db' && <Phase2AppDbView />}
          {state.activeTab === 'f2-rbac-risk' && <Phase2RbacRiskView />}
          {state.activeTab === 'f2-readiness' && (
            <Phase2ReadinessView
              p2State={p2State}
              onUpdateDeliverableStatus={handleUpdateF2DeliverableStatus}
              onToggleExitCriterion={handleToggleF2ExitCriterion}
              onUpdateSignOff={handleUpdateF2SignOff}
              onNavigate={handleNavigate}
              onExportF2={handleExportF2}
            />
          )}

          {/* Fase 3 Views */}
          {state.activeTab === 'f3-overview' && (
            <Phase3OverviewView
              f1State={state}
              p3State={p3State}
              onToggleReadiness={handleToggleF3Readiness}
              onChangeGapStatus={handleChangeF3GapStatus}
              onNavigate={handleNavigate}
              onExportF3={handleExportF3}
            />
          )}
          {state.activeTab === 'f3-foundation' && <Phase3FoundationOrgView />}
          {state.activeTab === 'f3-finance' && <Phase3FinanceView />}
          {state.activeTab === 'f3-domains' && <Phase3DomainsView />}
          {state.activeTab === 'f3-process-kpi' && <Phase3ProcessKpiView />}
          {state.activeTab === 'f3-app-db' && <Phase3AppDbView />}
          {state.activeTab === 'f3-readiness' && (
            <Phase3ReadinessView
              p3State={p3State}
              onUpdateDeliverableStatus={handleUpdateF3DeliverableStatus}
              onToggleExitCriterion={handleToggleF3ExitCriterion}
              onUpdateSignOff={handleUpdateF3SignOff}
              onNavigate={handleNavigate}
              onExportF3={handleExportF3}
            />
          )}

          {/* Fase 4 Views */}
          {state.activeTab === 'f4-overview' && (
            <Phase4OverviewView
              f1State={state}
              p4State={p4State}
              onToggleReadiness={handleToggleF4Readiness}
              onUpdateDecisionNote={handleUpdateF4DecisionNote}
              onNavigate={handleNavigate}
              onExportF4={handleExportF4}
            />
          )}
          {state.activeTab === 'f4-domains' && <Phase4DomainsView />}
          {state.activeTab === 'f4-org-process' && <Phase4OrgProcessView />}
          {state.activeTab === 'f4-arch-data' && <Phase4ArchDataView />}
          {state.activeTab === 'f4-product-kpi' && <Phase4ProductKpiView />}
          {state.activeTab === 'f4-roadmap-risk' && <Phase4RoadmapRiskView />}
          {state.activeTab === 'f4-readiness' && (
            <Phase4ReadinessView
              p4State={p4State}
              onUpdateDeliverableStatus={handleUpdateF4DeliverableStatus}
              onToggleExitCheck={handleToggleF4ExitCheck}
              onUpdateSignOff={handleUpdateF4SignOff}
              onNavigate={handleNavigate}
              onExportF4={handleExportF4}
            />
          )}

          {/* Dev Fase 1/5 — System Foundation & Product Design Views */}
          {state.activeTab === 'df1-overview' && (
            <DevF1OverviewView
              df1State={df1State}
              onUpdateDecisionNote={handleUpdateDf1DecisionNote}
              onNavigate={handleNavigate}
              onExport={handleExportDf1}
            />
          )}
          {state.activeTab === 'df1-business' && <DevF1BusinessView />}
          {state.activeTab === 'df1-tech-db' && <DevF1TechDbView />}
          {state.activeTab === 'df1-control-ux' && <DevF1ControlUxView />}
          {state.activeTab === 'df1-delivery' && (
            <DevF1DeliveryView
              df1State={df1State}
              onUpdateDeliverableStatus={handleUpdateDf1DeliverableStatus}
              onToggleQc={handleToggleDf1Qc}
              onToggleExit={handleToggleDf1Exit}
              onUpdateSignOff={handleUpdateDf1SignOff}
              onNavigate={handleNavigate}
              onExport={handleExportDf1}
            />
          )}
        </main>
      </div>
    </div>
  );
}
