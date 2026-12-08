'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { Check, Image as ImageIcon, Pencil, Search, Trash2, Upload, X } from 'lucide-react';
import {
  type AdminMedia,
  cmsFetch,
  formatFileSize,
  resolveMediaUrl,
  uploadMediaFile,
} from './types';
import { ConfirmDialog } from './ConfirmDialog';

interface MediaManagerProps {
  mediaList: AdminMedia[];
  onRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function MediaManager({ mediaList, onRefresh, onNotify }: MediaManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const altInputId = useId();

  const [query, setQuery] = useState('');
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editingAlt, setEditingAlt] = useState('');
  const [editingCaption, setEditingCaption] = useState('');
  const [savingAlt, setSavingAlt] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminMedia | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mediaList;
    return mediaList.filter(
      (item) =>
        item.alt?.toLowerCase().includes(q) ||
        item.filename?.toLowerCase().includes(q) ||
        item.caption?.toLowerCase().includes(q),
    );
  }, [mediaList, query]);

  const processUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);

    let uploadedCount = 0;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const alt =
        files.length === 1 && uploadAlt.trim()
          ? uploadAlt.trim()
          : file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');

      const result = await uploadMediaFile(file, alt);
      if (result.ok) {
        uploadedCount += 1;
      } else {
        onNotify(result.errorMessage || `No se pudo subir ${file.name}`, 'error');
      }
    }

    setUploading(false);
    setUploadAlt('');
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (uploadedCount > 0) {
      await onRefresh();
      onNotify(
        uploadedCount === 1
          ? 'Imagen subida correctamente.'
          : `${uploadedCount} imágenes subidas correctamente.`,
      );
    }
  };

  const handleSaveMeta = async (item: AdminMedia) => {
    if (!editingAlt.trim()) return;
    setSavingAlt(true);
    const res = await cmsFetch(`media/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        alt: editingAlt.trim(),
        caption: editingCaption.trim() || '',
      }),
    });
    setSavingAlt(false);
    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo actualizar la imagen.', 'error');
      return;
    }
    setEditingId(null);
    await onRefresh();
    onNotify('Datos de imagen actualizados.');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await cmsFetch(`media/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleting(false);

    if (!res.ok) {
      onNotify(
        res.errorMessage || 'No se pudo eliminar (puede estar en uso en un viaje o artículo).',
        'error',
      );
      setDeleteTarget(null);
      return;
    }

    setDeleteTarget(null);
    await onRefresh();
    onNotify('Imagen eliminada.');
  };

  return (
    <div className="space-y-[24px]">
      <div className="flex flex-wrap items-end justify-between gap-[16px]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#8e6300]">
            GALERÍA CENTRAL
          </p>
          <h1 className="mt-[4px] text-2xl font-bold tracking-tight text-[#2C0054] sm:text-3xl">
            Biblioteca de Imágenes
          </h1>
          <p className="mt-[4px] text-sm text-[#5a5a72]">
            {mediaList.length} {mediaList.length === 1 ? 'imagen disponible' : 'imágenes disponibles'} para viajes, blog y categorías.
          </p>
        </div>

        <search className="w-full sm:w-[290px]">
          <label htmlFor={searchId} className="sr-only">
            Buscar imágenes
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-[14px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-[#5a5a72]"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o descripción..."
              className="min-h-[44px] w-full rounded-[12px] border border-[#2C0054]/15 bg-white pl-[40px] pr-[14px] text-sm text-[#060000]"
            />
          </div>
        </search>
      </div>

      {/* Upload Box */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          processUpload(e.dataTransfer.files);
        }}
        className={`rounded-[18px] border-2 border-dashed p-[20px] transition-colors ${
          dragging ? 'border-[#2C0054] bg-[#2C0054]/5' : 'border-[#2C0054]/18 bg-white'
        }`}
      >
        <div className="flex flex-col gap-[16px] sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-[14px]">
            <span className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[12px] bg-[#F4B92A]/25 text-[#2C0054]">
              <Upload aria-hidden="true" className="h-[20px] w-[20px]" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#2C0054]">Subir nuevas fotos</h2>
              <p className="text-xs text-[#5a5a72]">
                Arrastra una o varias imágenes aquí (JPG, PNG, WebP) o elígelas desde tu equipo.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-[8px] sm:flex-row sm:items-end">
            <div>
              <label htmlFor={altInputId} className="block text-xs font-medium text-[#5a5a72]">
                Descripción (opcional)
              </label>
              <input
                id={altInputId}
                type="text"
                value={uploadAlt}
                onChange={(e) => setUploadAlt(e.target.value)}
                placeholder="ej. Playa Cancún atardecer"
                className="mt-[4px] min-h-[42px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm sm:w-[240px]"
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => processUpload(e.target.files)}
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-[8px] rounded-[12px] bg-[#F4B92A] px-[18px] text-sm font-bold text-[#2C0054] transition-colors hover:bg-[#e5a817] disabled:opacity-60"
            >
              <Upload aria-hidden="true" className="h-[16px] w-[16px]" />
              <span>{uploading ? 'Subiendo...' : 'Elegir archivos'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white py-[56px] text-center">
          <ImageIcon aria-hidden="true" className="mx-auto h-[40px] w-[40px] text-[#5a5a72]/40" />
          <p className="mt-[12px] text-sm font-medium text-[#5a5a72]">
            No hay imágenes para mostrar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const url = resolveMediaUrl(item);
            const isEditing = String(editingId) === String(item.id);

            return (
              <article
                key={String(item.id)}
                className="flex flex-col overflow-hidden rounded-[16px] border border-[#2C0054]/10 bg-white shadow-xs"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ece8f1]">
                  {url ? (
                    <img
                      src={url}
                      alt={item.alt || item.filename || 'Imagen'}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#5a5a72]">
                      Sin vista previa
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-[14px]">
                  {isEditing ? (
                    <div className="space-y-[8px]">
                      <input
                        type="text"
                        value={editingAlt}
                        onChange={(e) => setEditingAlt(e.target.value)}
                        placeholder="Texto alternativo"
                        className="min-h-[38px] w-full rounded-[8px] border border-[#2C0054] px-[10px] text-xs"
                      />
                      <input
                        type="text"
                        value={editingCaption}
                        onChange={(e) => setEditingCaption(e.target.value)}
                        placeholder="Pie de foto (opcional)"
                        className="min-h-[36px] w-full rounded-[8px] border border-[#2C0054]/20 px-[10px] text-xs"
                      />
                      <div className="flex items-center gap-[6px]">
                        <button
                          type="button"
                          disabled={savingAlt}
                          onClick={() => handleSaveMeta(item)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-[4px] rounded-[8px] bg-[#2C0054] py-[6px] text-xs font-bold text-white"
                        >
                          <Check aria-hidden="true" className="h-[14px] w-[14px]" />
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex cursor-pointer items-center justify-center rounded-[8px] border border-[#2C0054]/15 px-[10px] py-[6px] text-xs text-[#5a5a72]"
                        >
                          <X aria-hidden="true" className="h-[14px] w-[14px]" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <p className="line-clamp-2 text-sm font-semibold text-[#2C0054]">
                          {item.alt || 'Sin descripción'}
                        </p>
                        {item.caption && (
                          <p className="mt-[2px] line-clamp-1 text-xs text-[#5a5a72]">
                            {item.caption}
                          </p>
                        )}
                        <p className="mt-[4px] truncate text-[11px] text-[#5a5a72]/80">
                          {item.filename}
                          {item.filesize ? ` · ${formatFileSize(item.filesize)}` : ''}
                        </p>
                      </div>

                      <div className="mt-[12px] flex items-center justify-end gap-[6px] border-t border-[#2C0054]/8 pt-[10px]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingAlt(item.alt || '');
                            setEditingCaption(item.caption || '');
                          }}
                          className="inline-flex cursor-pointer items-center gap-[4px] rounded-[8px] px-[10px] py-[6px] text-xs font-semibold text-[#5a5a72] hover:bg-[#f7f5f8] hover:text-[#2C0054]"
                        >
                          <Pencil aria-hidden="true" className="h-[13px] w-[13px]" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex cursor-pointer items-center gap-[4px] rounded-[8px] px-[10px] py-[6px] text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 aria-hidden="true" className="h-[13px] w-[13px]" />
                          Eliminar
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar esta imagen?"
        description={`Se eliminará "${deleteTarget?.alt || deleteTarget?.filename || ''}" de la biblioteca.`}
        confirmLabel="Sí, eliminar"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
