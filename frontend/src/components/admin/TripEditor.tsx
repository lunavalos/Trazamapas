'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  type AdminMedia,
  type AdminTrip,
  type AdminTripCategory,
  type AdminTripOperator,
  type EditableRichBlock,
  DEFAULT_TRIP_TERMS,
  blocksToLexical,
  cmsFetch,
  extractId,
  lexicalToBlocks,
  resolveMediaUrl,
  slugifyText,
} from './types';
import { LexicalBlockEditor } from './LexicalBlockEditor';
import { MediaPickerDialog } from './MediaPickerDialog';

type TripTab = 'info' | 'content' | 'photos';

interface TripFormState {
  title: string;
  slug: string;
  categoryIds: Array<string | number>;
  operatorId: string | number | null;
  location: string;
  duration: string;
  bestTime: string;
  price: string;
  airline: string;
  shortDesc: string;
  termsAndConditions: string;
  featuredImageId: string | number | null;
  galleryIds: Array<string | number>;
  longDescBlocks: EditableRichBlock[];
  features: string[];
}

function buildInitialTripState(doc: AdminTrip | null): TripFormState {
  if (!doc) {
    return {
      title: '',
      slug: '',
      categoryIds: [],
      operatorId: null,
      location: '',
      duration: '',
      bestTime: '',
      price: '',
      airline: '',
      shortDesc: '',
      termsAndConditions: DEFAULT_TRIP_TERMS,
      featuredImageId: null,
      galleryIds: [],
      longDescBlocks: [{ kind: 'paragraph', text: '' }],
      features: [''],
    };
  }

  return {
    title: doc.title || '',
    slug: doc.slug || '',
    categoryIds: (doc.categories || [])
      .map((c) => extractId(c))
      .filter((id): id is string | number => id !== null),
    operatorId: extractId(doc.operator),
    location: doc.location || '',
    duration: doc.duration || '',
    bestTime: doc.bestTime || '',
    price: doc.price || '',
    airline: doc.airline || '',
    shortDesc: doc.shortDesc || '',
    termsAndConditions: doc.termsAndConditions ?? DEFAULT_TRIP_TERMS,
    featuredImageId: extractId(doc.featuredImage),
    galleryIds: (doc.gallery || [])
      .map((g) => extractId(g))
      .filter((id): id is string | number => id !== null),
    longDescBlocks: lexicalToBlocks(doc.longDesc),
    features:
      doc.features && doc.features.length > 0
        ? doc.features.map((f) => f.feature || '')
        : [''],
  };
}

interface TripEditorProps {
  trip: AdminTrip | null;
  tripCategories: AdminTripCategory[];
  tripOperators: AdminTripOperator[];
  mediaList: AdminMedia[];
  onMediaUploaded: (media: AdminMedia) => void;
  onSaved: (doc: AdminTrip) => Promise<void>;
  onCancel: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function TripEditor({
  trip,
  tripCategories,
  tripOperators,
  mediaList,
  onMediaUploaded,
  onSaved,
  onCancel,
  onNotify,
}: TripEditorProps) {
  const isNew = !trip;
  const [form, setForm] = useState<TripFormState>(() => buildInitialTripState(trip));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [activeTab, setActiveTab] = useState<TripTab>('info');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pickerState, setPickerState] = useState<{
    open: boolean;
    selectedId: string | number | null;
    onSelect: (media: AdminMedia) => void;
  }>({
    open: false,
    selectedId: null,
    onSelect: () => {},
  });

  const updateForm = (updater: (prev: TripFormState) => TripFormState) => {
    setForm(updater);
    setDirty(true);
    if (error) setError(null);
  };

