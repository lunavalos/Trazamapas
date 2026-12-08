'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Search, Upload, X } from 'lucide-react';
import {
  type AdminMedia,
  resolveMediaUrl,
  uploadMediaFile,
} from './types';

interface MediaPickerDialogProps {
  open: boolean;
  mediaList: AdminMedia[];
  selectedId?: string | number | null;
  onSelect: (media: AdminMedia) => void;
  onUploaded: (media: AdminMedia) => void;
  onClose: () => void;
}

export function MediaPickerDialog({
  open,
  mediaList,
  selectedId,
  onSelect,
  onUploaded,
  onClose,
}: MediaPickerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const searchId = useId();
  const altId = useId();

  const [query, setQuery] = useState('');
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setQuery('');
      setUploadAlt('');
      setUploadError(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    if (
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype
    ) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [open]);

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

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    const defaultAlt =
      uploadAlt.trim() ||
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');

    const result = await uploadMediaFile(file, defaultAlt);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (!result.ok || !result.doc) {
      setUploadError(result.errorMessage || 'Error al subir la imagen.');
      return;
    }

    onUploaded(result.doc);
    onSelect(result.doc);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        if (open) onClose();
      }}
      className="tm-dialog m-auto max-h-[88dvh] w-[min(56rem,calc(100dvw-2rem))] overflow-hidden rounded-[20px] border border-[#2C0054]/15 bg-white p-0 text-[#060000] shadow-2xl"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-center justify-between border-b border-[#2C0054]/10 px-[24px] py-[16px]">
          <div>
            <h1 id={titleId} className="text-lg font-bold text-[#2C0054]">
              Seleccionar o subir imagen
            </h1>
            <p className="text-xs text-[#5a5a72]">
              Elige una fotografía existente o sube una nueva desde tu computadora.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de imágenes"
            className="inline-flex h-[40px] w-[40px] cursor-pointer items-center justify-center rounded-[12px] border border-[#2C0054]/12 text-[#5a5a72] transition-colors hover:bg-[#f7f5f8] hover:text-[#2C0054]"
          >
            <X aria-hidden="true" className="h-[20px] w-[20px]" />
          </button>
        </div>

        <div className="grid gap-[12px] border-b border-[#2C0054]/10 bg-[#f7f5f8] px-[24px] py-[16px] sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label htmlFor={altId} className="block text-xs font-semibold text-[#2C0054]">
              Descripción para nueva foto (opcional)
            </label>
            <input
              id={altId}
              type="text"
              value={uploadAlt}
              onChange={(e) => setUploadAlt(e.target.value)}
              placeholder="ej. Castillo de Disney Orlando"
              className="mt-[4px] min-h-[42px] w-full rounded-[12px] border border-[#2C0054]/15 bg-white px-[12px] text-sm text-[#060000] focus-visible:outline-2 focus-visible:outline-[#2C0054]"
            />
          </div>

          <div className="sm:col-span-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[12px] bg-[#F4B92A] px-[16px] text-sm font-bold text-[#2C0054] transition-colors hover:bg-[#e5a817] disabled:opacity-60"
            >
              <Upload aria-hidden="true" className="h-[16px] w-[16px]" />
              <span>{uploading ? 'Subiendo...' : 'Subir foto'}</span>
            </button>
          </div>

          <search className="sm:col-span-4">
            <label htmlFor={searchId} className="block text-xs font-semibold text-[#2C0054]">
              Buscar en biblioteca
            </label>
            <div className="relative mt-[4px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-[12px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-[#5a5a72]"
              />
              <input
                id={searchId}
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nombre o descripción..."
                className="min-h-[42px] w-full rounded-[12px] border border-[#2C0054]/15 bg-white pl-[36px] pr-[12px] text-sm text-[#060000] focus-visible:outline-2 focus-visible:outline-[#2C0054]"
              />
            </div>
          </search>

          {uploadError && (
            <p role="alert" className="sm:col-span-12 text-xs font-medium text-red-600">
              {uploadError}
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-[24px]">
          {filtered.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#2C0054]/20 py-[48px] text-center text-sm text-[#5a5a72]">
              No se encontraron imágenes que coincidan con tu búsqueda.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-[12px] sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((item) => {
                const url = resolveMediaUrl(item);
                const isSelected =
                  selectedId !== undefined &&
                  selectedId !== null &&
                  String(selectedId) === String(item.id);

                return (
                  <button
                    key={String(item.id)}
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-[14px] border text-left transition-all focus-visible:outline-2 focus-visible:outline-[#2C0054] ${
                      isSelected
                        ? 'border-[#2C0054] ring-2 ring-[#F4B92A]'
                        : 'border-[#2C0054]/12 hover:border-[#2C0054]/50'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ece8f1]">
                      {url ? (
                        <img
                          src={url}
                          alt={item.alt || item.filename || 'Imagen'}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#5a5a72]">
                          Sin vista previa
                        </div>
                      )}

                      {isSelected && (
                        <span className="absolute right-[8px] top-[8px] inline-flex h-[24px] w-[24px] items-center justify-center rounded-full bg-[#F4B92A] text-[#2C0054] shadow">
                          <Check aria-hidden="true" className="h-[14px] w-[14px] stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <div className="p-[10px]">
                      <span className="block truncate text-xs font-semibold text-[#2C0054]">
                        {item.alt || item.filename}
                      </span>
                      {item.filename && (
                        <span className="mt-[2px] block truncate text-[11px] text-[#5a5a72]">
                          {item.filename}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
