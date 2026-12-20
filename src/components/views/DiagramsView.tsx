import { useState } from 'react';
import { BLUEPRINT_DIAGRAMS } from '../../data/diagramsData';
import { MermaidDiagram } from '../MermaidDiagram';

export function DiagramsView() {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const categories = ['Semua', ...Array.from(new Set(BLUEPRINT_DIAGRAMS.map((d) => d.category)))];

  const filtered = BLUEPRINT_DIAGRAMS.filter(
    (d) => selectedCategory === 'Semua' || d.category === selectedCategory
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <p className="text-xs text-[#0064D9] font-medium">Standar Diagram (§31)</p>
        <h1 className="text-xl font-bold text-[#1D2D3E] mt-1">
          Galeri Diagram Arsitektur Mermaid ({BLUEPRINT_DIAGRAMS.length} Diagram)
        </h1>
        <p className="text-xs text-[#475E75] mt-1 max-w-[70ch]">
          Seluruh diagram dirender langsung dari kode Mermaid sehingga mudah dipelihara, disalin ke repositori dokumentasi, dan diperbesar untuk rapat tinjauan manajemen.
        </p>

        <div className="mt-4 inline-flex flex-wrap items-center gap-1 p-1 bg-[#EAECEE] rounded-md">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat ? 'bg-white text-[#1D2D3E]' : 'text-[#475E75]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        {filtered.map((d) => (
          <MermaidDiagram key={d.id} diagram={d} />
        ))}
      </div>
    </div>
  );
}
