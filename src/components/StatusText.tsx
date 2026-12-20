import type {
  DeliverableStatus,
  FactClassification,
  PriorityLevel,
  RiskLevel,
} from '../types/bos';

export function DeliverableStatusText({ status }: { status: DeliverableStatus }) {
  const colorMap: Record<DeliverableStatus, string> = {
    Completed: 'text-[#166534]',
    'In Progress': 'text-[#1D4ED8]',
    'Needs Validation': 'text-[#B45309]',
    Blocked: 'text-[#B91C1C]',
    'Not Started': 'text-[#6E7687]',
  };
  return (
    <span className={`font-medium text-xs whitespace-nowrap ${colorMap[status]}`}>
      {status}
    </span>
  );
}

export function ClassificationText({ classification }: { classification: FactClassification }) {
  const colorMap: Record<FactClassification, string> = {
    FAKTA: 'text-[#166534]',
    ASUMSI: 'text-[#B45309]',
    VALIDASI: 'text-[#1D4ED8]',
    'BELUM TERSEDIA': 'text-[#B91C1C]',
  };
  return (
    <span className={`font-mono font-medium text-[11px] whitespace-nowrap ${colorMap[classification]}`}>
      [{classification}]
    </span>
  );
}

export function RiskLevelText({ level }: { level: RiskLevel }) {
  const colorMap: Record<RiskLevel, string> = {
    Critical: 'text-[#991B1B] font-semibold',
    High: 'text-[#B91C1C] font-medium',
    Medium: 'text-[#B45309] font-medium',
    Low: 'text-[#166534] font-medium',
  };
  return <span className={`text-xs whitespace-nowrap ${colorMap[level]}`}>{level}</span>;
}

export function PriorityText({ priority }: { priority: PriorityLevel }) {
  const colorMap: Record<PriorityLevel, string> = {
    'Must Have': 'text-[#6F3E1D] font-semibold',
    'Should Have': 'text-[#1D4ED8] font-medium',
    'Could Have': 'text-[#525866]',
    "Won't Have Yet": 'text-[#6E7687]',
  };
  return <span className={`text-xs whitespace-nowrap ${colorMap[priority]}`}>{priority}</span>;
}
