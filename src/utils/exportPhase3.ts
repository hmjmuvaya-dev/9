import {
  PHASE3_AUTHORITY_MATRIX,
  PHASE3_CHAPTER_INDEX,
  PHASE3_EXIT_CRITERIA,
  PHASE3_GAP_REGISTER,
  PHASE3_GOVERNANCE_PILLARS,
  PHASE3_OPERATING_CADENCE,
  PHASE3_PRINCIPLES,
  PHASE3_RACI_MATRIX,
  PHASE3_READINESS_ITEMS,
  PHASE4_HANDOVER_ITEMS,
} from '../data/phase3/foundationF3';
import {
  PHASE3_ACCOUNTING_MAPPINGS,
  PHASE3_COA_ACCOUNTS,
  PHASE3_MODULES,
} from '../data/phase3/domainsF3';
import { PHASE3_DIAGRAMS } from '../data/phase3/diagramsF3';
import {
  PHASE3_BUSINESS_RULES,
  PHASE3_KPIS,
  PHASE3_PROCESSES,
  PHASE3_SOPS,
} from '../data/phase3/processSopRulesKpiF3';
import {
  PHASE3_APP_PLATFORMS,
  PHASE3_DB_ENTITIES,
  PHASE3_INTEGRATION_MAP,
  PHASE3_RBAC_MATRIX,
  PHASE3_SCREENS,
  PHASE3_USER_STORIES,
} from '../data/phase3/appDbGovF3';
import {
  PHASE3_BACKLOG,
  PHASE3_DELIVERABLES,
  PHASE3_QC_CHECKLIST,
  PHASE3_RISKS,
  PHASE3_WORKSTREAMS,
} from '../data/phase3/roadmapDeliverablesF3';
import type { Phase3State } from '../types/phase3';

