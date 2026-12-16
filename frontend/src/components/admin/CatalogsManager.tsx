'use client';

import { useState } from 'react';
import { Image as ImageIcon, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  type AdminBlogCategory,
  type AdminMedia,
  type AdminTripCategory,
  type AdminTripOperator,
  TRIP_ICON_OPTIONS,
  cmsFetch,
  extractId,
  resolveMediaUrl,
  slugifyText,
} from './types';
import { MediaPickerDialog } from './MediaPickerDialog';
import { ConfirmDialog } from './ConfirmDialog';

type CatalogTab = 'trip-categories' | 'trip-operators' | 'categories';

interface CatalogsManagerProps {
  tripCategories: AdminTripCategory[];
  tripOperators: AdminTripOperator[];
  blogCategories: AdminBlogCategory[];
  mediaList: AdminMedia[];
  onMediaUploaded: (media: AdminMedia) => void;
  onRefreshAll: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function CatalogsManager({
  tripCategories,
  tripOperators,
  blogCategories,
  mediaList,
  onMediaUploaded,
  onRefreshAll,
  onNotify,
}: CatalogsManagerProps) {
  const [tab, setTab] = useState<CatalogTab>('trip-categories');

  // Trip Category form
  const [tcEditId, setTcEditId] = useState<string | number | null>(null);
  const [tcTitle, setTcTitle] = useState('');
  const [tcValue, setTcValue] = useState('');
  const [tcIcon, setTcIcon] = useState('Globe2');
  const [tcImageId, setTcImageId] = useState<string | number | null>(null);

  // Operator form
  const [opEditId, setOpEditId] = useState<string | number | null>(null);
  const [opTitle, setOpTitle] = useState('');
  const [opValue, setOpValue] = useState('');
  const [opLogoId, setOpLogoId] = useState<string | number | null>(null);

  // Blog Category form
  const [bcEditId, setBcEditId] = useState<string | number | null>(null);
  const [bcName, setBcName] = useState('');
  const [bcSlug, setBcSlug] = useState('');
  const [bcDesc, setBcDesc] = useState('');

  const [saving, setSaving] = useState(false);

  const [picker, setPicker] = useState<{
    open: boolean;
    selectedId: string | number | null;
    onSelect: (media: AdminMedia) => void;
  }>({ open: false, selectedId: null, onSelect: () => {} });

  const [deleteTarget, setDeleteTarget] = useState<{
    endpoint: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const resetTc = () => {
    setTcEditId(null);
    setTcTitle('');
    setTcValue('');
    setTcIcon('Globe2');
    setTcImageId(null);
  };

  const resetOp = () => {
    setOpEditId(null);
    setOpTitle('');
    setOpValue('');
    setOpLogoId(null);
  };

  const resetBc = () => {
    setBcEditId(null);
    setBcName('');
    setBcSlug('');
    setBcDesc('');
  };

  const handleSaveTripCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tcTitle.trim()) {
      onNotify('Ingresa el título de la categoría.', 'error');
      return;
    }
    setSaving(true);
    const body = {
      title: tcTitle.trim(),
      value: slugifyText(tcValue || tcTitle),
      iconName: tcIcon,
      image: tcImageId || null,
    };
    const res = await cmsFetch(
      tcEditId ? `trip-categories/${tcEditId}` : 'trip-categories',
      {
        method: tcEditId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    setSaving(false);
    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo guardar la categoría.', 'error');
      return;
    }
    resetTc();
    await onRefreshAll();
    onNotify(tcEditId ? 'Categoría de viaje actualizada.' : 'Categoría de viaje creada.');
  };

  const handleSaveOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opTitle.trim()) return;
    setSaving(true);
    const body = {
      title: opTitle.trim(),
      value: slugifyText(opValue || opTitle),
      logo: opLogoId || null,
    };
    const res = await cmsFetch(
      opEditId ? `trip-operators/${opEditId}` : 'trip-operators',
      {
        method: opEditId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    setSaving(false);
    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo guardar el operador.', 'error');
      return;
    }
    resetOp();
    await onRefreshAll();
    onNotify(opEditId ? 'Operador actualizado.' : 'Operador creado.');
  };

