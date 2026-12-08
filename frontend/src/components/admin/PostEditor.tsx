'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Image as ImageIcon,
  Lightbulb,
  Megaphone,
  Quote,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import {
  type AdminBlogCategory,
  type AdminMedia,
  type AdminPost,
  type AdminUser,
  type EditableRichBlock,
  type PostLayoutBlock,
  blocksToLexical,
  cmsFetch,
  extractId,
  lexicalToBlocks,
  resolveMediaUrl,
  slugifyText,
} from './types';
import { LexicalBlockEditor } from './LexicalBlockEditor';
import { MediaPickerDialog } from './MediaPickerDialog';

type PostTab = 'general' | 'content' | 'blocks';

interface PostFormState {
  title: string;
  slug: string;
  excerpt: string;
  featuredImageId: string | number | null;
  categoryId: string | number | null;
  authorId: string | number | null;
  publishedAt: string;
  status: 'draft' | 'published';
  contentBlocks: EditableRichBlock[];
  layout: PostLayoutBlock[];
}

function toDatetimeLocal(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function buildInitialPostState(
  doc: AdminPost | null,
  currentUser: AdminUser,
): PostFormState {
  if (!doc) {
    return {
      title: '',
      slug: '',
      excerpt: '',
      featuredImageId: null,
      categoryId: null,
      authorId: currentUser.id,
      publishedAt: toDatetimeLocal(new Date().toISOString()),
      status: 'published',
      contentBlocks: [{ kind: 'paragraph', text: '' }],
      layout: [],
    };
  }

  return {
    title: doc.title || '',
    slug: doc.slug || '',
    excerpt: doc.excerpt || '',
    featuredImageId: extractId(doc.featuredImage),
    categoryId: extractId(doc.category),
    authorId: extractId(doc.author) || currentUser.id,
    publishedAt: toDatetimeLocal(doc.publishedAt),
    status: doc._status === 'draft' ? 'draft' : 'published',
    contentBlocks: lexicalToBlocks(doc.content),
    layout: (doc.layout || []).map((block) => {
      if (block.blockType === 'mediaBlock') {
        return {
          ...block,
          image: extractId(block.image),
          imagePosition: block.imagePosition === 'right' ? 'right' : 'left',
        };
      }
      return block;
    }),
  };
}

interface PostEditorProps {
  post: AdminPost | null;
  blogCategories: AdminBlogCategory[];
  users: AdminUser[];
  currentUser: AdminUser;
  mediaList: AdminMedia[];
  onMediaUploaded: (media: AdminMedia) => void;
  onSaved: (doc: AdminPost) => Promise<void>;
  onCancel: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function PostEditor({
  post,
  blogCategories,
  users,
  currentUser,
  mediaList,
  onMediaUploaded,
  onSaved,
  onCancel,
  onNotify,
}: PostEditorProps) {
  const isNew = !post;
  const [form, setForm] = useState<PostFormState>(() =>
    buildInitialPostState(post, currentUser),
  );
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [activeTab, setActiveTab] = useState<PostTab>('general');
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

  const updateForm = (updater: (prev: PostFormState) => PostFormState) => {
    setForm(updater);
    setDirty(true);
    if (error) setError(null);
  };

  const addLayoutBlock = (type: PostLayoutBlock['blockType']) => {
    let block: PostLayoutBlock;
    if (type === 'mediaBlock') {
      block = {
        blockType: 'mediaBlock',
        image: null,
        title: '',
        text: '',
        imagePosition: 'left',
      };
    } else if (type === 'quoteBlock') {
      block = { blockType: 'quoteBlock', quote: '', author: '' };
    } else if (type === 'tipBlock') {
      block = {
        blockType: 'tipBlock',
        title: 'Tip de Viaje TrazaMapas',
        description: '',
      };
    } else {
      block = {
        blockType: 'ctaBlock',
        title: '¿Quieres planear este viaje con nosotros?',
        description:
          'Nuestros asesores certificados te ayudan a cotizar y diseñar el itinerario perfecto con atención personalizada.',
        buttonText: 'Cotizar Viaje Ahora',
        buttonLink: '/contacto',
      };
    }

    updateForm((prev) => ({ ...prev, layout: [...prev.layout, block] }));
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= form.layout.length) return;
    updateForm((prev) => {
      const next = [...prev.layout];
      const [removed] = next.splice(idx, 1);
      next.splice(target, 0, removed);
      return { ...prev, layout: next };
    });
  };

  const savePost = async (targetStatus: 'draft' | 'published') => {
    setError(null);

    if (!form.title.trim()) {
      setActiveTab('general');
      setError('Escribe el título del artículo.');
      return;
    }

    if (targetStatus === 'published') {
      if (!form.excerpt.trim()) {
        setActiveTab('general');
        setError('Escribe un resumen / extracto antes de publicar.');
        return;
      }
      if (!form.categoryId) {
        setActiveTab('general');
        setError('Selecciona una categoría del blog.');
        return;
      }
      if (!form.featuredImageId) {
        setActiveTab('general');
        setError('Selecciona una imagen destacada / portada.');
        return;
      }
    }

    const sanitizedLayout = form.layout
      .map((block) => {
        if (block.blockType === 'mediaBlock') {
          const imgId = extractId(block.image);
          if (!imgId && targetStatus === 'published') return null;
          return {
            blockType: 'mediaBlock',
            image: imgId,
            title: block.title?.trim() || undefined,
            text: block.text,
            imagePosition: block.imagePosition || 'left',
          };
        }
        if (block.blockType === 'quoteBlock') {
          return {
            blockType: 'quoteBlock',
            quote: block.quote,
            author: block.author?.trim() || undefined,
          };
        }
        if (block.blockType === 'tipBlock') {
          return {
            blockType: 'tipBlock',
            title: block.title,
            description: block.description,
          };
        }
        return {
          blockType: 'ctaBlock',
          title: block.title,
          description: block.description?.trim() || undefined,
          buttonText: block.buttonText,
          buttonLink: block.buttonLink,
        };
      })
      .filter(Boolean);

    const body = {
      title: form.title.trim(),
      slug: slugifyText(form.slug || form.title),
      excerpt: form.excerpt.trim(),
      featuredImage: form.featuredImageId || undefined,
      category: form.categoryId || undefined,
      author: form.authorId || undefined,
      publishedAt: form.publishedAt
        ? new Date(form.publishedAt).toISOString()
        : targetStatus === 'published'
          ? new Date().toISOString()
          : undefined,
      content: blocksToLexical(form.contentBlocks),
      layout: sanitizedLayout,
      _status: targetStatus,
    };

    setSaving(true);
    const qs = targetStatus === 'draft' ? 'depth=1&draft=true' : 'depth=1';
    const endpoint = isNew ? `posts?${qs}` : `posts/${post.id}?${qs}`;
    const res = await cmsFetch<{ doc?: AdminPost }>(endpoint, {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setSaving(false);

    if (!res.ok || !res.data?.doc) {
      const msg = res.errorMessage || 'No se pudo guardar el artículo.';
      setError(msg);
      onNotify(msg, 'error');
      return;
    }

    setDirty(false);
    setForm((prev) => ({ ...prev, status: targetStatus }));
    onNotify(
      targetStatus === 'draft'
        ? 'Borrador guardado.'
        : isNew
          ? 'Artículo publicado correctamente.'
          : 'Artículo actualizado y publicado.',
    );
    await onSaved(res.data.doc);
  };

  const coverUrl = resolveMediaUrl(form.featuredImageId, mediaList);
  const coverMedia = mediaList.find((m) => String(m.id) === String(form.featuredImageId));

  const tabs: Array<{ id: PostTab; label: string; count?: number }> = [
    { id: 'general', label: '1. Datos y Portada' },
    { id: 'content', label: '2. Contenido Principal', count: form.contentBlocks.length },
    { id: 'blocks', label: '3. Bloques Modulares', count: form.layout.length },
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        savePost('published');
      }}
      className="space-y-[24px] pb-[64px]"
    >
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-20 -mx-[16px] border-b border-[#2C0054]/10 bg-[#f7f5f8]/95 px-[16px] py-[14px] backdrop-blur-md sm:-mx-[32px] sm:px-[32px]">
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="flex min-w-0 items-center gap-[12px]">
            <button
              type="button"
              onClick={onCancel}
              aria-label="Volver al Blog"
              className="inline-flex h-[40px] w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[#2C0054]/15 bg-white text-[#2C0054] transition-colors hover:bg-[#ece8f1]"
            >
              <ArrowLeft aria-hidden="true" className="h-[16px] w-[16px]" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-[8px]">
                <h1 className="truncate text-lg font-bold text-[#2C0054] sm:text-xl">
                  {isNew ? 'Nuevo Artículo' : form.title || 'Editar Artículo'}
                </h1>
                <span
                  className={`rounded-full px-[10px] py-[2px] text-[11px] font-bold ${
                    form.status === 'published'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {form.status === 'published' ? 'Publicado' : 'Borrador'}
                </span>
                {dirty && (
                  <span className="rounded-full bg-[#F4B92A]/25 px-[8px] py-[2px] text-[11px] font-bold text-[#7c5600]">
                    Sin guardar
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[#5a5a72]">
                {form.slug ? `/consejos/${form.slug}` : 'Completa los datos para publicar'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-[8px]">
            {!isNew && post.slug && (
              <a
                href={`/consejos/${post.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-[6px] rounded-[12px] border border-[#2C0054]/15 bg-white px-[12px] text-sm font-semibold text-[#2C0054] hover:border-[#2C0054]"
              >
                <span>Ver</span>
                <ExternalLink aria-hidden="true" className="h-[14px] w-[14px]" />
              </a>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => savePost('draft')}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-[6px] rounded-[12px] border border-[#2C0054]/20 bg-white px-[14px] text-sm font-semibold text-[#2C0054] transition-colors hover:bg-[#ece8f1] disabled:opacity-60"
            >
              <Save aria-hidden="true" className="h-[15px] w-[15px]" />
              <span>Guardar borrador</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-[8px] rounded-[12px] bg-[#F4B92A] px-[18px] text-sm font-bold text-[#2C0054] shadow-xs transition-colors hover:bg-[#e5a817] disabled:opacity-60"
            >
              <Send aria-hidden="true" className="h-[15px] w-[15px]" />
              <span>{saving ? 'Guardando...' : 'Publicar'}</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Secciones del artículo"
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

      {/* TAB 1: GENERAL */}
      <div hidden={activeTab !== 'general'} className="space-y-[20px]">
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs space-y-[18px]">
          <div className="grid gap-[16px] sm:grid-cols-2">
            <div>
              <label htmlFor="post-title" className="block text-sm font-semibold text-[#2C0054]">
                Título del Artículo <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <input
                id="post-title"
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
                placeholder="ej. 5 consejos para tu primer viaje a Disney"
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] text-base text-[#060000]"
              />
            </div>

            <div>
              <label htmlFor="post-slug" className="block text-sm font-semibold text-[#2C0054]">
                URL Slug
              </label>
              <div className="mt-[6px] flex items-center rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8]">
                <span className="select-none pl-[14px] text-sm text-[#5a5a72]">/consejos/</span>
                <input
                  id="post-slug"
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    updateForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="consejos-primer-viaje-disney"
                  className="min-h-[46px] w-full bg-transparent pr-[14px] pl-[4px] text-base text-[#060000] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-[16px] sm:grid-cols-3">
            <div>
              <label htmlFor="post-cat" className="block text-sm font-semibold text-[#2C0054]">
                Categoría <span aria-hidden="true" className="text-[#c58c00]">*</span>
              </label>
              <select
                id="post-cat"
                value={form.categoryId ? String(form.categoryId) : ''}
                onChange={(e) => {
                  const found = blogCategories.find((c) => String(c.id) === e.target.value);
                  updateForm((prev) => ({ ...prev, categoryId: found ? found.id : null }));
                }}
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-base text-[#060000]"
              >
                <option value="">Selecciona una categoría</option>
                {blogCategories.map((c) => (
                  <option key={String(c.id)} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="post-author" className="block text-sm font-semibold text-[#2C0054]">
                Autor
              </label>
              <select
                id="post-author"
                value={form.authorId ? String(form.authorId) : ''}
                onChange={(e) => {
                  const found = users.find((u) => String(u.id) === e.target.value);
                  updateForm((prev) => ({ ...prev, authorId: found ? found.id : null }));
                }}
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-base text-[#060000]"
              >
                <option value="">Sin autor</option>
                {users.map((u) => (
                  <option key={String(u.id)} value={String(u.id)}>
                    {u.name || u.email}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="post-date" className="block text-sm font-semibold text-[#2C0054]">
                Fecha de publicación
              </label>
              <input
                id="post-date"
                type="datetime-local"
                value={form.publishedAt}
                onChange={(e) => updateForm((prev) => ({ ...prev, publishedAt: e.target.value }))}
                className="mt-[6px] min-h-[46px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm text-[#060000]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="post-excerpt" className="block text-sm font-semibold text-[#2C0054]">
              Resumen / Extracto <span aria-hidden="true" className="text-[#c58c00]">*</span>
            </label>
            <textarea
              id="post-excerpt"
              rows={3}
              value={form.excerpt}
              onChange={(e) => updateForm((prev) => ({ ...prev, excerpt: e.target.value }))}
              placeholder="Resumen breve que aparece en la tarjeta del blog y en Google..."
              className="mt-[6px] w-full rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[14px] text-base text-[#060000]"
            />
          </div>

          {/* Featured image */}
          <div>
            <span className="block text-sm font-semibold text-[#2C0054]">
              Imagen Destacada / Portada <span aria-hidden="true" className="text-[#c58c00]">*</span>
            </span>
            <div className="mt-[10px] flex flex-col gap-[16px] rounded-[14px] border border-[#2C0054]/12 bg-[#f7f5f8] p-[14px] sm:flex-row sm:items-center">
              <div className="h-[110px] w-[170px] shrink-0 overflow-hidden rounded-[12px] border border-[#2C0054]/10 bg-[#ece8f1]">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={coverMedia?.alt || form.title || 'Portada'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-[4px] text-[#5a5a72]/60">
                    <ImageIcon aria-hidden="true" className="h-[22px] w-[22px]" />
                    <span className="text-xs">Sin imagen</span>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#2C0054]">
                  {coverMedia ? coverMedia.alt || coverMedia.filename : 'Ninguna imagen seleccionada'}
                </p>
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
                  className="mt-[10px] inline-flex min-h-[40px] cursor-pointer items-center gap-[8px] rounded-[10px] bg-[#2C0054] px-[14px] text-xs font-bold text-white hover:bg-[#3f0973]"
                >
                  <ImageIcon aria-hidden="true" className="h-[14px] w-[14px]" />
                  {coverUrl ? 'Cambiar portada' : 'Elegir o subir imagen'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TAB 2: CONTENT */}
      <div hidden={activeTab !== 'content'}>
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[24px] shadow-xs">
          <LexicalBlockEditor
            label="Contenido principal del artículo"
            hint="Combina párrafos, subtítulos y listas para estructurar tu artículo de consejos."
            blocks={form.contentBlocks}
            onChange={(next) => updateForm((prev) => ({ ...prev, contentBlocks: next }))}
          />
        </div>
      </div>

      {/* TAB 3: MODULAR BLOCKS */}
      <div hidden={activeTab !== 'blocks'} className="space-y-[18px]">
        <div className="rounded-[18px] border border-[#2C0054]/10 bg-white p-[20px] shadow-xs">
          <p className="text-sm font-bold text-[#2C0054]">Agregar bloque modular al artículo</p>
          <p className="mt-[2px] text-xs text-[#5a5a72]">
            Inserta bloques visuales especiales debajo del contenido principal.
          </p>
          <div className="mt-[14px] flex flex-wrap gap-[8px]">
            <button
              type="button"
              onClick={() => addLayoutBlock('mediaBlock')}
              className="inline-flex cursor-pointer items-center gap-[8px] rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] py-[10px] text-xs font-bold text-[#2C0054] hover:bg-[#2C0054] hover:text-white"
            >
              <ImageIcon aria-hidden="true" className="h-[15px] w-[15px]" />
              + Imagen y Texto (50/50)
            </button>
            <button
              type="button"
              onClick={() => addLayoutBlock('tipBlock')}
              className="inline-flex cursor-pointer items-center gap-[8px] rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] py-[10px] text-xs font-bold text-[#2C0054] hover:bg-[#2C0054] hover:text-white"
            >
              <Lightbulb aria-hidden="true" className="h-[15px] w-[15px]" />
              + Tip de Viaje
            </button>
            <button
              type="button"
              onClick={() => addLayoutBlock('quoteBlock')}
              className="inline-flex cursor-pointer items-center gap-[8px] rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] py-[10px] text-xs font-bold text-[#2C0054] hover:bg-[#2C0054] hover:text-white"
            >
              <Quote aria-hidden="true" className="h-[15px] w-[15px]" />
              + Cita Destacada
            </button>
            <button
              type="button"
              onClick={() => addLayoutBlock('ctaBlock')}
              className="inline-flex cursor-pointer items-center gap-[8px] rounded-[12px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[14px] py-[10px] text-xs font-bold text-[#2C0054] hover:bg-[#2C0054] hover:text-white"
            >
              <Megaphone aria-hidden="true" className="h-[15px] w-[15px]" />
              + Botón / Llamado a la Acción
            </button>
          </div>
        </div>

        {form.layout.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[#2C0054]/18 bg-white py-[40px] text-center text-sm text-[#5a5a72]">
            No hay bloques modulares agregados (son opcionales).
          </div>
        ) : (
          <div className="space-y-[14px]">
            {form.layout.map((block, idx) => (
              <div
                key={idx}
                className="rounded-[18px] border border-[#2C0054]/12 bg-white p-[20px] shadow-xs space-y-[14px]"
              >
                <div className="flex items-center justify-between border-b border-[#2C0054]/10 pb-[10px]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2C0054]">
                    {block.blockType === 'mediaBlock' && 'Bloque: Imagen y Texto (50/50)'}
                    {block.blockType === 'tipBlock' && 'Bloque: Tip de Viaje'}
                    {block.blockType === 'quoteBlock' && 'Bloque: Cita Destacada'}
                    {block.blockType === 'ctaBlock' && 'Bloque: Llamado a la Acción (CTA)'}
                  </span>
                  <div className="flex items-center gap-[4px]">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBlock(idx, -1)}
                      aria-label="Subir bloque"
                      className="inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[8px] text-[#5a5a72] hover:bg-[#f7f5f8] disabled:opacity-25"
                    >
                      <ArrowUp aria-hidden="true" className="h-[15px] w-[15px]" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.layout.length - 1}
                      onClick={() => moveBlock(idx, 1)}
                      aria-label="Bajar bloque"
                      className="inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[8px] text-[#5a5a72] hover:bg-[#f7f5f8] disabled:opacity-25"
                    >
                      <ArrowDown aria-hidden="true" className="h-[15px] w-[15px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateForm((prev) => ({
                          ...prev,
                          layout: prev.layout.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Eliminar bloque"
                      className="inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[8px] text-red-600 hover:bg-red-50"
                    >
                      <Trash2 aria-hidden="true" className="h-[15px] w-[15px]" />
                    </button>
                  </div>
                </div>

                {block.blockType === 'mediaBlock' && (
                  <div className="grid gap-[14px] sm:grid-cols-12">
                    <div className="sm:col-span-4 space-y-[10px]">
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-[12px] border border-[#2C0054]/12 bg-[#ece8f1]">
                        {resolveMediaUrl(block.image, mediaList) ? (
                          <img
                            src={resolveMediaUrl(block.image, mediaList)!}
                            alt={block.title || 'Imagen'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-[#5a5a72]">
                            Sin imagen
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPickerState({
                            open: true,
                            selectedId: extractId(block.image),
                            onSelect: (media) =>
                              updateForm((prev) => {
                                const next = [...prev.layout];
                                next[idx] = { ...block, image: media.id };
                                return { ...prev, layout: next };
                              }),
                          })
                        }
                        className="w-full cursor-pointer rounded-[10px] border border-[#2C0054]/20 py-[8px] text-xs font-bold text-[#2C0054] hover:bg-[#f7f5f8]"
                      >
                        Elegir imagen
                      </button>
                    </div>
                    <div className="sm:col-span-8 space-y-[12px]">
                      <input
                        type="text"
                        value={block.title || ''}
                        onChange={(e) =>
                          updateForm((prev) => {
                            const next = [...prev.layout];
                            next[idx] = { ...block, title: e.target.value };
                            return { ...prev, layout: next };
                          })
                        }
                        placeholder="Título (opcional)"
                        className="min-h-[42px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm text-[#060000]"
                      />
                      <textarea
                        rows={3}
                        value={block.text}
                        onChange={(e) =>
                          updateForm((prev) => {
                            const next = [...prev.layout];
                            next[idx] = { ...block, text: e.target.value };
                            return { ...prev, layout: next };
                          })
                        }
                        placeholder="Texto del bloque..."
                        className="w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[12px] text-sm text-[#060000]"
                      />
                      <select
                        value={block.imagePosition || 'left'}
                        onChange={(e) =>
                          updateForm((prev) => {
                            const next = [...prev.layout];
                            next[idx] = {
                              ...block,
                              imagePosition: e.target.value === 'right' ? 'right' : 'left',
                            };
                            return { ...prev, layout: next };
                          })
                        }
                        className="min-h-[40px] rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-xs font-semibold text-[#2C0054]"
                      >
                        <option value="left">Imagen a la izquierda / Texto a la derecha</option>
                        <option value="right">Imagen a la derecha / Texto a la izquierda</option>
                      </select>
                    </div>
                  </div>
                )}

                {block.blockType === 'tipBlock' && (
                  <div className="space-y-[12px]">
                    <input
                      type="text"
                      value={block.title}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, title: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Título del consejo"
                      className="min-h-[42px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm font-semibold text-[#060000]"
                    />
                    <textarea
                      rows={3}
                      value={block.description}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, description: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Descripción o recomendación..."
                      className="w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[12px] text-sm text-[#060000]"
                    />
                  </div>
                )}

                {block.blockType === 'quoteBlock' && (
                  <div className="space-y-[12px]">
                    <textarea
                      rows={2}
                      value={block.quote}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, quote: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Frase destacada o cita..."
                      className="w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[12px] text-sm text-[#060000]"
                    />
                    <input
                      type="text"
                      value={block.author || ''}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, author: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Autor o fuente (opcional)"
                      className="min-h-[42px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm text-[#060000]"
                    />
                  </div>
                )}

                {block.blockType === 'ctaBlock' && (
                  <div className="grid gap-[12px] sm:grid-cols-2">
                    <input
                      type="text"
                      value={block.title}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, title: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Encabezado del llamado a la acción"
                      className="min-h-[42px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm font-semibold text-[#060000] sm:col-span-2"
                    />
                    <textarea
                      rows={2}
                      value={block.description || ''}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, description: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Texto explicativo..."
                      className="w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] p-[12px] text-sm text-[#060000] sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={block.buttonText}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, buttonText: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Texto del botón"
                      className="min-h-[42px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm text-[#060000]"
                    />
                    <input
                      type="text"
                      value={block.buttonLink}
                      onChange={(e) =>
                        updateForm((prev) => {
                          const next = [...prev.layout];
                          next[idx] = { ...block, buttonLink: e.target.value };
                          return { ...prev, layout: next };
                        })
                      }
                      placeholder="Enlace (ej. /contacto)"
                      className="min-h-[42px] w-full rounded-[10px] border border-[#2C0054]/15 bg-[#f7f5f8] px-[12px] text-sm text-[#060000]"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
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