export function downloadPhase3Markdown(p3State: Phase3State, companyName?: string) {
  const lines: string[] = [];
  const push = (t = '') => lines.push(t);

  push('# FnB Coffee BOS — Phase 3: Enterprise Management Blueprint');
  push('**Versi:** 1.0 · **Fase:** 3 dari 5 · **Negara:** Indonesia · **Mata Uang:** Rupiah (IDR)');
  push(`**Perusahaan:** ${companyName?.trim() || '[BELUM TERSEDIA]'}`);
  push(`**Tanggal Ekspor:** ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`);
  push('');
  push('---');
  push('');

  push('## 1. STEP 1 — Analisis Kesiapan Masuk Fase 3');
  push('| ID | Kapabilitas Fase 1–2 | Sumber | Status Validasi | Bukti Wajib |');
  push('|---|---|---|---|---|');
  PHASE3_READINESS_ITEMS.forEach((r) => {
    const ok = p3State.readinessVerified[r.id] ?? r.defaultVerified;
    push(`| ${r.id} | ${r.capability} | ${r.sourcePhase} | ${ok ? 'Terverifikasi' : 'Belum Diverifikasi'} | ${r.evidenceRequired} |`);
  });
  push('');

  push('## 2. STEP 2 — Gap Register (Fase 2 → Fase 3)');
  push('| Gap ID | Domain | Deskripsi | Risiko | Status | Owner | Target |');
  push('|---|---|---|---|---|---|---|');
  PHASE3_GAP_REGISTER.forEach((g) => {
    const st = p3State.gapStatuses[g.id] || g.defaultStatus;
    push(`| ${g.id} | ${g.domain} | ${g.description} | ${g.riskLevel} | ${st} | ${g.owner} | ${g.targetResolution} |`);
  });
  push('');

  push('## 3. Prinsip Dasar & Tata Kelola Enterprise');
  push(`**Prinsip:** ${PHASE3_PRINCIPLES.join(' · ')}`);
  push('');
  push('| Pilar | Ruang Lingkup | Aturan Inti |');
  push('|---|---|---|');
  PHASE3_GOVERNANCE_PILLARS.forEach((p) => push(`| ${p.pillar} | ${p.scope} | ${p.rules} |`));
  push('');

  push('## 4. Matriks RACI & Authority Matrix');
  push('| Domain | Aktivitas | Owner/CEO | CFO | COO | HR | Mkt | Store | Prod |');
  push('|---|---|---|---|---|---|---|---|---|');
  PHASE3_RACI_MATRIX.forEach((r) => push(`| ${r.domain} | ${r.activity} | ${r.ownerCeo} | ${r.cfo} | ${r.coo} | ${r.hr} | ${r.marketing} | ${r.storeMgr} | ${r.prodMgr} |`));
  push('');
  push('| Transaksi | Initiator | Reviewer | Approver | Kebijakan Batas | Eskalasi |');
  push('|---|---|---|---|---|---|');
  PHASE3_AUTHORITY_MATRIX.forEach((a) => push(`| ${a.transaction} | ${a.initiator} | ${a.reviewer} | ${a.approver} | ${a.limitPolicy} | ${a.escalation} |`));
  push('');

  push('## 5. Peta Struktur 121 Bab (PART I – PART XIV)');
  push('| Part | Judul | Bab | Fokus |');
  push('|---|---|---|---|');
  PHASE3_CHAPTER_INDEX.forEach((c) => push(`| ${c.part} | ${c.title} | ${c.chapters} | ${c.focus} |`));
  push('');

  push('## 6. Diagram Arsitektur & Proses (Mermaid)');
  PHASE3_DIAGRAMS.forEach((d) => {
    push(`### ${d.title}`);
    push(d.description);
    push('```mermaid');
    push(d.code);
    push('```');
    push('');
  });

  push('## 7. Spesifikasi 8 Modul Enterprise (Standar 28 Poin)');
  PHASE3_MODULES.forEach((m) => {
    push(`### ${m.id} — ${m.name} (${m.refCodes}) [${m.tier}]`);
    push(`- **Tujuan:** ${m.purpose}`);
    push(`- **Workflow:** ${m.endToEndWorkflow}`);
    push(`- **Approval:** ${m.approvalRequirements}`);
    push(`- **Audit Trail:** ${m.auditTrail}`);
    push(`- **Integrasi:** ${m.integrationPoints.join(', ')}`);
    push(`- **KPI:** ${m.kpi.join(', ')}`);
    if (m.validationNote) push(`> ${m.validationNote}`);
    push('');
  });

  push('## 8. Chart of Accounts (Indonesia IDR) & 18 Accounting Mappings');
  push('| Kode | Akun | Kategori | Saldo Normal | Outlet Scoped | Catatan |');
  push('|---|---|---|---|---|---|');
  PHASE3_COA_ACCOUNTS.forEach((a) => push(`| ${a.code} | ${a.name} | ${a.category} | ${a.normalBalance} | ${a.outletScoped ? 'Ya' : 'Tidak'} | ${a.note} |`));
  push('');
  push('| ID | Transaksi | Sumber | Debit | Kredit | Trigger |');
  push('|---|---|---|---|---|---|');
  PHASE3_ACCOUNTING_MAPPINGS.forEach((m) => push(`| ${m.id} | ${m.transaction} | ${m.sourceModule} | ${m.debitAccount} | ${m.creditAccount} | ${m.trigger} |`));
  push('');

  push('## 9. Ritme Enterprise Operating System (PART IX)');
  PHASE3_OPERATING_CADENCE.forEach((c) => push(`- **${c.cadence} (${c.chapterRef}) — ${c.title}** | Owner: ${c.owner} | Agenda: ${c.agenda.join('; ')}`));
  push('');

  push('## 10. 8 Proses End-to-End & 16 SOP');
  push('| ID | Proses | Owner | Approval | KPI | SOP |');
  push('|---|---|---|---|---|---|');
  PHASE3_PROCESSES.forEach((p) => push(`| ${p.id} | ${p.name} | ${p.owner} | ${p.approval} | ${p.kpi} | ${p.relatedSop} |`));
  push('');
  PHASE3_SOPS.forEach((s) => {
    push(`### ${s.id} — ${s.name}`);
    push(`PIC: ${s.pic} · Control: ${s.controlPoint} · Form: ${s.relatedForm}`);
    s.procedure.forEach((st, i) => push(`${i + 1}. ${st}`));
    push('');
  });

  push('## 11. 18 Business Rules & 36 Enterprise KPI');
  push('| Rule | Nama | Kondisi | Aksi | Approval |');
  push('|---|---|---|---|---|');
  PHASE3_BUSINESS_RULES.forEach((r) => push(`| ${r.id} | ${r.name} ${r.tag || ''} | ${r.condition} | ${r.action} | ${r.approval} |`));
  push('');
  push('| KPI ID | Kategori | Nama | Formula | Unit | Target | Owner |');
  push('|---|---|---|---|---|---|---|');
  PHASE3_KPIS.forEach((k) => push(`| ${k.id} | ${k.category} | ${k.name} | ${k.formula} | ${k.unit} | ${k.target} | ${k.owner} |`));
  push('');

  push('## 12. Aplikasi (7 Platform), Integrasi, User Stories & 40 Tabel DB');
  PHASE3_APP_PLATFORMS.forEach((p) => push(`- **${p.platform}:** ${p.modules.join(', ')}`));
  push('');
  push('| Screen | Platform | Nama | Validasi |');
  push('|---|---|---|---|');
  PHASE3_SCREENS.forEach((s) => push(`| ${s.id} | ${s.platform} | ${s.name} | ${s.validation} |`));
  push('');
  push('| Dari | Ke | Data | Frekuensi | Kontrol |');
  push('|---|---|---|---|---|');
  PHASE3_INTEGRATION_MAP.forEach((i) => push(`| ${i.from} | ${i.to} | ${i.data} | ${i.frequency} | ${i.control} |`));
  push('');
  push('| ID | Role | User Story | Tier |');
  push('|---|---|---|---|');
  PHASE3_USER_STORIES.forEach((u) => push(`| ${u.id} | ${u.role} | ${u.story} | ${u.tier} |`));
  push('');
  push('| ID | Tabel | Grup | PK | FK | Tujuan |');
  push('|---|---|---|---|---|---|');
  PHASE3_DB_ENTITIES.forEach((e) => push(`| ${e.id} | ${e.name} | ${e.group} | ${e.pk} | ${e.fk} | ${e.purpose} |`));
  push('');

  push('## 13. RBAC Enterprise (14 Peran)');
  push('| Role | Scope | Finance | Payroll | CRM/Loyalty | Marketing | BI | Production | SoD |');
  push('|---|---|---|---|---|---|---|---|---|');
  PHASE3_RBAC_MATRIX.forEach((r) => push(`| ${r.role} | ${r.scope} | ${r.finance} | ${r.payroll} | ${r.crmLoyalty} | ${r.marketing} | ${r.biOutlet} | ${r.production} | ${r.sodNote} |`));
  push('');

  push('## 14. Roadmap 28 Minggu [ASUMSI], Risiko & Backlog');
  PHASE3_WORKSTREAMS.forEach((w) => push(`- **${w.id}: ${w.name}** (${w.weeks}) — ${w.objective}`));
  push('');
  push('| Risk ID | Domain | Risiko | I | L | Level | Preventif | Owner |');
  push('|---|---|---|---|---|---|---|---|');
  PHASE3_RISKS.forEach((r) => push(`| ${r.id} | ${r.domain} | ${r.description} | ${r.impact} | ${r.likelihood} | ${r.level} | ${r.preventive} | ${r.owner} |`));
  push('');
  push('| ID | WS | Epic | Item | Tier | Kriteria |');
  push('|---|---|---|---|---|---|');
  PHASE3_BACKLOG.forEach((b) => push(`| ${b.id} | ${b.workstream} | ${b.epic} | ${b.item} | ${b.tier} | ${b.criteria} |`));
  push('');

  push('## 15. Quality Control (20 Poin) & 28 Master Deliverables');
  PHASE3_QC_CHECKLIST.forEach((q) => push(`- ${q.no}. **${q.question}** — ${q.status} (${q.evidence})`));
  push('');
  push('| Kode | Deliverable | Output | Tier | Owner | Status |');
  push('|---|---|---|---|---|---|');
  PHASE3_DELIVERABLES.forEach((d) => push(`| ${d.code} | ${d.title} | ${d.outputType} | ${d.tier} | ${d.owner} | ${p3State.deliverableStatuses[d.code] || d.defaultStatus} |`));
  push('');

  push('## 16. Exit Criteria (18 Indikator) & Handover Fase 4');
  PHASE3_EXIT_CRITERIA.forEach((c) => {
    const done = !!p3State.exitCriteriaStatuses[c.id];
    push(`- [${done ? 'x' : ' '}] (${c.category}) ${c.text} ${c.official ? '(Resmi)' : ''}`);
  });
  push('');
  PHASE4_HANDOVER_ITEMS.forEach((h) => push(`${h.no}. **${h.area}** — ${h.readinessFromF3}`));
  push('');
  push(p3State.f3ApprovalName.trim() ? `**Disetujui oleh:** ${p3State.f3ApprovalName} (${p3State.f3ApprovalDate || '-'})` : '**Persetujuan Fase 3:** [BELUM DITANDATANGANI]');

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FnB-Coffee-BOS-Fase3-Enterprise-Management-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