  const handleSaveBlogCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcName.trim()) return;
    setSaving(true);
    const body = {
      name: bcName.trim(),
      slug: slugifyText(bcSlug || bcName),
      description: bcDesc.trim() || undefined,
    };
    const res = await cmsFetch(bcEditId ? `categories/${bcEditId}` : 'categories', {
      method: bcEditId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo guardar la categoría del blog.', 'error');
      return;
    }
    resetBc();
    await onRefreshAll();
    onNotify(bcEditId ? 'Categoría de blog actualizada.' : 'Categoría de blog creada.');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await cmsFetch(deleteTarget.endpoint, { method: 'DELETE' });
    setDeleting(false);
    if (!res.ok) {
      onNotify(res.errorMessage || 'No se pudo eliminar (puede estar en uso).', 'error');
      setDeleteTarget(null);
      return;
    }
    setDeleteTarget(null);
    await onRefreshAll();
    onNotify('Elemento eliminado.');
  };

  return (
    <div className="space-y-[24px]">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#8e6300]">
          ORGANIZACIÓN
        </p>
        <h1 className="mt-[4px] text-2xl font-bold tracking-tight text-[#2C0054] sm:text-3xl">
          Categorías y Operadores
        </h1>
        <p className="mt-[4px] text-sm text-[#5a5a72]">
          Administra las categorías de viajes, operadores mayoristas y categorías del blog.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-[8px]" role="tablist">
        {[
          { id: 'trip-categories' as const, label: 'Categorías de Viaje', count: tripCategories.length },
          { id: 'trip-operators' as const, label: 'Operadores', count: tripOperators.length },
          { id: 'categories' as const, label: 'Categorías del Blog', count: blogCategories.length },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex cursor-pointer items-center gap-[8px] rounded-[12px] px-[16px] py-[10px] text-sm font-semibold transition-colors ${
                active
                  ? 'bg-[#2C0054] text-white'
                  : 'border border-[#2C0054]/12 bg-white text-[#5a5a72] hover:text-[#2C0054]'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-[7px] py-[1px] text-[11px] font-bold ${
                  active ? 'bg-[#F4B92A] text-[#2C0054]' : 'bg-[#f7f5f8] text-[#5a5a72]'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TRIP CATEGORIES */}
      {tab === 'trip-categories' && (
        <div className="grid gap-[24px] lg:grid-cols-12">
          <div className="space-y-[12px] lg:col-span-7">
            {tripCategories.map((cat) => {
              const imgUrl = resolveMediaUrl(cat.image, mediaList);
              return (
                <div
                  key={String(cat.id)}
                  className="flex items-center justify-between gap-[14px] rounded-[16px] border border-[#2C0054]/10 bg-white p-[14px] shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-[14px]">
                    <div className="flex h-[56px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#ece8f1]">
                      {imgUrl ? (
                        <img src={imgUrl} alt={cat.title} className="h-full w-full object-cover" />
                      ) : (
                        <ImageIcon aria-hidden="true" className="h-[18px] w-[18px] text-[#2C0054]/35" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#2C0054]">{cat.title}</p>
                      <p className="truncate text-xs text-[#5a5a72]">
                        Slug: {cat.value || '—'} · Ícono: {cat.iconName || 'Globe2'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-[6px]">
                    <button
                      type="button"
                      onClick={() => {
                        setTcEditId(cat.id);
                        setTcTitle(cat.title);
                        setTcValue(cat.value || '');
                        setTcIcon(cat.iconName || 'Globe2');
                        setTcImageId(extractId(cat.image));
                      }}
                      className="inline-flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#2C0054]/15 px-[10px] text-xs font-semibold text-[#2C0054] hover:bg-[#f7f5f8]"
                    >
                      <Pencil aria-hidden="true" className="h-[13px] w-[13px]" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          endpoint: `trip-categories/${cat.id}`,
                          label: cat.title,
                        })
                      }
                      aria-label={`Eliminar ${cat.title}`}
                      className="inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[10px] text-red-600 hover:bg-red-50"
                    >
                      <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleSaveTripCategory}
              className="rounded-[18px] border border-[#2C0054]/12 bg-white p-[20px] shadow-xs space-y-[14px]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#2C0054]">
                  {tcEditId ? 'Editar categoría de viaje' : 'Nueva categoría de viaje'}
                </h2>
                {tcEditId && (
                  <button
                    type="button"
                    onClick={resetTc}
                    className="inline-flex cursor-pointer items-center gap-[4px] text-xs font-semibold text-[#5a5a72] hover:text-[#2C0054]"
                  >
                    <X aria-hidden="true" className="h-[14px] w-[14px]" />
                    Cancelar
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Título *</label>
                <input
                  type="text"
                  required
                  value={tcTitle}
                  onChange={(e) => setTcTitle(e.target.value)}
                  placeholder="ej. Playas del Caribe"
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">
                  Slug (opcional, se genera solo)
                </label>
                <input
                  type="text"
                  value={tcValue}
                  onChange={(e) => setTcValue(e.target.value)}
                  placeholder="playas-del-caribe"
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Ícono</label>
                <select
                  value={tcIcon}
                  onChange={(e) => setTcIcon(e.target.value)}
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                >
                  {TRIP_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#2C0054]">
                  Imagen principal (opcional)
                </span>
                <div className="mt-[6px] flex flex-wrap items-center gap-[12px]">
                  <div className="flex h-[54px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#2C0054]/12 bg-[#ece8f1]">
                    {resolveMediaUrl(tcImageId, mediaList) ? (
                      <img
                        src={resolveMediaUrl(tcImageId, mediaList)!}
                        alt="Vista previa"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon aria-hidden="true" className="h-[18px] w-[18px] text-[#2C0054]/35" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPicker({
                        open: true,
                        selectedId: tcImageId,
                        onSelect: (m) => setTcImageId(m.id),
                      })
                    }
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#2C0054]/20 px-[12px] text-xs font-bold text-[#2C0054] hover:bg-[#f7f5f8]"
                  >
                    <ImageIcon aria-hidden="true" className="h-[14px] w-[14px]" />
                    {tcImageId ? 'Cambiar imagen' : 'Elegir imagen'}
                  </button>
                  {tcImageId && (
                    <button
                      type="button"
                      onClick={() => setTcImageId(null)}
                      className="cursor-pointer text-xs font-semibold text-red-600 hover:underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-[6px] rounded-[12px] bg-[#F4B92A] text-sm font-bold text-[#2C0054] hover:bg-[#e5a817] disabled:opacity-60"
              >
                <Plus aria-hidden="true" className="h-[16px] w-[16px]" />
                {saving ? 'Guardando...' : tcEditId ? 'Guardar cambios' : 'Crear categoría'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: OPERATORS */}
      {tab === 'trip-operators' && (
        <div className="grid gap-[24px] lg:grid-cols-12">
          <div className="space-y-[12px] lg:col-span-7">
            {tripOperators.map((op) => {
              const logoUrl = resolveMediaUrl(op.logo, mediaList);
              return (
                <div
                  key={String(op.id)}
                  className="flex items-center justify-between gap-[14px] rounded-[16px] border border-[#2C0054]/10 bg-white p-[14px] shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-[14px]">
                    <div className="flex h-[50px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#2C0054]/10 bg-[#f7f5f8] p-[6px]">
                      {logoUrl ? (
                        <img src={logoUrl} alt={op.title} className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-xs font-bold text-[#5a5a72]">
                          {op.title.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#2C0054]">{op.title}</p>
                      <p className="truncate text-xs text-[#5a5a72]">{op.value || '—'}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-[6px]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpEditId(op.id);
                        setOpTitle(op.title);
                        setOpValue(op.value || '');
                        setOpLogoId(extractId(op.logo));
                      }}
                      className="inline-flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#2C0054]/15 px-[10px] text-xs font-semibold text-[#2C0054] hover:bg-[#f7f5f8]"
                    >
                      <Pencil aria-hidden="true" className="h-[13px] w-[13px]" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          endpoint: `trip-operators/${op.id}`,
                          label: op.title,
                        })
                      }
                      aria-label={`Eliminar ${op.title}`}
                      className="inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[10px] text-red-600 hover:bg-red-50"
                    >
                      <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleSaveOperator}
              className="rounded-[18px] border border-[#2C0054]/12 bg-white p-[20px] shadow-xs space-y-[14px]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#2C0054]">
                  {opEditId ? 'Editar operador' : 'Nuevo operador'}
                </h2>
                {opEditId && (
                  <button
                    type="button"
                    onClick={resetOp}
                    className="inline-flex cursor-pointer items-center gap-[4px] text-xs font-semibold text-[#5a5a72]"
                  >
                    <X aria-hidden="true" className="h-[14px] w-[14px]" />
                    Cancelar
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Nombre *</label>
                <input
                  type="text"
                  required
                  value={opTitle}
                  onChange={(e) => setOpTitle(e.target.value)}
                  placeholder="ej. Mega Travel"
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Slug (opcional)</label>
                <input
                  type="text"
                  value={opValue}
                  onChange={(e) => setOpValue(e.target.value)}
                  placeholder="mega-travel"
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#2C0054]">Logo (opcional)</span>
                <div className="mt-[6px] flex items-center gap-[12px]">
                  <button
                    type="button"
                    onClick={() =>
                      setPicker({
                        open: true,
                        selectedId: opLogoId,
                        onSelect: (m) => setOpLogoId(m.id),
                      })
                    }
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#2C0054]/20 px-[12px] text-xs font-bold text-[#2C0054] hover:bg-[#f7f5f8]"
                  >
                    <ImageIcon aria-hidden="true" className="h-[14px] w-[14px]" />
                    {opLogoId ? 'Cambiar logo' : 'Elegir logo'}
                  </button>
                  {opLogoId && (
                    <button
                      type="button"
                      onClick={() => setOpLogoId(null)}
                      className="cursor-pointer text-xs font-semibold text-red-600"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-[6px] rounded-[12px] bg-[#F4B92A] text-sm font-bold text-[#2C0054] hover:bg-[#e5a817] disabled:opacity-60"
              >
                <Plus aria-hidden="true" className="h-[16px] w-[16px]" />
                {saving ? 'Guardando...' : opEditId ? 'Guardar cambios' : 'Crear operador'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: BLOG CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid gap-[24px] lg:grid-cols-12">
          <div className="space-y-[12px] lg:col-span-7">
            {blogCategories.map((cat) => (
              <div
                key={String(cat.id)}
                className="flex items-center justify-between gap-[14px] rounded-[16px] border border-[#2C0054]/10 bg-white p-[16px] shadow-xs"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#2C0054]">{cat.name}</p>
                  <p className="truncate text-xs text-[#5a5a72]">
                    {cat.description || cat.slug || '—'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-[6px]">
                  <button
                    type="button"
                    onClick={() => {
                      setBcEditId(cat.id);
                      setBcName(cat.name);
                      setBcSlug(cat.slug || '');
                      setBcDesc(cat.description || '');
                    }}
                    className="inline-flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#2C0054]/15 px-[10px] text-xs font-semibold text-[#2C0054] hover:bg-[#f7f5f8]"
                  >
                    <Pencil aria-hidden="true" className="h-[13px] w-[13px]" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        endpoint: `categories/${cat.id}`,
                        label: cat.name,
                      })
                    }
                    aria-label={`Eliminar ${cat.name}`}
                    className="inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[10px] text-red-600 hover:bg-red-50"
                  >
                    <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleSaveBlogCategory}
              className="rounded-[18px] border border-[#2C0054]/12 bg-white p-[20px] shadow-xs space-y-[14px]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#2C0054]">
                  {bcEditId ? 'Editar categoría del blog' : 'Nueva categoría del blog'}
                </h2>
                {bcEditId && (
                  <button
                    type="button"
                    onClick={resetBc}
                    className="inline-flex cursor-pointer items-center gap-[4px] text-xs font-semibold text-[#5a5a72]"
                  >
                    <X aria-hidden="true" className="h-[14px] w-[14px]" />
                    Cancelar
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Nombre *</label>
                <input
                  type="text"
                  required
                  value={bcName}
                  onChange={(e) => setBcName(e.target.value)}
                  placeholder="ej. Tips Disney"
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">Slug (opcional)</label>
                <input
                  type="text"
                  value={bcSlug}
                  onChange={(e) => setBcSlug(e.target.value)}
                  placeholder="tips-disney"
                  className="mt-[4px] min-h-[44px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C0054]">
                  Descripción (opcional)
                </label>
                <textarea
                  rows={2}
                  value={bcDesc}
                  onChange={(e) => setBcDesc(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[12px] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-[6px] rounded-[12px] bg-[#F4B92A] text-sm font-bold text-[#2C0054] hover:bg-[#e5a817] disabled:opacity-60"
              >
                <Plus aria-hidden="true" className="h-[16px] w-[16px]" />
                {saving ? 'Guardando...' : bcEditId ? 'Guardar cambios' : 'Crear categoría'}
              </button>
            </form>
          </div>
        </div>
      )}

      <MediaPickerDialog
        open={picker.open}
        mediaList={mediaList}
        selectedId={picker.selectedId}
        onSelect={picker.onSelect}
        onUploaded={onMediaUploaded}
        onClose={() => setPicker((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar este elemento?"
        description={`Se eliminará "${deleteTarget?.label || ''}". Asegúrate de que no esté asignado a viajes o artículos activos.`}
        confirmLabel="Sí, eliminar"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
