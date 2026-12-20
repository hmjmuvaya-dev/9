import type { Phase4State } from '../types/phase4';
import {
  PHASE4_DOMAINS,
  PHASE4_EXEC_SUMMARY,
  PHASE4_OPEN_DECISIONS,
  PHASE4_PRINCIPLES,
  PHASE4_READINESS_ITEMS,
  PHASE4_STRATEGIC_OBJECTIVES,
} from '../data/phase4/strategyDomainsF4';
import {
  PHASE4_BUSINESS_RULES,
  PHASE4_ORG_ROLES,
  PHASE4_PROCESSES,
  PHASE4_SOPS,
} from '../data/phase4/orgProcessRulesSopF4';
import {
  PHASE4_API_REGISTRY,
  PHASE4_DB_ENTITIES,
  PHASE4_FEATURES,
  PHASE4_KPIS,
} from '../data/phase4/techDataKpiF4';
import {
  PHASE4_DELIVERABLES,
  PHASE4_EPICS,
  PHASE4_EXIT_CRITERIA,
  PHASE4_QC_CHECKS,
  PHASE4_REQUIREMENTS,
  PHASE4_RISKS,
  PHASE4_WORKSTREAMS,
} from '../data/phase4/prdRoadmapDelivF4';

export function buildPhase4Markdown(p4State: Phase4State, companyName?: string): string {
  const name = companyName?.trim() || 'Organisasi Coffee BOS [Belum Diisi]';
  const lines: string[] = [];

  lines.push(`# FnB Coffee BOS — Blueprint Fase 4: Advanced Platform`);
  lines.push(`> Entitas / Referensi: **${name}**`);
  lines.push(`> Status Kesiapan: **${PHASE4_EXEC_SUMMARY.readinessAssessment.label}**`);
  lines.push('');

  lines.push(`## 1. Executive Summary`);
  lines.push(`- **Posisi Fase 4**: ${PHASE4_EXEC_SUMMARY.position}`);
  lines.push(`- **Visi Platform**: ${PHASE4_EXEC_SUMMARY.vision}`);
  lines.push(`- **Ringkasan Keputusan Eksekutif**: ${PHASE4_EXEC_SUMMARY.executiveDecisionSummary}`);
  lines.push(`- **Kompleksitas**: ${PHASE4_EXEC_SUMMARY.complexitySummary}`);
  lines.push('');

  lines.push(`### Prasyarat Fase 3 (Readiness Verification)`);
  lines.push(`| ID | Kategori | Severity | Status | Prasyarat |`);
  lines.push(`|---|---|---|---|---|`);
  for (const r of PHASE4_READINESS_ITEMS) {
    const ok = p4State.readinessVerified[r.id] ?? r.defaultVerified;
    lines.push(`| ${r.id} | ${r.category} | ${r.severity} | ${ok ? 'Terverifikasi' : 'Belum'} | ${r.requirement} |`);
  }
  lines.push('');

  lines.push(`### 7 Prinsip Pengembangan`);
  for (const p of PHASE4_PRINCIPLES) {
    lines.push(`- **${p.code} ${p.title}**: ${p.detail}`);
  }
  lines.push('');

  lines.push(`### 10 Tujuan Strategis`);
  for (const o of PHASE4_STRATEGIC_OBJECTIVES) {
    lines.push(`- **${o.id} ${o.title}** (${o.domainRef}): ${o.description} — _Ukuran_: ${o.outcomeMeasure}`);
  }
  lines.push('');

  lines.push(`### Open Decisions & Trade-Off`);
  for (const d of PHASE4_OPEN_DECISIONS) {
    lines.push(`- **${d.id} [${d.tag}] ${d.topic}** (${d.owner}): ${d.recommendation}`);
    const note = p4State.decisionNotes[d.id];
    if (note) {
      lines.push(`  - _Catatan lokal_: ${note}`);
    }
  }
  lines.push('');

  lines.push(`## 2. 8 Domain Utama (A–H)`);
  for (const dom of PHASE4_DOMAINS) {
    lines.push(`### Domain ${dom.id} — ${dom.title}`);
    lines.push(`${dom.summary}`);
    for (const c of dom.capabilities) {
      const m = c.marker ? ` [${c.marker}]` : '';
      lines.push(`- **${c.code} ${c.title}${m}**: ${c.objective}`);
    }
    lines.push('');
  }

  lines.push(`## 3. Organisasi (${PHASE4_ORG_ROLES.length} Role), Proses (${PHASE4_PROCESSES.length}), Rules (${PHASE4_BUSINESS_RULES.length}), SOP (${PHASE4_SOPS.length})`);
  lines.push(`### Proses End-to-End`);
  for (const p of PHASE4_PROCESSES) {
    lines.push(`- **${p.code} ${p.name}** (${p.domain}, Owner: ${p.owner}) — SLA: ${p.slaTarget}`);
  }
  lines.push('');
  lines.push(`### Business Rules`);
  for (const b of PHASE4_BUSINESS_RULES) {
    lines.push(`- **${b.id} ${b.title}**: ${b.statement}`);
  }
  lines.push('');
  lines.push(`### SOP Inti`);
  for (const s of PHASE4_SOPS) {
    lines.push(`- **${s.id} ${s.title}** (${s.owner}, ${s.frequency}) — SLA: ${s.sla}`);
  }
  lines.push('');

  lines.push(`## 4. Data (${PHASE4_DB_ENTITIES.length} Entitas) & API (${PHASE4_API_REGISTRY.length} Endpoint)`);
  lines.push(`| Entitas | Grup | Isolasi Tenant | Owner |`);
  lines.push(`|---|---|---|---|`);
  for (const e of PHASE4_DB_ENTITIES) {
    lines.push(`| \`${e.name}\` | ${e.group} | ${e.tenantScope} | ${e.owner} |`);
  }
  lines.push('');

  lines.push(`## 5. Fitur (${PHASE4_FEATURES.length}), KPI (${PHASE4_KPIS.length}) & PRD (${PHASE4_REQUIREMENTS.length})`);
  for (const k of PHASE4_KPIS) {
    lines.push(`- **${k.id} ${k.name}** (${k.category}): \`${k.formula}\` — Target: ${k.target}`);
  }
  lines.push('');

  lines.push(`## 6. Roadmap (${PHASE4_WORKSTREAMS.length} Workstreams), Backlog (${PHASE4_EPICS.length} Epics) & Risiko (${PHASE4_RISKS.length})`);
  for (const w of PHASE4_WORKSTREAMS) {
    lines.push(`- **${w.id} ${w.name}** (${w.window}): ${w.deliverables} — Gate: ${w.gateCriteria}`);
  }
  lines.push('');
  for (const r of PHASE4_RISKS) {
    lines.push(`- **${r.id} [${r.impact * r.likelihood}] ${r.title}** (${r.category}, ${r.owner}): ${r.mitigation}`);
  }
  lines.push('');

  lines.push(`## 7. 40 Final Deliverables`);
  lines.push(`| Kode | Kategori | Deliverable | Status | Owner |`);
  lines.push(`|---|---|---|---|---|`);
  for (const d of PHASE4_DELIVERABLES) {
    const st = p4State.deliverableStatus[d.code] ?? d.defaultStatus;
    lines.push(`| ${d.code} | ${d.category} | ${d.title} | ${st} | ${d.owner} |`);
  }
  lines.push('');

  lines.push(`## 8. Evaluasi Kualitas (18 Poin)`);
  lines.push(`| ID | Kriteria | Status | Gap | Rekomendasi |`);
  lines.push(`|---|---|---|---|---|`);
  for (const q of PHASE4_QC_CHECKS) {
    lines.push(`| ${q.id} | ${q.criterion} | ${q.status} | ${q.gap} | ${q.recommendation} |`);
  }
  lines.push('');

  lines.push(`## 9. Exit Criteria & Sign-Off`);
  for (const ec of PHASE4_EXIT_CRITERIA) {
    const ok = Boolean(p4State.exitChecks[ec.id]);
    lines.push(`- [${ok ? 'x' : ' '}] **${ec.id} (${ec.gate})**: ${ec.description}`);
  }
  lines.push('');
  for (const [role, sig] of Object.entries(p4State.signOff)) {
    lines.push(`- **${role}**: ${sig.name || '—'} | ${sig.date || '—'} | ${sig.approved ? 'Disetujui' : 'Menunggu'}`);
  }

  return lines.join('\n');
}

export function downloadPhase4Markdown(p4State: Phase4State, companyName?: string): void {
  const md = buildPhase4Markdown(p4State, companyName);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'fnb-coffee-bos-fase4-advanced-platform.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
