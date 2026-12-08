'use client';

import {
  ArrowDown,
  ArrowUp,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Pilcrow,
  Trash2,
} from 'lucide-react';
import type { EditableRichBlock, RichBlockKind } from './types';

interface LexicalBlockEditorProps {
  label: string;
  hint?: string;
  blocks: EditableRichBlock[];
  onChange: (next: EditableRichBlock[]) => void;
}

const KIND_LABELS: Record<RichBlockKind, string> = {
  paragraph: 'Párrafo',
  h2: 'Subtítulo H2',
  h3: 'Subtítulo H3',
  bullet: 'Lista con viñetas (una por línea)',
  number: 'Lista numerada (una por línea)',
};

export function LexicalBlockEditor({
  label,
  hint,
  blocks,
  onChange,
}: LexicalBlockEditorProps) {
  const addBlock = (kind: RichBlockKind) => {
    onChange([...blocks, { kind, text: '' }]);
  };

  const updateBlock = (index: number, patch: Partial<EditableRichBlock>) => {
    const next = [...blocks];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    onChange(next);
  };

  const removeBlock = (index: number) => {
    const next = blocks.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : [{ kind: 'paragraph', text: '' }]);
  };

  return (
    <div className="space-y-[12px]">
      <div className="flex flex-wrap items-end justify-between gap-[10px]">
        <div>
          <span className="block text-sm font-bold text-[#2C0054]">{label}</span>
          {hint && <p className="mt-[2px] text-xs text-[#5a5a72]">{hint}</p>}
        </div>

        {/* Add block toolbar */}
        <div className="flex flex-wrap items-center gap-[6px]">
          {(
            [
              { kind: 'paragraph', label: 'Párrafo', Icon: Pilcrow },
              { kind: 'h2', label: 'H2', Icon: Heading2 },
              { kind: 'h3', label: 'H3', Icon: Heading3 },
              { kind: 'bullet', label: 'Lista', Icon: List },
              { kind: 'number', label: 'Numerada', Icon: ListOrdered },
            ] as const
          ).map(({ kind, label: btnLabel, Icon }) => (
            <button
              key={kind}
              type="button"
              onClick={() => addBlock(kind)}
              className="inline-flex cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[10px] py-[6px] text-xs font-semibold text-[#2C0054] transition-colors hover:border-[#2C0054] hover:bg-[#2C0054] hover:text-white focus-visible:outline-2 focus-visible:outline-[#2C0054]"
            >
              <Icon aria-hidden="true" className="h-[14px] w-[14px]" />
              <span>+ {btnLabel}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-[12px]">
        {blocks.map((block, idx) => (
          <div
            key={idx}
            className="rounded-[14px] border border-[#2C0054]/12 bg-[#fbfafc] p-[14px]"
          >
            <div className="mb-[8px] flex items-center justify-between gap-[8px]">
              <select
                value={block.kind}
                aria-label={`Tipo de bloque ${idx + 1}`}
                onChange={(e) =>
                  updateBlock(idx, { kind: e.target.value as RichBlockKind })
                }
                className="rounded-[8px] border border-[#2C0054]/15 bg-white px-[10px] py-[5px] text-xs font-semibold text-[#2C0054] focus-visible:outline-2 focus-visible:outline-[#2C0054]"
              >
                {Object.entries(KIND_LABELS).map(([k, text]) => (
                  <option key={k} value={k}>
                    {text}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-[4px]">
                <button
                  type="button"
                  disabled={idx === 0}
                  aria-label="Subir bloque"
                  onClick={() => moveBlock(idx, -1)}
                  className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-[8px] text-[#5a5a72] hover:bg-[#2C0054]/8 disabled:opacity-25"
                >
                  <ArrowUp aria-hidden="true" className="h-[14px] w-[14px]" />
                </button>
                <button
                  type="button"
                  disabled={idx === blocks.length - 1}
                  aria-label="Bajar bloque"
                  onClick={() => moveBlock(idx, 1)}
                  className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-[8px] text-[#5a5a72] hover:bg-[#2C0054]/8 disabled:opacity-25"
                >
                  <ArrowDown aria-hidden="true" className="h-[14px] w-[14px]" />
                </button>
                <button
                  type="button"
                  aria-label="Eliminar bloque"
                  onClick={() => removeBlock(idx)}
                  className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-[8px] text-red-600 hover:bg-red-50"
                >
                  <Trash2 aria-hidden="true" className="h-[14px] w-[14px]" />
                </button>
              </div>
            </div>

            {block.kind === 'h2' || block.kind === 'h3' ? (
              <input
                type="text"
                value={block.text}
                onChange={(e) => updateBlock(idx, { text: e.target.value })}
                placeholder={
                  block.kind === 'h2'
                    ? 'Escribe un subtítulo principal...'
                    : 'Escribe un subtítulo secundario...'
                }
                className={`min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-white px-[12px] text-[#2C0054] focus-visible:outline-2 focus-visible:outline-[#2C0054] ${
                  block.kind === 'h2' ? 'text-lg font-bold' : 'text-base font-bold'
                }`}
              />
            ) : (
              <textarea
                rows={block.kind === 'paragraph' ? 4 : 4}
                value={block.text}
                onChange={(e) => updateBlock(idx, { text: e.target.value })}
                placeholder={
                  block.kind === 'paragraph'
                    ? 'Escribe el contenido del párrafo...'
                    : 'Escribe cada elemento en una línea separada...'
                }
                className="w-full rounded-[10px] border border-[#2C0054]/15 bg-white p-[12px] text-base leading-relaxed text-[#060000] focus-visible:outline-2 focus-visible:outline-[#2C0054]"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
