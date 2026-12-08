import React from 'react';
import { Download } from 'lucide-react';
import specV3Content from '../../docs/AAIA-UNIRIO-SPEC-2026-V3.md?raw';
import { downloadTextFile } from '../lib/studyApi';

export function SpecViewer() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <div className="text-xs text-[#475569]">
            Documento Oficial Atualizado · AAIA-UNIRIO-SPEC-2026-V3
          </div>
          <h1 className="text-2xl font-semibold text-[#0F172A] mt-0.5">
            Especificação V3 (Deploy, MCAF e Protocolo)
          </h1>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadTextFile(
              'AAIA-UNIRIO-SPEC-2026-V3.md',
              specV3Content,
              'text/markdown;charset=utf-8'
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Baixar Especificação V3 (.md)
        </button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8">
        <pre className="font-sans text-sm text-[#0F172A] leading-relaxed whitespace-pre-wrap break-words">
          {specV3Content}
        </pre>
      </div>
    </div>
  );
}
