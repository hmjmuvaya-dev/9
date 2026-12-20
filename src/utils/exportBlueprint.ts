import { DISCOVERY_FIELDS } from '../data/discoveryData';
import { DELIVERABLES_DATA } from '../data/deliverablesData';
import { BLUEPRINT_DIAGRAMS } from '../data/diagramsData';
import {
  BUSINESS_MODULES,
  PLATFORM_MODULES,
  ORG_POSITIONS,
  BUSINESS_PROCESSES,
  BUSINESS_REQUIREMENTS,
} from '../data/registriesData';
import {
  MASTER_DATA_ENTITIES,
  USER_ROLE_MATRIX,
  INTERNAL_CONTROLS,
  KPI_REGISTRY,
  RISK_REGISTER,
  MVP_MODULES,
  ADR_RECORDS,
  READINESS_CHECKLIST,
  QUALITY_AUDIT_FINDINGS,
} from '../data/governanceData';
import {
  evaluateHandoverGates,
  formatIdr,
  getEffectiveThresholds,
} from './handoverGates';
import type { AppState } from '../types/bos';

export function buildBlueprintMarkdown(state: AppState): string {
  const gate = evaluateHandoverGates(state);
  const thresholds = getEffectiveThresholds(state);
  const lines: string[] = [];
  const push = (text = '') => lines.push(text);

  push('# COMPREHENSIVE FnB COFFEE BUSINESS FOUNDATION & SYSTEM DESIGN BLUEPRINT');
  push('**FnB Coffee Business Operating System (FnB Coffee BOS) — Fase 1 dari 5**');
  push(`- **Versi:** 1.0`);
  push(`- **Konteks:** Indonesia · Mata Uang: Rupiah (IDR) · Bahasa: Bahasa Indonesia`);
  push(`- **Skala Organisasi Terpilih:** ${state.companyScale === 'single' ? 'Single / Starter Outlet' : state.companyScale === 'multi' ? 'Multi-Outlet Coffee Shop' : 'Enterprise / Roastery / Franchise'}`);
  push(`- **Tanggal Ekspor:** ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`);
  push('');
  push('---');
  push('');

  push('## 1. Status Discovery Profil Perusahaan (D01–D20)');
  push('');
  push('| No | Parameter | Nilai | Klasifikasi | Prioritas |');
  push('|---|---|---|---|---|');
  DISCOVERY_FIELDS.forEach((f) => {
    const entry = state.discoveryFields[f.id];
    const trimmed = entry?.value?.trim() || '';
    const val = (trimmed || '[BELUM TERSEDIA]').replace(/\|/g, '/').replace(/\n/g, ' ');
    const cls = trimmed.length > 0 ? (entry?.classification || f.classification) : 'BELUM TERSEDIA';
    push(`| ${f.number} | ${f.label} | ${val} | [${cls}] | ${f.priority} |`);
  });
  push('');

  push('## 2. Master Deliverable Registry (F1-D01 s.d. F1-D30)');
  push('');
  push('| Kode | Deliverable | Bab | Tahap | Pemilik | Status |');
  push('|---|---|---|---|---|---|');
  DELIVERABLES_DATA.forEach((d) => {
    const status =
      d.code === 'F1-D30'
        ? gate.effectiveF1D30Status
        : state.deliverableStatuses[d.code] || d.defaultStatus;
    push(`| ${d.code} | ${d.title} | ${d.bab} | ${d.stage} | ${d.owner} | ${status} |`);
  });
  push('');

  DELIVERABLES_DATA.forEach((d) => {
    const status =
      d.code === 'F1-D30'
        ? gate.effectiveF1D30Status
        : state.deliverableStatuses[d.code] || d.defaultStatus;
    push('---');
    push('');
    push(`## ${d.code} — ${d.title} (${d.bab})`);
    push(`*${d.part} · ${d.stage} · Pemilik: ${d.owner} · Status: ${status}*`);
    push('');
    push(d.summary);
    push('');

    d.sections.forEach((sec) => {
      push(`### ${sec.heading}`);
      push('');
      sec.content.forEach((p) => {
        push(p);
        push('');
      });
      if (sec.table) {
        push(`| ${sec.table.headers.join(' | ')} |`);
        push(`| ${sec.table.headers.map(() => '---').join(' | ')} |`);
        sec.table.rows.forEach((row) => {
          push(`| ${row.map((cell) => cell.replace(/\|/g, '/')).join(' | ')} |`);
        });
        push('');
      }
      if (sec.diagramId) {
        const diag = BLUEPRINT_DIAGRAMS.find((dg) => dg.id === sec.diagramId);
        if (diag) {
          push(`**${diag.title}**`);
          push(diag.description);
          push('');
          push('```mermaid');
          push(diag.code);
          push('```');
          push('');
        }
      }
      if (sec.callout) {
        push(`> **${sec.callout.label}:** ${sec.callout.text}`);
        push('');
      }
    });
  });

  push('---');
  push('## Lampiran A — Business Module Registry (M01–M26)');
  push('');
  push('| ID | Modul | Kategori | Fase | Owner |');
  push('|---|---|---|---|---|');
  BUSINESS_MODULES.forEach((m) => {
    push(`| ${m.id} | ${m.name} (${m.nameId}) | ${m.category} | ${m.phase} | ${m.owner} |`);
  });
  push('');
  push('### Cross-Functional Platform Modules (P01–P06)');
  push('| ID | Nama | Tujuan | Owner |');
  push('|---|---|---|---|');
  PLATFORM_MODULES.forEach((p) => {
    push(`| ${p.id} | ${p.name} | ${p.purpose} | ${p.owner} |`);
  });
  push('');

  push('## Lampiran B — Job Description Registry (14 Fungsi)');
  ORG_POSITIONS.forEach((pos) => {
    push(`### ${pos.id}: ${pos.title} (${pos.level})`);
    push(`- **Departemen:** ${pos.department} · **Melapor ke:** ${pos.reportingTo} · **Batas Approval:** ${pos.approvalLimitIDR}`);
    push(`- **Tujuan:** ${pos.purpose}`);
    push(`- **Tanggung Jawab:** ${pos.responsibilities.join(' ')}`);
    push('');
  });

  push('## Lampiran C — Enterprise Process Registry');
  push('| ID | Proses | Grup | Owner | KPI | SOP |');
  push('|---|---|---|---|---|---|');
  BUSINESS_PROCESSES.forEach((p) => {
    push(`| ${p.id} | ${p.name} | ${p.group} | ${p.owner} | ${p.kpi} | ${p.relatedSop} |`);
  });
  push('');

  push('## Lampiran D — Business Requirement Registry');
  push('| ID | Kebutuhan | Prioritas | Modul | Pemilik | Acceptance Criteria |');
  push('|---|---|---|---|---|---|');
  BUSINESS_REQUIREMENTS.forEach((r) => {
    push(`| ${r.id} | ${r.name} | ${r.priority} | ${r.moduleRef} | ${r.owner} | ${r.acceptanceCriteria} |`);
  });
  push('');

  push('## Lampiran E — Master Data Registry & SSOT');
  push('| ID | Master Data | SSOT | Owner | Field Kunci |');
  push('|---|---|---|---|---|');
  MASTER_DATA_ENTITIES.forEach((m) => {
    push(`| ${m.id} | ${m.name} | ${m.ssotPriority ? 'YA' : 'Tidak'} | ${m.owner} | ${m.keyFields} |`);
  });
  push('');

  push('## Lampiran F — Initial Role & Permission Matrix (15 Peran)');
  push('| Role | POS | Order | Inventory | Procurement | Finance | Master Data | Approval Rights |');
  push('|---|---|---|---|---|---|---|---|');
  USER_ROLE_MATRIX.forEach((r) => {
    push(`| ${r.role} | ${r.pos} | ${r.order} | ${r.inventory} | ${r.procurement} | ${r.finance} | ${r.masterData} | ${r.approvalRights} |`);
  });
  push('');

  push('## Lampiran G — Internal Control Framework');
  push('| ID | Area | Risiko | Preventif | Detektif | Korektif |');
  push('|---|---|---|---|---|---|');
  INTERNAL_CONTROLS.forEach((c) => {
    push(`| ${c.id} | ${c.area} | ${c.risk} | ${c.preventive} | ${c.detective} | ${c.corrective} |`);
  });
  push('');

  push('## Lampiran H — Initial KPI Registry (Tanpa Target Prematur)');
  push('| KPI ID | Kategori | Nama KPI | Rumus | Sumber Data | Frekuensi | Owner |');
  push('|---|---|---|---|---|---|---|');
  KPI_REGISTRY.forEach((k) => {
    push(`| ${k.id} | ${k.category} | ${k.name} | ${k.formula} | ${k.dataSource} | ${k.frequency} | ${k.owner} |`);
  });
  push('');

  push('## Lampiran I — Risk Register (RSK-001 s.d. RSK-011)');
  push('| ID | Kategori | Risiko | Impact | Likelihood | Level | Mitigasi | Owner |');
  push('|---|---|---|---|---|---|---|---|');
  RISK_REGISTER.forEach((r) => {
    push(`| ${r.id} | ${r.category} | ${r.name} | ${r.impact} | ${r.likelihood} | ${r.level} | ${r.mitigation} | ${r.owner} |`);
  });
  push('');

  push('## Lampiran J — MVP Scope Evaluation (12 Modul)');
  push('| ID | Modul | Kebutuhan Bisnis | Di Luar Scope (Out of Scope) | Kriteria Terima |');
  push('|---|---|---|---|---|');
  MVP_MODULES.forEach((m) => {
    push(`| ${m.id} | ${m.name} | ${m.businessNeed} | ${m.outOfScope.join('; ')} | ${m.acceptanceCriteria} |`);
  });
  push('');

  push('## Lampiran K — Architecture Decision Records (ADR)');
  ADR_RECORDS.forEach((a) => {
    const adrStatus = state.adrStatuses?.[a.id] || a.status;
    const adrNote = (state.adrNotes?.[a.id] || '').trim();
    push(`### ${a.id}: ${a.title} [${adrStatus}]`);
    push(`- **Keputusan:** ${a.decision}`);
    push(`- **Alasan:** ${a.reasoning}`);
    push(`- **Konsekuensi:** ${a.consequences}`);
    if (adrNote) {
      push(`- **Catatan Validasi:** ${adrNote}`);
    }
    push('');
  });

  push('## Lampiran L — Critical Thinking & Quality Control Log');
  push('| ID | Kategori | Status | Temuan Kritis | Rekomendasi | Catatan Tindak Lanjut |');
  push('|---|---|---|---|---|---|');
  QUALITY_AUDIT_FINDINGS.forEach((q) => {
    const qStatus = state.qcStatuses?.[q.id] || 'Open';
    const qNote = (state.qcNotes?.[q.id] || '-').replace(/\|/g, '/').replace(/\n/g, ' ');
    push(`| ${q.id} | ${q.category} | ${qStatus} | ${q.finding} | ${q.recommendation} | ${qNote} |`);
  });
  push('');

  push('## Lampiran M — Phase 1 Readiness Assessment (16 Indikator)');
  push('| No | Indikator | Referensi | Status | Catatan |');
  push('|---|---|---|---|---|');
  READINESS_CHECKLIST.forEach((item) => {
    const st = state.readinessStatuses[item.id] || item.defaultStatus;
    const note = (state.readinessNotes[item.id] ?? item.notes).replace(/\|/g, '/');
    push(`| ${item.id} | ${item.indicator} | ${item.deliverableRef} | ${st} | ${note} |`);
  });
  push('');

  push('### Ringkasan Ambang Batas Approval Matrix (IDR)');
  push(`- **Status Validasi Nominal:** ${state.approvalThresholdsConfirmed ? 'DISAHKAN MANAJEMEN' : '[ASUMSI — Menunggu Validasi Owner]'}`);
  push(`- Refund Pelanggan (Outlet Manager): ≤ ${formatIdr(thresholds.refundOutletMgr)}`);
  push(`- Refund Pelanggan (Ops / Area Manager): ≤ ${formatIdr(thresholds.refundAreaMgr)}`);
  push(`- Pembelian PO (Outlet Manager): ≤ ${formatIdr(thresholds.poOutletMgr)}`);
  push(`- Pembelian PO (Ops / Area Manager): ≤ ${formatIdr(thresholds.poOpsMgr)}`);
  push(`- Pembelian PO (General Manager): ≤ ${formatIdr(thresholds.poGm)}`);
  push(`- Penyesuaian Stok Opname / Variance (General Manager): ≤ ${formatIdr(thresholds.varianceGm)}`);
  push('');

  push('### Evaluasi 4 Syarat Mutlak Handover F1-D30');
  push(`- **Status F1-D30:** ${gate.effectiveF1D30Status}`);
  push(`- Syarat 1 (13 Parameter Discovery Kritis): ${gate.discoveryGatePassed ? 'LULUS' : `BELUM (${gate.requiredMissingIds.join(', ')})`}`);
  push(`- Syarat 2 (Konfirmasi Skala Organisasi): ${gate.scaleGatePassed ? 'LULUS' : 'BELUM DIKONFIRMASI'}`);
  push(`- Syarat 3 (Persetujuan Ambang Approval IDR): ${gate.thresholdsGatePassed ? 'LULUS' : 'BELUM DISETUJUI'}`);
  push(`- Syarat 4 (Evaluasi MVP/Anggaran & Tanda Tangan): ${gate.signOffGatePassed ? 'LULUS' : 'BELUM LENGKAP'}`);
  push('');

  if (state.approvalSignOffName.trim()) {
    push(`**Penandatangan Persetujuan:** ${state.approvalSignOffName} · Tanggal: ${state.approvalSignOffDate || '-'}`);
  } else {
    push('**Persetujuan Manajemen:** [BELUM DITANDATANGANI]');
  }

  return lines.join('\n');
}

export function downloadBlueprintMarkdown(state: AppState) {
  const md = buildBlueprintMarkdown(state);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FnB-Coffee-BOS-Fase1-Blueprint-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
