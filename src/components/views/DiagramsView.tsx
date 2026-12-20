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
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <p className="text-xs text-[#6F3E1D] font-medium">Standar Diagram (§31)</p>
        <h1 className="text-xl font-bold text-[#17191C] mt-1">
          Galeri Diagram Arsitektur Mermaid ({BLUEPRINT_DIAGRAMS.length} Diagram)
        </h1>
        <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
          Seluruh diagram dirender langsung dari kode Mermaid sehingga mudah dipelihara, disalin ke repositori dokumentasi, dan diperbesar untuk rapat tinjauan manajemen.
        </p>

        <div className="mt-4 inline-flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F7] rounded-md">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat ? 'bg-white text-[#17191C]' : 'text-[#525866]'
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
