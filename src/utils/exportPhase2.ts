import { PHASE2_DOMAINS, PHASE2_EXIT_CRITERIA, PHASE2_F1_DEPENDENCIES, PHASE3_TRANSITION_ITEMS } from '../data/phase2/domainsF2';
import { PHASE2_DIAGRAMS } from '../data/phase2/diagramsF2';
import { PHASE2_PROCESSES, PHASE2_SOPS } from '../data/phase2/processSopF2';
import { PHASE2_BUSINESS_RULES, PHASE2_KPIS } from '../data/phase2/rulesKpiF2';
import { PHASE2_DB_ENTITIES, PHASE2_RBAC_MATRIX, PHASE2_SCREENS, PHASE2_SITEMAP, PHASE2_USER_JOURNEYS } from '../data/phase2/appDbF2';
import { PHASE2_BACKLOG, PHASE2_DELIVERABLES, PHASE2_QC_AUDIT, PHASE2_RISKS, PHASE2_UAT_SCENARIOS, PHASE2_WORKSTREAMS } from '../data/phase2/riskRoadmapF2';
import type { Phase2State } from '../types/phase2';

export function downloadPhase2Markdown(p2State: Phase2State, companyName?: string) {
  const lines: string[] = [];
  const push = (t = '') => lines.push(t);

  push('# FnB Coffee BOS — Phase 2: Operational Control System Blueprint');
  push('**Versi:** 1.0 · **Tahapan:** Phase 2 of 5 · **Negara:** Indonesia · **Mata Uang:** Rupiah (IDR)');
  push(`**Perusahaan:** ${companyName?.trim() || '[BELUM TERSEDIA]'}`);
  push(`**Tanggal Ekspor:** ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`);
  push('');
  push('---');
  push('');
  push('## 1. Ketergantungan terhadap Fase 1');
  push('| Fondasi Fase 1 | Sumber | Kebutuhan Fase 2 |');
  push('|---|---|---|');
  PHASE2_F1_DEPENDENCIES.forEach((d) => push(`| ${d.item} | ${d.source} | ${d.requiredFor} |`));
  push('');

  push('## 2. Arsitektur 9 Domain Operasional');
  PHASE2_DOMAINS.forEach((dom) => {
    push(`### Domain ${dom.number} — ${dom.title} [${dom.tier}]`);
    push(dom.summary);
    push('');
    dom.subsections.forEach((sub) => {
      push(`#### ${sub.code} ${sub.title}`);
      sub.items.forEach((it) => push(`- ${it}`));
      if (sub.note) push(`> Catatan: ${sub.note}`);
      push('');
    });
    push(`**Laporan:** ${dom.reports.join(', ')}`);
    push('');
  });

  push('## 3. Diagram Arsitektur & Proses (Mermaid)');
  PHASE2_DIAGRAMS.forEach((dg) => {
    push(`### ${dg.title}`);
    push(dg.description);
    push('```mermaid');
    push(dg.code);
    push('```');
    push('');
  });

  push('## 4. End-to-End Business Process Map (14 Proses)');
  push('| ID | Proses | Owner | Approval | KPI | SOP |');
  push('|---|---|---|---|---|---|');
  PHASE2_PROCESSES.forEach((p) => push(`| ${p.id} | ${p.name} | ${p.owner} | ${p.approvalReq} | ${p.kpi} | ${p.relatedSop} |`));
  push('');

  push('## 5. Master SOP Registry (24 SOP Prosedur Lengkap)');
  PHASE2_SOPS.forEach((s) => {
    push(`### ${s.id} — ${s.name} (v${s.version})`);
    push(`- **Departemen:** ${s.department} · **Owner:** ${s.owner} · **Rules:** ${s.businessRules}`);
    push(`- **Tujuan:** ${s.objective}`);
    push('- **Prosedur:**');
    s.procedure.forEach((step, idx) => push(`  ${idx + 1}. ${step}`));
    push(`- **Kontrol:** ${s.controlPoints} | **Approval:** ${s.approval} | **Bukti:** ${s.evidence}`);
    push('');
  });

  push('## 6. Master Business Rules Registry');
  push('| Rule ID | Nama | Kondisi | Aksi Sistem | Approval |');
  push('|---|---|---|---|---|');
  PHASE2_BUSINESS_RULES.forEach((r) => push(`| ${r.id} | ${r.name} | ${r.condition} | ${r.systemAction} | ${r.approval} |`));
  push('');

  push('## 7. Master KPI Registry (39 KPI)');
  push('| KPI ID | Kategori | Nama | Formula | Unit | Frekuensi | Target | Owner |');
  push('|---|---|---|---|---|---|---|---|');
  PHASE2_KPIS.forEach((k) => push(`| ${k.id} | ${k.category} | ${k.name} | ${k.formula} | ${k.unit} | ${k.frequency} | ${k.target} | ${k.owner} |`));
  push('');

  push('## 8. Application Sitemap & Screen Blueprint');
  PHASE2_SITEMAP.forEach((g) => push(`- **${g.group}:** ${g.modules.join(', ')}`));
  push('');
  push('| Screen ID | Modul | Nama Layar | Platform | Role |');
  push('|---|---|---|---|---|');
  PHASE2_SCREENS.forEach((sc) => push(`| ${sc.id} | ${sc.module} | ${sc.name} | ${sc.platform} | ${sc.role} |`));
  push('');

  push('## 9. User Journey (9 Peran)');
  PHASE2_USER_JOURNEYS.forEach((u) => push(`- **${u.role}** (${u.primaryPlatform}): ${u.steps.join(' → ')}`));
  push('');

  push('## 10. Database Entity Registry (49 Entitas)');
  push('| Tabel | Grup | PK | FK | Tujuan | Owner |');
  push('|---|---|---|---|---|---|');
  PHASE2_DB_ENTITIES.forEach((e) => push(`| ${e.name} | ${e.group} | ${e.pk} | ${e.fk} | ${e.purpose} | ${e.owner} |`));
  push('');

  push('## 11. User Role & Permission Matrix (17 Peran)');
  push('| Role | Scope | C | R | U | D | Submit | Approve | Reject | Export | Config |');
  push('|---|---|---|---|---|---|---|---|---|---|---|');
  PHASE2_RBAC_MATRIX.forEach((r) => push(`| ${r.role} | ${r.scope} | ${r.create} | ${r.read} | ${r.update} | ${r.delete} | ${r.submit} | ${r.approve} | ${r.reject} | ${r.export} | ${r.configure} |`));
  push('');

  push('## 12. Risk Register Fase 2 (18 Risiko)');
  push('| ID | Risiko | I | L | Level | Preventif | Owner | KPI |');
  push('|---|---|---|---|---|---|---|---|');
  PHASE2_RISKS.forEach((r) => push(`| ${r.id} | ${r.description} | ${r.impact} | ${r.likelihood} | ${r.level} | ${r.preventive} | ${r.owner} | ${r.monitoringKpi} |`));
  push('');

  push('## 13. Roadmap 22 Minggu [ASUMSI] & Development Backlog');
  PHASE2_WORKSTREAMS.forEach((w) => push(`- **${w.id}: ${w.name}** (${w.weeks}) — ${w.objective}`));
  push('');
  push('| ID | Epic | Item | Tier | Workstream |');
  push('|---|---|---|---|---|');
  PHASE2_BACKLOG.forEach((b) => push(`| ${b.id} | ${b.epic} | ${b.item} | ${b.tier} | ${b.workstream} |`));
  push('');

  push('## 14. QA & UAT Test Scenarios (12 Skenario)');
  push('| ID | Tipe | Skenario | Expected Result |');
  push('|---|---|---|---|');
  PHASE2_UAT_SCENARIOS.forEach((u) => push(`| ${u.id} | ${u.testType} | ${u.scenario} | ${u.expectedResult} |`));
  push('');

  push('## 15. Quality Control Log & 30 Deliverable Fase 2');
  PHASE2_QC_AUDIT.forEach((q) => push(`- **${q.id} (${q.category}):** ${q.issue} → *Rekomendasi:* ${q.recommendation}`));
  push('');
  push('| Kode | Deliverable | Tier | Owner | Status |');
  push('|---|---|---|---|---|');
  PHASE2_DELIVERABLES.forEach((d) => push(`| ${d.code} | ${d.title} | ${d.tier} | ${d.owner} | ${p2State.deliverableStatuses[d.code] || d.defaultStatus} |`));
  push('');

  push('## 16. Exit Criteria (18 Indikator) & Transisi Fase 3');
  PHASE2_EXIT_CRITERIA.forEach((e) => {
    const done = !!p2State.exitCriteriaStatuses[e.id];
    push(`- [${done ? 'x' : ' '}] ${e.text} ${e.official ? '(Exit Criteria Resmi)' : ''}`);
  });
  push('');
  push('### Area Ditunda ke Fase 3 — Enterprise Management System');
  PHASE3_TRANSITION_ITEMS.forEach((t) => push(`${t.no}. **${t.area}** — ${t.readinessFromF2}`));
  push('');
  push(p2State.f2ApprovalName.trim() ? `**Disetujui oleh:** ${p2State.f2ApprovalName} (${p2State.f2ApprovalDate || '-'})` : '**Persetujuan Fase 2:** [BELUM DITANDATANGANI]');

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FnB-Coffee-BOS-Fase2-Operational-Control-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
