'use client';

import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  type AdminDocument,
  DOCUMENT_TYPE_OPTIONS,
  cmsFetch,
  formatFileSize,
  resolveDocumentUrl,
  uploadDocumentFile,
} from './types';
import { ConfirmDialog } from './ConfirmDialog';

interface DocumentsManagerProps {
  documents: AdminDocument[];
  onRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function DocumentsManager({
  documents,
  onRefresh,
  onNotify,
}: DocumentsManagerProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('Registro Nacional de Turismo (RNT)');
  const [documentType, setDocumentType] =
    useState<AdminDocument['documentType']>('rnt');
  const [vigencia, setVigencia] = useState(String(new Date().getFullYear()));
  const [isCurrent, setIsCurrent] = useState(true);
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      onNotify('Selecciona un archivo PDF o imagen primero.', 'error');
      return;
    }

    setUploading(true);
    const result = await uploadDocumentFile(selectedFile, {
      title: title.trim() || 'Registro Nacional de Turismo (RNT)',
      documentType,
      vigencia: vigencia.trim() || String(new Date().getFullYear()),
      isCurrent,
      description: description.trim() || undefined,
    });
    setUploading(false);

    if (!result.ok) {
      onNotify(result.errorMessage || 'No se pudo subir el documento.', 'error');
      return;
    }