  const toggleCategory = (catId: string | number) => {
    updateForm((prev) => {
      const exists = prev.categoryIds.some((id) => String(id) === String(catId));
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((id) => String(id) !== String(catId))
          : [...prev.categoryIds, catId],
      };
    });
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const next = [...arr];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    return next;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!form.title.trim()) {
      setActiveTab('info');
      setError('Escribe el título del viaje.');
      return;
    }
    if (form.categoryIds.length === 0) {
      setActiveTab('info');
      setError('Selecciona al menos una categoría de viaje.');
      return;
    }
    if (!form.location.trim() || !form.duration.trim() || !form.bestTime.trim() || !form.shortDesc.trim()) {
      setActiveTab('info');
      setError('Completa País/Localización, Duración, Mejor época y Descripción corta.');
      return;
    }
    if (!form.featuredImageId) {
      setActiveTab('photos');
      setError('Selecciona la imagen principal del viaje en la pestaña "3. Fotos y Galería".');
      return;
    }

    const cleanFeatures = form.features.map((f) => f.trim()).filter(Boolean);
    if (cleanFeatures.length === 0) {
      setActiveTab('content');
      setError('Agrega al menos un elemento en "Qué incluye la experiencia".');
      return;
    }

    const body = {
      title: form.title.trim(),
      slug: slugifyText(form.slug || form.title),
      categories: form.categoryIds,
      operator: form.operatorId || null,
      location: form.location.trim(),
      duration: form.duration.trim(),
      bestTime: form.bestTime.trim(),
      price: form.price.trim() || undefined,
      airline: form.airline.trim() || undefined,
      termsAndConditions: form.termsAndConditions.trim() || DEFAULT_TRIP_TERMS,
      shortDesc: form.shortDesc.trim(),
      featuredImage: form.featuredImageId,
      gallery: form.galleryIds,
      longDesc: blocksToLexical(form.longDescBlocks),
      features: cleanFeatures.map((feature) => ({ feature })),
    };

    setSaving(true);
    const endpoint = isNew ? 'trips?depth=1' : `trips/${trip.id}?depth=1`;
    const res = await cmsFetch<{ doc?: AdminTrip }>(endpoint, {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setSaving(false);

    if (!res.ok || !res.data?.doc) {
      const msg = res.errorMessage || 'No se pudo guardar el viaje.';
      setError(msg);
      onNotify(msg, 'error');
      return;
    }

    setDirty(false);
    onNotify(isNew ? 'Viaje creado y publicado.' : 'Cambios del viaje guardados.');
    await onSaved(res.data.doc);
  };

  const coverUrl = resolveMediaUrl(form.featuredImageId, mediaList);
  const coverMedia = mediaList.find((m) => String(m.id) === String(form.featuredImageId));

  const tabs: Array<{ id: TripTab; label: string; count?: number }> = [
    { id: 'info', label: '1. Información del Viaje' },
    {
      id: 'content',
      label: '2. Descripción e Incluye',
      count: form.features.filter((f) => f.trim()).length,
    },
    {
      id: 'photos',
      label: '3. Fotos y Galería',
      count: (form.featuredImageId ? 1 : 0) + form.galleryIds.length,
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-[24px] pb-[64px]">
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-20 -mx-[16px] border-b border-[#2C0054]/10 bg-[#f7f5f8]/95 px-[16px] py-[14px] backdrop-blur-md sm:-mx-[32px] sm:px-[32px]">
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="flex min-w-0 items-center gap-[12px]">
            <button
              type="button"
              onClick={onCancel}
              aria-label="Volver a Viajes"
              className="inline-flex h-[40px] w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[#2C0054]/15 bg-white text-[#2C0054] transition-colors hover:bg-[#ece8f1]"
            >
              <ArrowLeft aria-hidden="true" className="h-[16px] w-[16px]" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-[8px]">
                <h1 className="truncate text-lg font-bold text-[#2C0054] sm:text-xl">
                  {isNew ? 'Nuevo Viaje' : form.title || 'Editar Viaje'}
                </h1>
                {dirty && (
                  <span className="shrink-0 rounded-full bg-[#F4B92A]/25 px-[10px] py-[2px] text-[11px] font-bold text-[#7c5600]">
                    Sin guardar
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[#5a5a72]">
                {form.slug ? `/viajes/${form.slug}` : 'Completa los campos para publicar este viaje'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-[10px]">
            {!isNew && trip.slug && (
              <a
                href={`/viajes/${trip.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-[6px] rounded-[12px] border border-[#2C0054]/15 bg-white px-[14px] text-sm font-semibold text-[#2C0054] transition-colors hover:border-[#2C0054]"
              >
                <span>Ver viaje</span>
                <ExternalLink aria-hidden="true" className="h-[14px] w-[14px]" />
              </a>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-[8px] rounded-[12px] bg-[#F4B92A] px-[20px] text-sm font-bold text-[#2C0054] shadow-xs transition-colors hover:bg-[#e5a817] disabled:opacity-60"
            >
              <Save aria-hidden="true" className="h-[16px] w-[16px]" />
              <span>{saving ? 'Guardando...' : isNew ? 'Crear viaje' : 'Guardar cambios'}</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Secciones del viaje"
          className="mt-[14px] flex gap-[8px] overflow-x-auto pb-[2px]"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-[8px] rounded-[12px] px-[14px] py-[8px] text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#2C0054] text-white'
                    : 'border border-[#2C0054]/12 bg-white text-[#5a5a72] hover:text-[#2C0054]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`rounded-full px-[7px] py-[1px] text-[11px] font-bold ${
                      isActive ? 'bg-[#F4B92A] text-[#2C0054]' : 'bg-[#f7f5f8] text-[#5a5a72]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-red-200 bg-red-50 px-[16px] py-[12px] text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {/* TAB 1: INFO */}
      <div hidden={activeTab !== 'info'} className="space-y-[20px]">
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs space-y-[20px]">
          <div className="grid gap-[16px] sm:grid-cols-2">
            <div>
              <label htmlFor="trip-title" className="block text-sm font-semibold text-[#2C0054]">
                Título del Viaje <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <input
                id="trip-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => {
                  const val = e.target.value;
                  updateForm((prev) => ({
                    ...prev,
                    title: val,
                    slug: slugTouched ? prev.slug : slugifyText(val),
                  }));
                }}
                placeholder="ej. Europa Soñada 15 Días"
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000] focus-visible:outline-2 focus-visible:outline-[#2C0054]"
              />
            </div>

            <div>
              <label htmlFor="trip-slug" className="block text-sm font-semibold text-[#2C0054]">
                Enlace URL (Slug) <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <div className="mt-[6px] flex items-center rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] focus-within:outline-2 focus-within:outline-[#2C0054]">
                <span className="select-none pl-[14px] text-sm text-[#5a5a72]">/viajes/</span>
                <input
                  id="trip-slug"
                  type="text"
                  required
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    updateForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="europa-sonada"
                  className="min-h-[46px] w-full bg-transparent pr-[14px] pl-[4px] text-base text-[#060000] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Categories multi-select */}
          <fieldset>
            <legend className="text-sm font-semibold text-[#2C0054]">
              Categorías del Viaje <span aria-hidden="true" className="text-[#c58c00]">*</span>
            </legend>
            <p className="mt-[2px] text-xs text-[#5a5a72]">
              Selecciona una o más categorías donde aparecerá este paquete.
            </p>
            {tripCategories.length === 0 ? (
              <p className="mt-[8px] text-xs text-amber-700">
                No hay categorías de viaje todavía. Crea una en la sección &quot;Catálogos&quot;.
              </p>
            ) : (
              <div className="mt-[10px] flex flex-wrap gap-[8px]">
                {tripCategories.map((cat) => {
                  const checked = form.categoryIds.some(
                    (id) => String(id) === String(cat.id),
                  );
                  return (
                    <label
                      key={String(cat.id)}
                      className={`inline-flex cursor-pointer items-center gap-[8px] rounded-full border px-[14px] py-[8px] text-sm font-semibold transition-colors ${
                        checked
                          ? 'border-[#2C0054] bg-[#2C0054] text-white'
                          : 'border-[#2C0054]/15 bg-[#f7f5f8] text-[#2C0054] hover:border-[#2C0054]/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat.id)}
                        className="h-[15px] w-[15px] accent-[#F4B92A]"
                      />
                      <span>{cat.title}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          <div className="grid gap-[16px] sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="trip-loc" className="block text-sm font-semibold text-[#2C0054]">
                País o Localización <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <input
                id="trip-loc"
                type="text"
                required
                value={form.location}
                onChange={(e) => updateForm((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="ej. Orlando, Florida"
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000]"
              />
            </div>

            <div>
              <label htmlFor="trip-dur" className="block text-sm font-semibold text-[#2C0054]">
                Duración <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <input
                id="trip-dur"
                type="text"
                required
                value={form.duration}
                onChange={(e) => updateForm((prev) => ({ ...prev, duration: e.target.value }))}
                placeholder="ej. 5 días / 4 noches"
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000]"
              />
            </div>

            <div>
              <label htmlFor="trip-best" className="block text-sm font-semibold text-[#2C0054]">
                Mejor época <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <input
                id="trip-best"
                type="text"
                required
                value={form.bestTime}
                onChange={(e) => updateForm((prev) => ({ ...prev, bestTime: e.target.value }))}
                placeholder="ej. Todo el año"
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000]"
              />
            </div>

            <div>
              <label htmlFor="trip-price" className="block text-sm font-semibold text-[#2C0054]">
                Precio (opcional)
              </label>
              <input
                id="trip-price"
                type="text"
                value={form.price}
                onChange={(e) => updateForm((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="ej. Desde $1,599 USD + IMP."
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000]"
              />
            </div>

            <div>
              <label htmlFor="trip-air" className="block text-sm font-semibold text-[#2C0054]">
                Aerolínea (opcional)
              </label>
              <input
                id="trip-air"
                type="text"
                value={form.airline}
                onChange={(e) => updateForm((prev) => ({ ...prev, airline: e.target.value }))}
                placeholder="ej. Aeroméxico"
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000]"
              />
            </div>

            <div>
              <label htmlFor="trip-op" className="block text-sm font-semibold text-[#2C0054]">
                Operador (opcional)
              </label>
              <select
                id="trip-op"
                value={form.operatorId ? String(form.operatorId) : ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const found = tripOperators.find((op) => String(op.id) === val);
                  updateForm((prev) => ({ ...prev, operatorId: found ? found.id : null }));
                }}
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-base text-[#060000]"
              >
                <option value="">Sin operador asignado</option>
                {tripOperators.map((op) => (
                  <option key={String(op.id)} value={String(op.id)}>
                    {op.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="trip-short" className="block text-sm font-semibold text-[#2C0054]">
              Descripción corta (para la tarjeta) <span aria-hidden="true" className="text-[#c58c00]">*</span>
            </label>
            <textarea
              id="trip-short"
              rows={3}
              required
              value={form.shortDesc}
              onChange={(e) => updateForm((prev) => ({ ...prev, shortDesc: e.target.value }))}
              placeholder="Resumen atractivo de 1 a 2 líneas sobre la experiencia..."
              className="mt-[6px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[14px] text-base text-[#060000]"
            />
          </div>
        </div>
      </div>

      {/* TAB 2: LONG DESC + FEATURES + TERMS */}
      <div hidden={activeTab !== 'content'} className="space-y-[20px]">
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs">
          <LexicalBlockEditor
            label="Descripción larga / Itinerario"
            hint="Agrega párrafos, subtítulos y listas. Se guarda en formato compatible con TrazaMapas."
            blocks={form.longDescBlocks}
            onChange={(next) => updateForm((prev) => ({ ...prev, longDescBlocks: next }))}
          />
        </div>

        {/* Features */}
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs space-y-[14px]">
          <div className="flex items-center justify-between gap-[12px]">
            <div>
              <h2 className="text-base font-bold text-[#2C0054]">
                Qué incluye la experiencia <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </h2>
              <p className="text-xs text-[#5a5a72]">
                Cada punto aparecerá con palomita en la página del viaje.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateForm((prev) => ({ ...prev, features: [...prev.features, ''] }))
              }
              className="inline-flex cursor-pointer items-center gap-[6px] rounded-[10px] bg-[#2C0054]/10 px-[12px] py-[8px] text-xs font-bold text-[#2C0054] transition-colors hover:bg-[#2C0054] hover:text-white"
            >
              <Plus aria-hidden="true" className="h-[14px] w-[14px]" />
              Agregar elemento
            </button>
          </div>

          <div className="space-y-[10px]">
            {form.features.map((feat, idx) => (
              <div key={idx} className="flex items-center gap-[8px]">
                <input
                  type="text"
                  value={feat}
                  aria-label={`Incluye elemento ${idx + 1}`}
                  onChange={(e) =>
                    updateForm((prev) => {
                      const next = [...prev.features];
                      next[idx] = e.target.value;
                      return { ...prev, features: next };
                    })
                  }
                  placeholder="ej. Vuelo redondo con equipaje incluido"
                  className="min-h-[44px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000]"
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  aria-label="Subir"
                  onClick={() =>
                    updateForm((prev) => ({
                      ...prev,
                      features: moveItem(prev.features, idx, -1),
                    }))
                  }
                  className="inline-flex h-[40px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[#5a5a72] hover:bg-[#f7f5f8] disabled:opacity-25"
                >
                  <ArrowUp aria-hidden="true" className="h-[15px] w-[15px]" />
                </button>
                <button
                  type="button"
                  disabled={idx === form.features.length - 1}
                  aria-label="Bajar"
                  onClick={() =>
                    updateForm((prev) => ({
                      ...prev,
                      features: moveItem(prev.features, idx, 1),
                    }))
                  }
                  className="inline-flex h-[40px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[#5a5a72] hover:bg-[#f7f5f8] disabled:opacity-25"
                >
                  <ArrowDown aria-hidden="true" className="h-[15px] w-[15px]" />
                </button>
                <button
                  type="button"
                  aria-label="Eliminar"
                  onClick={() =>
                    updateForm((prev) => ({
                      ...prev,
                      features:
                        prev.features.length > 1
                          ? prev.features.filter((_, i) => i !== idx)
                          : [''],
                    }))
                  }
                  className="inline-flex h-[40px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-red-600 hover:bg-red-50"
                >
                  <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Terms */}
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs">
          <label htmlFor="trip-terms" className="block text-sm font-bold text-[#2C0054]">
            Términos y Condiciones
          </label>
          <p className="mt-[2px] text-xs text-[#5a5a72]">
            Ya incluye la leyenda estándar; puedes personalizarla para este paquete si aplica.
          </p>
          <textarea
            id="trip-terms"
            rows={3}
            value={form.termsAndConditions}
            onChange={(e) =>
              updateForm((prev) => ({ ...prev, termsAndConditions: e.target.value }))
            }
            className="mt-[10px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[14px] text-sm text-[#060000]"
          />
        </div>
      </div>

      {/* TAB 3: PHOTOS & GALLERY */}
      <div hidden={activeTab !== 'photos'} className="space-y-[20px]">
        {/* Featured image */}
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs">
          <h2 className="text-base font-bold text-[#2C0054]">
            Imagen Principal (Portada) <span aria-hidden="true" className="text-[#c58c00]">*</span>
          </h2>
          <p className="mt-[2px] text-xs text-[#5a5a72]">
            Aparece en las tarjetas del catálogo de viajes y como fondo del hero.
          </p>

          <div className="mt-[14px] flex flex-col gap-[16px] rounded-[14px] border border-[#2C0054]/12 bg-[#f7f5f8] p-[16px] sm:flex-row sm:items-center">
            <div className="h-[120px] w-[180px] shrink-0 overflow-hidden rounded-[12px] border border-[#2C0054]/10 bg-[#ece8f1]">
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={coverMedia?.alt || form.title || 'Portada'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-[4px] text-[#5a5a72]/60">
                  <ImageIcon aria-hidden="true" className="h-[24px] w-[24px]" />
                  <span className="text-xs">Sin portada</span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#2C0054]">
                {coverMedia ? coverMedia.alt || coverMedia.filename : 'Ninguna imagen seleccionada'}
              </p>
              {coverMedia?.filename && (
                <p className="mt-[2px] truncate text-xs text-[#5a5a72]">{coverMedia.filename}</p>
              )}
              <button
                type="button"
                onClick={() =>
                  setPickerState({
                    open: true,
                    selectedId: form.featuredImageId,
                    onSelect: (media) =>
                      updateForm((prev) => ({ ...prev, featuredImageId: media.id })),
                  })
                }
                className="mt-[12px] inline-flex min-h-[40px] cursor-pointer items-center gap-[8px] rounded-[10px] bg-[#2C0054] px-[16px] text-xs font-bold text-white transition-colors hover:bg-[#3f0973]"
              >
                <ImageIcon aria-hidden="true" className="h-[15px] w-[15px]" />
                {coverUrl ? 'Cambiar imagen principal' : 'Elegir o subir imagen'}
              </button>
            </div>
          </div>
        </div>

        {/* Gallery */}
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs space-y-[16px]">
          <div className="flex flex-wrap items-center justify-between gap-[12px]">
            <div>
              <h2 className="text-base font-bold text-[#2C0054]">
                Galería de Imágenes ({form.galleryIds.length})
              </h2>
              <p className="mt-[2px] text-xs text-[#5a5a72]">
                Imágenes complementarias mostradas dentro de la ficha del viaje.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setPickerState({
                  open: true,
                  selectedId: null,
                  onSelect: (media) =>
                    updateForm((prev) =>
                      prev.galleryIds.some((id) => String(id) === String(media.id))
                        ? prev
                        : { ...prev, galleryIds: [...prev.galleryIds, media.id] },
                    ),
                })
              }
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-[6px] rounded-[10px] bg-[#F4B92A] px-[14px] text-xs font-bold text-[#2C0054] transition-colors hover:bg-[#e5a817]"
            >
              <Plus aria-hidden="true" className="h-[15px] w-[15px]" />
              Agregar foto a galería
            </button>
          </div>

          {form.galleryIds.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#2C0054]/18 py-[36px] text-center text-sm text-[#5a5a72]">
              No hay imágenes en la galería todavía.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-[12px] sm:grid-cols-3 md:grid-cols-4">
              {form.galleryIds.map((gid, idx) => {
                const url = resolveMediaUrl(gid, mediaList);
                const m = mediaList.find((item) => String(item.id) === String(gid));
                return (
                  <div
                    key={`${String(gid)}-${idx}`}
                    className="group relative overflow-hidden rounded-[14px] border border-[#2C0054]/12 bg-[#f7f5f8]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#ece8f1]">
                      {url ? (
                        <img
                          src={url}
                          alt={m?.alt || `Foto ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between gap-[4px] p-[8px]">
                      <span className="truncate text-[11px] font-medium text-[#2C0054]">
                        {m?.alt || m?.filename || `#${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        aria-label="Quitar de galería"
                        onClick={() =>
                          updateForm((prev) => ({
                            ...prev,
                            galleryIds: prev.galleryIds.filter((_, i) => i !== idx),
                          }))
                        }
                        className="inline-flex h-[26px] w-[26px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-red-600 hover:bg-red-50"
                      >
                        <X aria-hidden="true" className="h-[14px] w-[14px]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <MediaPickerDialog
        open={pickerState.open}
        mediaList={mediaList}
        selectedId={pickerState.selectedId}
        onSelect={pickerState.onSelect}
        onUploaded={onMediaUploaded}
        onClose={() => setPickerState((prev) => ({ ...prev, open: false }))}
      />
    </form>
  );
}
