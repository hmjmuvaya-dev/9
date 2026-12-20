import type { DevF1State } from '../types/devf1';
import {
  DEV_F1_CHAPTERS,
  DEV_F1_META,
  DEV_F1_MODULES,
  DEV_F1_MVP_SCOPE,
  DEV_F1_OPEN_QUESTIONS,
  DEV_F1_PROCESSES,
} from '../data/devf1/foundationDevF1';
import {
  DEV_F1_APIS,
  DEV_F1_ENTITIES,
  DEV_F1_RULES,
  DEV_F1_STACK,
  DEV_F1_WORKFLOWS,
} from '../data/devf1/techControlUxDevF1';
import {
  DEV_F1_BACKLOG,
  DEV_F1_DELIVERABLES,
  DEV_F1_EXIT_CRITERIA,
  DEV_F1_NFRS,
  DEV_F1_ROADMAP,
  DEV_F1_TEST_SCENARIOS,
} from '../data/devf1/deliveryDevF1';

export function buildDevF1Markdown(df1State: DevF1State): string {
  const exitDone = DEV_F1_EXIT_CRITERIA.filter((_, i) => Boolean(df1State.exitChecks[`EC-${i + 1}`])).length;
  const officialStatus = exitDone === DEV_F1_EXIT_CRITERIA.length ? 'READY FOR SIGN-OFF' : 'PENDING APPROVAL';

  const lines: string[] = [
    `# ${DEV_F1_META.title}`,
    `> **Tahapan:** ${DEV_F1_META.phaseLabel}`,
    `> **Status Resmi:** ${officialStatus} (${exitDone}/${DEV_F1_EXIT_CRITERIA.length} Exit Criteria)`,
    `> **Sumber:** ${DEV_F1_META.sourceBlueprint}`,
    `> **Filosofi:** ${DEV_F1_META.philosophy}`,
    '',
    `## Ringkasan 17 Bab`,
    ...DEV_F1_CHAPTERS.map((c) => `- Bab ${c.num} — **${c.title}** (\`${c.folder}/${c.docFile}\`): ${c.summary}`),
    '',
    `## Pertanyaan Terbuka & Klarifikasi`,
    ...DEV_F1_OPEN_QUESTIONS.map((q) => `- **${q.id} [${q.tag}] ${q.topic}**: ${q.question}`),
    '',
    `## Proses Bisnis Utama (${DEV_F1_PROCESSES.length})`,
    ...DEV_F1_PROCESSES.map((p) => `- **${p.id} ${p.name}** (Owner: ${p.owner}) — Modul: ${p.relatedModule}, SOP: ${p.relatedSop}, KPI: ${p.relatedKpi}`),
    '',
    `## Master Module Registry (${DEV_F1_MODULES.length})`,
    '| ID | Modul | Tier | Prioritas | Fase |',
    '|---|---|---|---|---|',
    ...DEV_F1_MODULES.map((m) => `| ${m.id} | ${m.name} | ${m.scopeTier} | ${m.priority} | ${m.phase} |`),
    '',
    `## MVP Scope`,
    ...DEV_F1_MVP_SCOPE.map((r) => `- [${r.priority}] **${r.module} — ${r.feature}** (${r.phase})`),
    '',
    `## Entitas Database (${DEV_F1_ENTITIES.length})`,
    ...DEV_F1_ENTITIES.map((e) => `- \`${e.entity}\` (${e.domain}) — PK: ${e.pk} | FK: ${e.fks}`),
    '',
    `## Stack Rekomendasi Teknis`,
    ...DEV_F1_STACK.map((s) => `- **${s.layer}**: ${s.recommendation} [${s.status}]`),
    '',
    `## Workflow & Business Rules`,
    ...DEV_F1_WORKFLOWS.map((w) => `- **${w.id} ${w.name}**: ${w.initiator} → ${w.approver}`),
    ...DEV_F1_RULES.map((r) => `- **${r.id} ${r.title}**: ${r.statement}`),
    '',
    `## API Endpoints (${DEV_F1_APIS.length})`,
    ...DEV_F1_APIS.map((a) => `- \`${a.method} ${a.endpoint}\` — ${a.purpose}`),
    '',
    `## NFR (${DEV_F1_NFRS.length})`,
    ...DEV_F1_NFRS.map((n) => `- **${n.id} (${n.category})**: ${n.requirement}`),
    '',
    `## Backlog (${DEV_F1_BACKLOG.length} Epics Inti)`,
    ...DEV_F1_BACKLOG.map((b) => `- **${b.id} ${b.epic} — ${b.feature}** (${b.priority}, ${b.phase})`),
    '',
    `## Test Scenarios (${DEV_F1_TEST_SCENARIOS.length})`,
    ...DEV_F1_TEST_SCENARIOS.map((t) => `- **${t.id} (${t.area})**: ${t.scenario}`),
    '',
    `## Roadmap 5 Fase`,
    ...DEV_F1_ROADMAP.map((p) => `- **${p.phase} — ${p.title}**: ${p.objective}`),
    '',
    `## 30 Final Deliverables`,
    '| No | Kode | Output | Path Dokumen | Status |',
    '|---|---|---|---|---|',
    ...DEV_F1_DELIVERABLES.map((d) => {
      const st = df1State.deliverableStatuses[d.code] ?? d.defaultStatus;
      return `| ${d.num} | ${d.code} | ${d.title} | \`${d.docPath}\` | ${st} |`;
    }),
    '',
    `## 15 Kriteria Kelulusan`,
    ...DEV_F1_EXIT_CRITERIA.map((ec, i) => `- [${df1State.exitChecks[`EC-${i + 1}`] ? 'x' : ' '}] ${ec}`),
  ];

  return lines.join('\n');
}

export function downloadDevF1Markdown(df1State: DevF1State): void {
  const md = buildDevF1Markdown(df1State);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'fnb-coffee-bos-dev-fase1-system-foundation.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