    setSelectedFile(null);
    setDescription('');
    if (fileRef.current) fileRef.current.value = '';
    await onRefresh();
    onNotify('Documento oficial subido correctamente.');
  };

  const toggleActive = async (doc: AdminDocument) => {
    const nextState = !doc.isCurrent;
    const res = await cmsFetch(`documents/${doc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isCurrent: nextState }),
    });
    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo actualizar el estado.', 'error');
      return;
    }
    await onRefresh();
    onNotify(
      nextState
        ? 'Documento marcado como activo en el sitio.'
        : 'Documento desactivado del botón RNT.',
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await cmsFetch(`documents/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleting(false);
    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo eliminar el documento.', 'error');
      setDeleteTarget(null);
      return;
    }
    setDeleteTarget(null);
    await onRefresh();
    onNotify('Documento eliminado.');
  };

  return (
    <div className="space-y-[24px]">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#8e6300]">
          CERTIFICACIONES
        </p>
        <h1 className="mt-[4px] text-2xl font-bold tracking-tight text-[#2C0054] sm:text-3xl">
          Documentos Oficiales (RNT)
        </h1>
        <p className="mt-[4px] text-sm text-[#5a5a72]">
          Sube el PDF del Registro Nacional de Turismo o certificados. El documento marcado como activo aparece en el botón RNT del menú.
        </p>
      </div>

      <div className="grid gap-[24px] lg:grid-cols-12">
        {/* Existing Documents */}
        <div className="space-y-[12px] lg:col-span-7">
          {documents.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[#2C0054]/18 bg-white py-[48px] text-center">
              <FileText aria-hidden="true" className="mx-auto h-[38px] w-[38px] text-[#5a5a72]/40" />
              <p className="mt-[10px] text-sm text-[#5a5a72]">
                Todavía no hay documentos oficiales subidos.
              </p>
            </div>
          ) : (
            documents.map((doc) => {
              const url = resolveDocumentUrl(doc);
              const typeLabel =
                DOCUMENT_TYPE_OPTIONS.find((o) => o.value === doc.documentType)?.label ||
                doc.documentType;

              return (
                <article
                  key={String(doc.id)}
                  className="rounded-[16px] border border-[#2C0054]/12 bg-white p-[18px] shadow-xs space-y-[12px]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-[12px]">
                    <div className="flex min-w-0 items-start gap-[12px]">
                      <span className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] bg-[#2C0054]/8 text-[#2C0054]">
                        <FileText aria-hidden="true" className="h-[20px] w-[20px]" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-[8px]">
                          <h2 className="text-base font-bold text-[#2C0054]">{doc.title}</h2>
                          {doc.isCurrent && (
                            <span className="inline-flex items-center gap-[4px] rounded-full bg-emerald-100 px-[10px] py-[2px] text-[11px] font-bold text-emerald-800">
                              <CheckCircle2 aria-hidden="true" className="h-[12px] w-[12px]" />
                              Activo en el sitio
                            </span>
                          )}
                        </div>
                        <p className="mt-[2px] text-xs text-[#5a5a72]">
                          {typeLabel} · Vigencia: <strong>{doc.vigencia || '—'}</strong>
                        </p>
                        <p className="mt-[2px] truncate text-[11px] text-[#5a5a72]/80">
                          {doc.filename}
                          {doc.filesize ? ` · ${formatFileSize(doc.filesize)}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-[6px]">
                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-[6px] rounded-[10px] border border-[#2C0054]/15 px-[12px] text-xs font-semibold text-[#2C0054] hover:bg-[#f7f5f8]"
                        >
                          <span>Abrir PDF</span>
                          <ExternalLink aria-hidden="true" className="h-[13px] w-[13px]" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleActive(doc)}
                        className={`min-h-[36px] cursor-pointer rounded-[10px] px-[12px] text-xs font-bold transition-colors ${
                          doc.isCurrent
                            ? 'border border-[#2C0054]/15 text-[#5a5a72] hover:bg-[#f7f5f8]'
                            : 'bg-[#2C0054] text-white hover:bg-[#3f0973]'
                        }`}
                      >
                        {doc.isCurrent ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(doc)}
                        aria-label={`Eliminar ${doc.title}`}
                        className="inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[10px] text-red-600 hover:bg-red-50"
                      >
                        <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Upload New Document */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleUpload}
            className="rounded-[18px] border border-[#2C0054]/12 bg-white p-[22px] shadow-xs space-y-[14px]"
          >
            <h2 className="text-base font-bold text-[#2C0054]">Subir nuevo documento</h2>

            <div>
              <label className="block text-xs font-semibold text-[#2C0054]">
                Nombre del documento *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
              />
            </div>

            <div className="grid gap-[12px] sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Tipo *</label>
                <select
                  value={documentType}
                  onChange={(e) =>
                    setDocumentType(e.target.value as AdminDocument['documentType'])
                  }
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[10px] text-sm"
                >
                  {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Vigencia</label>
                <input
                  type="text"
                  value={vigencia}
                  onChange={(e) => setVigencia(e.target.value)}
                  placeholder="2026"
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2C0054]">
                Archivo (PDF o imagen) *
              </label>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="mt-[6px] block w-full text-xs text-[#5a5a72] file:mr-[10px] file:cursor-pointer file:rounded-[8px] file:border-0 file:bg-[#2C0054]/10 file:px-[12px] file:py-[8px] file:text-xs file:font-bold file:text-[#2C0054]"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-[8px] pt-[2px] text-xs font-semibold text-[#2C0054]">
              <input
                type="checkbox"
                checked={isCurrent}
                onChange={(e) => setIsCurrent(e.target.checked)}
                className="h-[16px] w-[16px] accent-[#2C0054]"
              />
              <span>Mostrar como documento activo en el menú del sitio</span>
            </label>

            <div>
              <label className="block text-xs font-semibold text-[#2C0054]">
                Notas internas (opcional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-[4px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[10px] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[12px] bg-[#F4B92A] text-sm font-bold text-[#2C0054] hover:bg-[#e5a817] disabled:opacity-60"
            >
              <Upload aria-hidden="true" className="h-[16px] w-[16px]" />
              <span>{uploading ? 'Subiendo documento...' : 'Subir documento'}</span>
            </button>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar este documento?"
        description={`Se eliminará "${deleteTarget?.title || ''}" de forma permanente.`}
        confirmLabel="Sí, eliminar"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
