import {
  PHASE3_AUTHORITY_MATRIX,
  PHASE3_GOVERNANCE_PILLARS,
  PHASE3_OPERATING_CADENCE,
  PHASE3_PRINCIPLES,
  PHASE3_RACI_MATRIX,
} from '../../../data/phase3/foundationF3';

function raciClass(v: string) {
  if (v.includes('A')) return 'text-[#6F3E1D] font-bold';
  if (v.includes('R')) return 'text-[#166534] font-semibold';
  if (v === 'C') return 'text-[#1D4ED8] font-medium';
  return 'text-[#98A2B3]';
}

export function Phase3FoundationOrgView() {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#6F3E1D]">
          PART I (Bab 1–4) & PART IX (Bab 66–70) · Fondasi & Ritme Manajemen
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          Enterprise Foundation, Governance & Operating System
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[70ch]">
          Tata kelola perusahaan, pembagian peran lintas C-level & unit usaha (RACI), matriks wewenang, serta ritme rapat manajemen harian hingga bulanan.
        </p>
      </div>

      {/* 8 Principles */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
        <h2 className="text-base font-semibold text-[#17191C]">8 Prinsip Dasar Enterprise (Bagian 2.1)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-xs">
          {PHASE3_PRINCIPLES.map((pr, idx) => (
            <div key={pr} className="border border-[#E4E7EC] rounded-md p-3 bg-[#FAFAFB]">
              <span className="font-mono text-[11px] text-[#6F3E1D]">{String(idx + 1).padStart(2, '0')}</span>
              <p className="font-semibold text-[#17191C] mt-0.5">{pr}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Governance Pillars */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">6 Pilar Tata Kelola Enterprise (Bab 4)</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y divide-[#E4E7EC]">
          {PHASE3_GOVERNANCE_PILLARS.map((g) => (
            <div key={g.pillar} className="p-5 md:border-r border-[#E4E7EC]">
              <h3 className="text-sm font-semibold text-[#17191C]">{g.pillar}</h3>
              <p className="text-[11px] font-mono text-[#6F3E1D] mt-1">{g.scope}</p>
              <p className="text-xs text-[#525866] mt-2">{g.rules}</p>
            </div>
          ))}
        </div>
      </div>

      {/* RACI Matrix */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Enterprise Responsibility Matrix — RACI (F3-D03)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            R = Responsible · A = Accountable · C = Consulted · I = Informed
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Domain</th>
                <th className="px-4 py-3 font-semibold text-[#17191C]">Aktivitas Kunci</th>
                <th className="px-3 py-3 font-semibold text-[#17191C] text-center whitespace-nowrap">Owner/CEO</th>
                <th className="px-3 py-3 font-semibold text-[#17191C] text-center">CFO</th>
                <th className="px-3 py-3 font-semibold text-[#17191C] text-center">COO</th>
                <th className="px-3 py-3 font-semibold text-[#17191C] text-center">HR</th>
                <th className="px-3 py-3 font-semibold text-[#17191C] text-center">Mkt</th>
                <th className="px-3 py-3 font-semibold text-[#17191C] text-center">Store</th>
                <th className="px-3 py-3 font-semibold text-[#17191C] text-center">Prod</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE3_RACI_MATRIX.map((r) => (
                <tr key={r.activity} className="hover:bg-[#FAFAFB]">
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#6F3E1D] whitespace-nowrap">{r.domain}</td>
                  <td className="px-4 py-2.5 font-medium text-[#17191C]">{r.activity}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${raciClass(r.ownerCeo)}`}>{r.ownerCeo}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${raciClass(r.cfo)}`}>{r.cfo}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${raciClass(r.coo)}`}>{r.coo}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${raciClass(r.hr)}`}>{r.hr}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${raciClass(r.marketing)}`}>{r.marketing}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${raciClass(r.storeMgr)}`}>{r.storeMgr}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${raciClass(r.prodMgr)}`}>{r.prodMgr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Authority Matrix */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Enterprise Authority Matrix (F3-D04)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Batas nominal rupiah (IDR) dikonfigurasi oleh manajemen sesuai skala perusahaan [ASUMSI].
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                <th className="px-4 py-3 font-semibold text-[#17191C]">Transaksi Strategis</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Initiator</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Reviewer</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Approver</th>
                <th className="px-4 py-3 font-semibold text-[#17191C]">Kebijakan Batas</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Eskalasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE3_AUTHORITY_MATRIX.map((a) => (
                <tr key={a.transaction} className="hover:bg-[#FAFAFB] align-top">
                  <td className="px-4 py-2.5 font-semibold text-[#17191C]">{a.transaction}</td>
                  <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">{a.initiator}</td>
                  <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">{a.reviewer}</td>
                  <td className="px-4 py-2.5 text-[#6F3E1D] font-medium whitespace-nowrap">{a.approver}</td>
                  <td className="px-4 py-2.5 text-[#374151]">{a.limitPolicy}</td>
                  <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">{a.escalation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Operating System Cadence (PART IX) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#17191C]">
            Ritme Enterprise Operating System (PART IX — Bab 66–70)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Siklus manajemen yang mengubah dashboard & laporan menjadi tindakan korektif nyata.
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {PHASE3_OPERATING_CADENCE.map((c) => (
            <div key={c.chapterRef} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
              <div className="border-b border-[#E4E7EC] pb-2.5">
                <p className="text-[11px] font-mono text-[#6F3E1D]">
                  {c.chapterRef} · {c.cadence} · Owner: {c.owner}
                </p>
                <h3 className="text-sm font-semibold text-[#17191C] mt-0.5">{c.title}</h3>
                <p className="text-[11px] text-[#6E7687] mt-0.5">Peserta: {c.participants}</p>
              </div>
              <ul className="list-disc list-inside text-xs text-[#374151] space-y-1">
                {c.agenda.map((ag) => (
                  <li key={ag}>{ag}</li>
                ))}
              </ul>
              <div className="pt-2 border-t border-[#F2F4F7] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[11px] font-semibold text-[#6E7687]">Input: </span>
                  <span className="text-[#374151]">{c.inputs}</span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-[#6E7687]">Output: </span>
                  <span className="text-[#166534]">{c.outputs}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
