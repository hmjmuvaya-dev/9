import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Presentation,
  RefreshCw,
  Send,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import { HorizonHeaderArt } from '../ui5/HorizonHeaderArt';

type AnalysisMode = 'summary' | 'extract' | 'qa';

interface SummaryResult {
  title: string;
  documentType: string;
  language: string;
  executiveSummary: string;
  keyPoints: string[];
  risksOrNotes: string[];
}

interface ExtractResult {
  documentTitle: string;
  metrics: { label: string; value: string; context: string }[];
  entities: { category: string; name: string; detail: string }[];
  dates: { label: string; date: string }[];
  tables: { title: string; columns: string[]; rows: string[][] }[];
  actionItems: string[];
}

interface QaTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface SelectedFileState {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64: string;
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const LABEL_BY_EXT: Record<string, string> = {
  pdf: 'PDF Document',
  docx: 'Word (DOCX)',
  xlsx: 'Excel (XLSX)',
  pptx: 'PowerPoint (PPTX)',
};

const MAX_BYTES = 20 * 1024 * 1024;

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function csvCell(val: string): string {
  const safe = String(val ?? '');
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function downloadTableCsv(title: string, columns: string[], rows: string[][]) {
  const lines = [
    columns.map(csvCell).join(','),
    ...rows.map((r) => columns.map((_, i) => csvCell(r[i] ?? '')).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'data-ekstrak';
  a.href = url;
  a.download = `${slug}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function fileIcon(ext: string) {
  if (ext === 'xlsx') return FileSpreadsheet;
  if (ext === 'pptx') return Presentation;
  return FileText;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas di browser.'));
    reader.readAsDataURL(file);
  });
}

const STARTER_QUESTIONS = [
  'Apa kesimpulan utama dan angka paling penting di dokumen ini?',
  'Daftar semua biaya, harga, atau nominal yang disebutkan.',
  'Apakah ada risiko, tenggat waktu, atau kewajiban yang perlu diperhatikan?',
];

export function MvpDocAnalyzerView() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<SelectedFileState | null>(null);
  const [mode, setMode] = useState<AnalysisMode>('summary');
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [extracted, setExtracted] = useState<ExtractResult | null>(null);
  const [qaHistory, setQaHistory] = useState<QaTurn[]>([]);
  const [question, setQuestion] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [lastTransport, setLastTransport] = useState<'inline' | 'files_api' | null>(null);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    const ext = getExt(file.name);
    const resolvedMime = MIME_BY_EXT[ext];
    if (!resolvedMime) {
      setError('Format tidak didukung. Pilih file PDF (.pdf), Word (.docx), Excel (.xlsx), atau PowerPoint (.pptx).');
      return;
    }
    if (file.size === 0) {
      setError('Berkas kosong.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Ukuran file melebihi batas maksimum 20 MB.');
      return;
    }

    try {
      const dataBase64 = await readFileAsBase64(file);
      setSelectedFile({
        fileName: file.name,
        mimeType: resolvedMime,
        sizeBytes: file.size,
        dataBase64,
      });
      setSummary(null);
      setExtracted(null);
      setQaHistory([]);
      setLastTransport(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat file.');
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setSummary(null);
    setExtracted(null);
    setQaHistory([]);
    setQuestion('');
    setError(null);
    setLastTransport(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const runAnalysis = async (targetMode: AnalysisMode, customQuestion?: string) => {
    if (!selectedFile) {
      setError('Unggah dokumen terlebih dahulu sebelum menjalankan analisis.');
      return;
    }
    const qText = (customQuestion ?? question).trim();
    if (targetMode === 'qa' && !qText) {
      setError('Tulis pertanyaan mengenai isi dokumen terlebih dahulu.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const resp = await authFetch('/api/ai/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile.fileName,
          mimeType: selectedFile.mimeType,
          dataBase64: selectedFile.dataBase64,
          mode: targetMode,
          ...(targetMode === 'qa'
            ? {
                question: qText,
                history: qaHistory.slice(-6),
              }
            : {}),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json.error || 'Gagal menganalisis dokumen.');
      }

      setLastTransport(json.transport === 'files_api' ? 'files_api' : 'inline');
      if (targetMode === 'summary') {
        setSummary(json.result as SummaryResult);
      } else if (targetMode === 'extract') {
        setExtracted(json.result as ExtractResult);
      } else {
        const answer = String(json.result?.answer || '');
        setQaHistory((prev) => [
          ...prev,
          { role: 'user', text: qText },
          { role: 'assistant', text: answer },
        ]);
        setQuestion('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menganalisis dokumen.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopySummary = async () => {
    if (!summary) return;
    const text = [
      `# ${summary.title}`,
      `${summary.documentType} · ${summary.language}`,
      '',
      summary.executiveSummary,
      '',
      '## Poin Kunci',
      ...summary.keyPoints.map((p) => `- ${p}`),
      ...(summary.risksOrNotes.length > 0
        ? ['', '## Catatan & Risiko', ...summary.risksOrNotes.map((r) => `- ${r}`)]
        : []),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const ext = selectedFile ? getExt(selectedFile.fileName) : '';
  const SelectedIcon = fileIcon(ext);

  return (
    <div className="space-y-3.5">
      {/* SAP Fiori Morning Horizon Hero Header */}
      <section className="sap-hero-header px-5 py-3.5">
        <HorizonHeaderArt />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-medium text-white/80">
              Enterprise & Lanjutan · Pemrosesan Dokumen
            </p>
            <h1 className="text-[20px] leading-tight font-bold tracking-tight text-white">
              Analisis Dokumen & File
            </h1>
            <p className="text-[12px] text-white/85">
              Ringkasan eksekutif, ekstraksi data terstruktur, dan tanya-jawab untuk PDF, Word, Excel, dan PowerPoint
              <span className="mx-1.5 opacity-60" aria-hidden="true">·</span>
              <span className="tabular-nums">Maks. 20 MB</span>
            </p>
          </div>

          <div className="flex items-center gap-0.5 p-0.5 bg-white/15 backdrop-blur-md border border-white/25 rounded-md shrink-0">
            {(
              [
                { id: 'summary', label: 'Ringkasan Kunci' },
                { id: 'extract', label: 'Ekstrak Data' },
                { id: 'qa', label: 'Tanya Jawab' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`h-7 px-2.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === item.id
                    ? 'bg-white text-[#00479E] shadow-sm'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-lg text-xs text-[#AA0808] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {/* File Upload Dropzone */}
      <section className="sap-card p-3.5 space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.xlsx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="sr-only"
          id="doc-upload-input"
        />

        {!selectedFile ? (
          <label
            htmlFor="doc-upload-input"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void handleFile(e.dataTransfer.files?.[0]);
            }}
            className={`flex flex-col items-center justify-center gap-2 p-6 rounded-lg border-2 border-dashed cursor-pointer transition-colors text-center ${
              dragging
                ? 'border-[#0064D9] bg-[#EBF5FF]'
                : 'border-[#BCC3CA] bg-[#F5F6F7] hover:border-[#0064D9] hover:bg-[#F5F9FF]'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-white border border-[#D5DADD] text-[#0064D9] flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[13px] font-semibold text-[#1D2D3E]">
                Tarik & lepas file di sini, atau klik untuk memilih berkas
              </p>
              <p className="text-[11px] text-[#556B82]">
                PDF · Word (.docx) · Excel (.xlsx) · PowerPoint (.pptx) · hingga 20 MB
              </p>
            </div>
          </label>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-[#F5F6F7] border border-[#D5DADD]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-md bg-[#EBF5FF] text-[#0064D9] flex items-center justify-center shrink-0">
                <SelectedIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#1D2D3E] truncate">
                  {selectedFile.fileName}
                </p>
                <p className="text-[11px] text-[#556B82] tabular-nums">
                  {LABEL_BY_EXT[ext] || ext.toUpperCase()}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {formatBytes(selectedFile.sizeBytes)}
                  {lastTransport && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {lastTransport === 'files_api' ? 'Files API (>10 MB)' : 'Inline Data'}
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {mode !== 'qa' && (
                <button
                  type="button"
                  onClick={() => void runAnalysis(mode)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs sap-btn-emphasized disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  {loading
                    ? 'Menganalisis...'
                    : mode === 'summary'
                      ? 'Buat Ringkasan'
                      : 'Ekstrak Data'}
                </button>
              )}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={loading}
                className="h-8 px-2.5 text-xs sap-btn-default disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                Ganti File
              </button>
              <button
                type="button"
                onClick={clearFile}
                disabled={loading}
                title="Hapus file"
                aria-label="Hapus file"
                className="h-8 w-8 inline-flex items-center justify-center rounded-md text-[#475E75] hover:text-[#AA0808] hover:bg-[#FFF3F3] disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Summary Mode Result */}
      {mode === 'summary' && selectedFile && (
        loading && !summary ? (
          <div className="sap-card p-4 space-y-2.5 animate-pulse">
            <div className="h-4 w-1/3 bg-[#EAECEE] rounded" />
            <div className="h-3.5 w-full bg-[#EAECEE] rounded" />
            <div className="h-3.5 w-5/6 bg-[#EAECEE] rounded" />
            <div className="h-3.5 w-2/3 bg-[#EAECEE] rounded" />
          </div>
        ) : summary ? (
          <div className="space-y-3.5">
            <div className="sap-card p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2.5 pb-2.5 border-b border-[#EAECEE]">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold text-[#1D2D3E]">{summary.title}</h2>
                  <p className="text-[11px] text-[#556B82] mt-0.5">
                    {summary.documentType}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    Bahasa: {summary.language}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs sap-btn-default cursor-pointer whitespace-nowrap"
                >
                  {copiedSummary ? <Check className="w-3.5 h-3.5 text-[#256F3A]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedSummary ? 'Tersalin' : 'Salin Ringkasan'}
                </button>
              </div>
              <p className="text-[13px] text-[#1D2D3E] leading-relaxed whitespace-pre-line max-w-[75ch]">
                {summary.executiveSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <div className="sap-card p-4 space-y-2.5">
                <h3 className="text-[13px] font-bold text-[#1D2D3E]">Poin Kunci Dokumen</h3>
                <ul className="space-y-2 text-xs text-[#1D2D3E] leading-relaxed">
                  {summary.keyPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#0064D9] tabular-nums mt-0.5">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="sap-card p-4 space-y-2.5">
                <h3 className="text-[13px] font-bold text-[#1D2D3E]">Catatan Risiko & Verifikasi</h3>
                {summary.risksOrNotes.length === 0 ? (
                  <p className="text-xs text-[#556B82]">Tidak ada catatan risiko khusus dalam dokumen ini.</p>
                ) : (
                  <ul className="space-y-2 text-xs text-[#1D2D3E] leading-relaxed">
                    {summary.risksOrNotes.map((note, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#B44B00] shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="sap-card p-6 text-center text-xs text-[#556B82]">
            Klik <span className="font-semibold text-[#1D2D3E]">Buat Ringkasan</span> untuk menganalisis isi berkas secara menyeluruh.
          </div>
        )
      )}

      {/* Extract Structured Data Mode */}
      {mode === 'extract' && selectedFile && (
        loading && !extracted ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 sap-card animate-pulse" />
            ))}
          </div>
        ) : extracted ? (
          <div className="space-y-3.5">
            {extracted.metrics.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-[14px] font-bold text-[#1D2D3E]">
                  Angka & Metrik Penting — {extracted.documentTitle}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {extracted.metrics.map((m, idx) => (
                    <div key={idx} className="sap-card px-3.5 py-2.5 space-y-0.5">
                      <p className="text-[11px] font-semibold text-[#475E75]">{m.label}</p>
                      <p className="text-[17px] leading-tight font-bold text-[#1D2D3E] tabular-nums">{m.value}</p>
                      <p className="text-[11px] text-[#556B82] leading-snug">{m.context}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {extracted.tables.map((tbl, tIdx) => (
              <div key={tIdx} className="sap-card overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-[#EAECEE] flex items-center justify-between gap-2.5">
                  <h3 className="text-[13px] font-bold text-[#1D2D3E]">{tbl.title}</h3>
                  <button
                    type="button"
                    onClick={() => downloadTableCsv(tbl.title, tbl.columns, tbl.rows)}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] sap-btn-default cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh CSV
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#D5DADD] text-left">
                        {tbl.columns.map((col, cIdx) => (
                          <th key={cIdx} className="py-1.5 px-3 font-semibold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECEE]">
                      {tbl.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {tbl.columns.map((_, cIdx) => (
                            <td key={cIdx} className="py-1.5 px-3 text-[#1D2D3E] tabular-nums">
                              {row[cIdx] ?? '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <div className="sap-card overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-[#EAECEE]">
                  <h3 className="text-[13px] font-bold text-[#1D2D3E]">Entitas & Pihak Terkait</h3>
                </div>
                {extracted.entities.length === 0 ? (
                  <p className="p-3.5 text-xs text-[#556B82]">Tidak ada entitas khusus diekstrak.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[#D5DADD] text-left">
                          <th className="py-1.5 px-3 font-semibold">Kategori</th>
                          <th className="py-1.5 px-3 font-semibold">Nama</th>
                          <th className="py-1.5 px-3 font-semibold">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAECEE]">
                        {extracted.entities.map((ent, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 px-3 text-[#556B82] whitespace-nowrap">{ent.category}</td>
                            <td className="py-1.5 px-3 font-semibold text-[#1D2D3E]">{ent.name}</td>
                            <td className="py-1.5 px-3 text-[#475E75]">{ent.detail}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="space-y-3.5">
                <div className="sap-card p-3.5 space-y-2">
                  <h3 className="text-[13px] font-bold text-[#1D2D3E]">Tanggal & Tenggat Penting</h3>
                  {extracted.dates.length === 0 ? (
                    <p className="text-xs text-[#556B82]">Tidak ada tanggal spesifik tercantum.</p>
                  ) : (
                    <div className="divide-y divide-[#EAECEE] text-xs">
                      {extracted.dates.map((d, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3 py-1.5">
                          <span className="text-[#475E75]">{d.label}</span>
                          <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">{d.date}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sap-card p-3.5 space-y-2">
                  <h3 className="text-[13px] font-bold text-[#1D2D3E]">Rekomendasi Tindak Lanjut</h3>
                  {extracted.actionItems.length === 0 ? (
                    <p className="text-xs text-[#556B82]">Belum ada tindak lanjut teridentifikasi.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#1D2D3E] leading-relaxed">
                      {extracted.actionItems.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono text-[#0064D9] font-semibold mt-0.5">
                            {idx + 1}.
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="sap-card p-6 text-center text-xs text-[#556B82]">
            Klik <span className="font-semibold text-[#1D2D3E]">Ekstrak Data</span> untuk menarik metrik, entitas, tanggal, dan tabel terstruktur dari dokumen.
          </div>
        )
      )}

      {/* Grounded Q&A Mode */}
      {mode === 'qa' && selectedFile && (
        <section className="sap-card overflow-hidden flex flex-col">
          <div className="px-3.5 py-2.5 border-b border-[#EAECEE] flex items-center justify-between gap-2.5">
            <div>
              <h2 className="text-[13px] font-bold text-[#1D2D3E]">Tanya Jawab Berbasis Dokumen</h2>
              <p className="text-[11px] text-[#556B82]">
                Jawaban hanya merujuk pada isi file {selectedFile.fileName}
              </p>
            </div>
            {qaHistory.length > 0 && (
              <button
                type="button"
                onClick={() => setQaHistory([])}
                className="text-xs font-semibold text-[#475E75] hover:text-[#AA0808] cursor-pointer"
              >
                Bersihkan Riwayat
              </button>
            )}
          </div>

          <div className="p-3.5 space-y-3 min-h-[190px] max-h-[420px] overflow-y-auto bg-[#F5F6F7]/60">
            {qaHistory.length === 0 ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#556B82]">
                  Ajukan pertanyaan spesifik tentang dokumen, atau pilih contoh di bawah:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void runAnalysis('qa', q)}
                      disabled={loading}
                      className="text-left px-2.5 py-1.5 text-xs sap-btn-default cursor-pointer disabled:opacity-60"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              qaHistory.map((turn, idx) => (
                <div
                  key={idx}
                  className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                      turn.role === 'user'
                        ? 'bg-[#0064D9] text-white'
                        : 'bg-white border border-[#D5DADD] text-[#1D2D3E]'
                    }`}
                  >
                    {turn.text}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#D5DADD] rounded-lg px-3 py-2 text-xs text-[#556B82]">
                  Membaca dokumen dan menyusun jawaban...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAnalysis('qa');
            }}
            className="p-3 border-t border-[#E5E8EC] bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Tanyakan sesuatu tentang isi dokumen..."
              disabled={loading}
              className="flex-1 h-8 px-3 text-xs sap-input"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs sap-btn-emphasized disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
