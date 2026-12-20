import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import DOMPurify from 'dompurify';
import { Code2, Eye, Maximize2, X } from 'lucide-react';
import type { DiagramSpec } from '../types/bos';

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  securityLevel: 'strict',
  fontFamily: '"Manrope", "72", -apple-system, BlinkMacSystemFont, sans-serif',
  themeVariables: {
    primaryColor: '#EBF5FF',
    primaryTextColor: '#1D2D3E',
    primaryBorderColor: '#0064D9',
    lineColor: '#475E75',
    secondaryColor: '#F5F6F7',
    tertiaryColor: '#FFFFFF',
    clusterBkg: '#F5F6F7',
    clusterBorder: '#A9B4BE',
    edgeLabelBackground: '#FFFFFF',
    fontSize: '13px',
  },
});

interface MermaidDiagramProps {
  diagram: DiagramSpec;
  compact?: boolean;
}

export function MermaidDiagram({ diagram, compact = false }: MermaidDiagramProps) {
  const reactId = useId();
  const safeId = `mmd-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showSource, setShowSource] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    async function render() {
      try {
        setError('');
        const { svg: rendered } = await mermaid.render(`${safeId}-${Date.now()}`, diagram.code);
        const cleanSvg = DOMPurify.sanitize(rendered, {
          USE_PROFILES: { svg: true, svgFilters: true },
        });
        if (active) {
          setSvg(cleanSvg);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal merender diagram Mermaid.');
        }
      }
    }
    render();
    return () => {
      active = false;
    };
  }, [diagram.code, safeId]);

  return (
    <>
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#D5DADD] bg-[#F5F6F7]">
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-[#1D2D3E]">{diagram.title}</h4>
            <p className="text-xs text-[#556B82] mt-0.5">
              {diagram.category}
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono">{diagram.relatedDeliverable}</span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 no-print">
            <button
              type="button"
              onClick={() => setShowSource((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#475E75] hover:text-[#1D2D3E] border border-[#D5DADD] rounded-md bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showSource ? <Eye className="w-3.5 h-3.5" /> : <Code2 className="w-3.5 h-3.5" />}
              {showSource ? 'Lihat Diagram' : 'Kode Mermaid'}
            </button>
            {!showSource && svg && (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#475E75] hover:text-[#1D2D3E] border border-[#D5DADD] rounded-md bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Perbesar
              </button>
            )}
          </div>
        </div>

        <div className={compact ? 'p-4' : 'p-5'}>
          <p className="text-xs text-[#475E75] leading-relaxed mb-4 max-w-[75ch]">
            {diagram.description}
          </p>

          {showSource ? (
            <pre className="p-4 bg-[#1D2D3E] text-[#EAECEE] rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{diagram.code}</code>
            </pre>
          ) : error ? (
            <div className="p-4 border border-[#F5C2C2] bg-[#FFF3F3] rounded-md text-xs text-[#AA0808]">
              {error}
            </div>
          ) : !svg ? (
            <div className="h-44 flex items-center justify-center text-xs text-[#556B82] bg-[#F5F6F7] rounded-md">
              Menyiapkan diagram arsitektur...
            </div>
          ) : (
            <div
              className="mermaid-container overflow-x-auto py-2"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          )}
        </div>
      </div>

      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-[#1D2D3E]/60 flex items-center justify-center p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={diagram.title}
        >
          <div className="bg-white rounded-lg border border-[#D5DADD] w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#D5DADD]">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#1D2D3E] truncate">{diagram.title}</h3>
                <p className="text-xs text-[#556B82]">{diagram.category} · {diagram.relatedDeliverable}</p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1D2D3E] border border-[#D5DADD] rounded-md hover:bg-[#EAECEE] cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                Tutup
              </button>
            </div>
            <div className="p-6 overflow-auto flex-1 bg-white">
              <div
                className="mermaid-container min-w-[700px]"
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
