import type {
  DeliverableStatus,
  FactClassification,
  PriorityLevel,
  RiskLevel,
} from '../types/bos';

export function DeliverableStatusText({ status }: { status: DeliverableStatus }) {
  const colorMap: Record<DeliverableStatus, string> = {
    Completed: 'text-[#256F3A]',
    'In Progress': 'text-[#0064D9]',
    'Needs Validation': 'text-[#B44B00]',
    Blocked: 'text-[#AA0808]',
    'Not Started': 'text-[#556B82]',
  };
  return (
    <span className={`font-medium text-xs whitespace-nowrap ${colorMap[status]}`}>
      {status}
    </span>
  );
}

export function ClassificationText({ classification }: { classification: FactClassification }) {
  const colorMap: Record<FactClassification, string> = {
    FAKTA: 'text-[#256F3A]',
    ASUMSI: 'text-[#B44B00]',
    VALIDASI: 'text-[#0064D9]',
    'BELUM TERSEDIA': 'text-[#AA0808]',
  };
  return (
    <span className={`font-mono font-medium text-[11px] whitespace-nowrap ${colorMap[classification]}`}>
      [{classification}]
    </span>
  );
}

export function RiskLevelText({ level }: { level: RiskLevel }) {
  const colorMap: Record<RiskLevel, string> = {
    Critical: 'text-[#840606] font-semibold',
    High: 'text-[#AA0808] font-medium',
    Medium: 'text-[#B44B00] font-medium',
    Low: 'text-[#256F3A] font-medium',
  };
  return <span className={`text-xs whitespace-nowrap ${colorMap[level]}`}>{level}</span>;
}

export function PriorityText({ priority }: { priority: PriorityLevel }) {
  const colorMap: Record<PriorityLevel, string> = {
    'Must Have': 'text-[#0052B3] font-semibold',
    'Should Have': 'text-[#0064D9] font-medium',
    'Could Have': 'text-[#475E75]',
    "Won't Have Yet": 'text-[#556B82]',
  };
  return <span className={`text-xs whitespace-nowrap ${colorMap[priority]}`}>{priority}</span>;
}
