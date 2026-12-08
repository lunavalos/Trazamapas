export const PAYLOAD_BASE_URL =
  process.env.NEXT_PUBLIC_PAYLOAD_URL || 'https://trazamapas-back.vercel.app';

export interface AdminUser {
  id: string | number;
  name: string;
  email: string;
  role?: 'admin' | 'user';
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminMedia {
  id: string | number;
  alt: string;
  caption?: string | null;
  filename?: string;
  url?: string;
  sizes?: {
    thumbnail?: { url?: string };
    card?: { url?: string };
  };
  filesize?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type MediaRef = AdminMedia | string | number | null | undefined;

export interface AdminTripCategory {
  id: string | number;
  title: string;
  value?: string;
  iconName?: string | null;
  image?: MediaRef;
  updatedAt?: string;
}

export interface AdminTripOperator {
  id: string | number;
  title: string;
  value?: string;
  logo?: MediaRef;
  updatedAt?: string;
}

export interface AdminBlogCategory {
  id: string | number;
  name: string;
  slug?: string;
  description?: string | null;
  updatedAt?: string;
}

export interface AdminDocument {
  id: string | number;
  title: string;
  documentType: 'rnt' | 'sat' | 'certificado' | 'otro';
  vigencia?: string | null;
  isCurrent?: boolean;
  description?: string | null;
  filename?: string;
  url?: string;
  mimeType?: string;
  filesize?: number;
  updatedAt?: string;
}

export interface AdminTrip {
  id: string | number;
  title: string;
  slug: string;
  categories?: Array<AdminTripCategory | string | number>;
  operator?: AdminTripOperator | string | number | null;
  location: string;
  duration: string;
  bestTime: string;
  price?: string | null;
  airline?: string | null;
  termsAndConditions?: string | null;
  featuredImage?: MediaRef;
  gallery?: Array<MediaRef>;
  shortDesc: string;
  longDesc?: unknown;
  features?: Array<{ id?: string; feature: string }>;
  updatedAt?: string;
}

export type PostLayoutBlock =
  | {
      id?: string;
      blockType: 'mediaBlock';
      image?: MediaRef;
      title?: string | null;
      text: string;
      imagePosition?: 'left' | 'right';
    }
  | {
      id?: string;
      blockType: 'quoteBlock';
      quote: string;
      author?: string | null;
    }
  | {
      id?: string;
      blockType: 'tipBlock';
      title: string;
      description: string;
    }
  | {
      id?: string;
      blockType: 'ctaBlock';
      title: string;
      description?: string | null;
      buttonText: string;
      buttonLink: string;
    };

export interface AdminPost {
  id: string | number;
  title: string;
  slug?: string;
  excerpt: string;
  featuredImage?: MediaRef;
  content?: unknown;
  layout?: PostLayoutBlock[];
  category?: AdminBlogCategory | string | number | null;
  author?: AdminUser | string | number | null;
  publishedAt?: string | null;
  _status?: 'draft' | 'published';
  updatedAt?: string;
}

export const TRIP_ICON_OPTIONS = [
  { label: '🌎 Globo terráqueo', value: 'Globe2' },
  { label: '🎟️ Ticket / Entrada', value: 'Ticket' },
  { label: '🌴 Palmera / Playa', value: 'Palmtree' },
  { label: '🧭 Brújula', value: 'Compass' },
  { label: '🚢 Barco / Crucero', value: 'Ship' },
  { label: '✈️ Avión', value: 'Plane' },
  { label: '📍 Pin de Mapa', value: 'MapPin' },
  { label: '💳 Tarjeta / Compras', value: 'CreditCard' },
  { label: '🎡 Rueda de la Fortuna', value: 'FerrisWheel' },
  { label: '🎢 Montaña Rusa', value: 'RollerCoaster' },
  { label: '🏰 Castillo', value: 'Castle' },
] as const;

export const DOCUMENT_TYPE_OPTIONS = [
  { label: 'Registro Nacional de Turismo (RNT)', value: 'rnt' },
  { label: 'Cédula de Identificación Fiscal (SAT)', value: 'sat' },
  { label: 'Certificado de Agencia', value: 'certificado' },
  { label: 'Otro Documento', value: 'otro' },
] as const;

export const DEFAULT_TRIP_TERMS =
  'Precios por persona en habitación doble o triple (DBL ó TPL P/P). Suplemento según fecha de salida. Tarifas sujetas a disponibilidad y cambios sin previo aviso.';

export function resolveMediaUrl(
  media: MediaRef,
  mediaList?: AdminMedia[],
): string | null {
  if (!media) return null;

  const target =
    typeof media === 'object'
      ? media
      : mediaList?.find((m) => String(m.id) === String(media));

  if (!target) return null;

  let rawUrl = target.sizes?.thumbnail?.url || target.url;
  if (!rawUrl && target.filename) {
    rawUrl = `/media/${target.filename}`;
  } else if (rawUrl && rawUrl.startsWith('/api/media/file/')) {
    rawUrl = rawUrl.replace('/api/media/file/', '/media/');
  }

  if (!rawUrl) return null;
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) return rawUrl;
  return `${PAYLOAD_BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
}

export function resolveDocumentUrl(doc: AdminDocument): string | null {
  let rawUrl = doc.url;
  if (!rawUrl && doc.filename) {
    rawUrl = `/documents/${doc.filename}`;
  } else if (rawUrl && rawUrl.startsWith('/api/documents/file/')) {
    rawUrl = rawUrl.replace('/api/documents/file/', '/documents/');
  }
  if (!rawUrl) return null;
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) return rawUrl;
  return `${PAYLOAD_BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
}

export function extractId(
  ref: { id: string | number } | string | number | null | undefined,
): string | number | null {
  if (ref === null || ref === undefined || ref === '') return null;
  if (typeof ref === 'object' && 'id' in ref) return ref.id;
  return ref;
}

export function slugifyText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// --- Lexical <-> Editable Blocks Conversion ---

export type RichBlockKind = 'paragraph' | 'h2' | 'h3' | 'bullet' | 'number';

export interface EditableRichBlock {
  kind: RichBlockKind;
  text: string;
}

interface LexicalNode {
  type?: string;
  tag?: string;
  listType?: string;
  text?: string;
  children?: LexicalNode[];
}

function collectPlainText(node: LexicalNode): string {
  if (typeof node.text === 'string') return node.text;
  if (Array.isArray(node.children)) {
    return node.children.map(collectPlainText).join('');
  }
  return '';
}

export function lexicalToBlocks(lexical: unknown): EditableRichBlock[] {
  if (!lexical) return [{ kind: 'paragraph', text: '' }];
  if (typeof lexical === 'string') {
    const plain = lexical.replace(/<[^>]+>/g, '').trim();
    return [{ kind: 'paragraph', text: plain }];
  }

  const root = (lexical as { root?: { children?: LexicalNode[] } })?.root;
  if (!root || !Array.isArray(root.children) || root.children.length === 0) {
    return [{ kind: 'paragraph', text: '' }];
  }

  const blocks: EditableRichBlock[] = [];
  for (const child of root.children) {
    if (child.type === 'heading') {
      const kind: RichBlockKind = child.tag === 'h3' || child.tag === 'h4' ? 'h3' : 'h2';
      blocks.push({ kind, text: collectPlainText(child) });
    } else if (child.type === 'list') {
      const kind: RichBlockKind = child.listType === 'number' ? 'number' : 'bullet';
      const lines = (child.children || [])
        .map((li) => collectPlainText(li).trim())
        .filter(Boolean);
      blocks.push({ kind, text: lines.join('\n') });
    } else {
      const text = collectPlainText(child);
      if (text.trim() || blocks.length === 0) {
        blocks.push({ kind: 'paragraph', text });
      }
    }
  }

  return blocks.length > 0 ? blocks : [{ kind: 'paragraph', text: '' }];
}

function makeTextNode(text: string) {
  return {
    type: 'text',
    version: 1,
    text,
    detail: 0,
    format: 0,
    mode: 'normal',
    style: '',
  };
}

export function blocksToLexical(blocks: EditableRichBlock[]) {
  const children: unknown[] = [];

  for (const block of blocks) {
    const trimmed = block.text.trim();
    if (!trimmed) continue;

    if (block.kind === 'h2' || block.kind === 'h3') {
      children.push({
        type: 'heading',
        tag: block.kind,
        version: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        children: [makeTextNode(trimmed)],
      });
    } else if (block.kind === 'bullet' || block.kind === 'number') {
      const lines = trimmed
        .split('\n')
        .map((line) => line.replace(/^[-*•\d.]+\s*/, '').trim())
        .filter(Boolean);

      if (lines.length > 0) {
        children.push({
          type: 'list',
          listType: block.kind,
          tag: block.kind === 'number' ? 'ol' : 'ul',
          start: 1,
          version: 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          children: lines.map((line, index) => ({
            type: 'listitem',
            value: index + 1,
            version: 1,
            direction: 'ltr',
            format: '',
            indent: 0,
            children: [makeTextNode(line)],
          })),
        });
      }
    } else {
      const paragraphs = trimmed.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      for (const p of paragraphs) {
        children.push({
          type: 'paragraph',
          version: 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          textFormat: 0,
          textStyle: '',
          children: [makeTextNode(p)],
        });
      }
    }
  }

  if (children.length === 0) {
    children.push({
      type: 'paragraph',
      version: 1,
      direction: 'ltr',
      format: '',
      indent: 0,
      textFormat: 0,
      textStyle: '',
      children: [makeTextNode('')],
    });
  }

  return {
    root: {
      type: 'root',
      version: 1,
      direction: 'ltr',
      format: '',
      indent: 0,
      children,
    },
  };
}

// --- API Helpers ---

export async function cmsFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: T; errorMessage?: string }> {
  const res = await fetch(`/api/cms/${endpoint.replace(/^\/+/, '')}`, {
    credentials: 'include',
    ...options,
  });

  let data: unknown = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => null);
  }

  if (!res.ok) {
    const obj = data as {
      message?: string;
      errors?: Array<{ message?: string; data?: Array<{ message?: string }> }>;
    } | null;
    const nested = obj?.errors?.[0]?.data?.[0]?.message || obj?.errors?.[0]?.message;
    const errorMessage =
      nested || obj?.message || `Error del servidor (código ${res.status})`;
    return { ok: false, status: res.status, data: data as T, errorMessage };
  }

  return { ok: true, status: res.status, data: data as T };
}

export async function uploadMediaFile(
  file: File,
  alt: string,
  caption?: string,
): Promise<{ ok: boolean; doc?: AdminMedia; errorMessage?: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append(
    '_payload',
    JSON.stringify({
      alt: alt.trim() || file.name,
      ...(caption?.trim() ? { caption: caption.trim() } : {}),
    }),
  );

  const res = await cmsFetch<{ doc?: AdminMedia }>('media', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok || !res.data?.doc) {
    return {
      ok: false,
      errorMessage: res.errorMessage || 'No se pudo subir la imagen.',
    };
  }

  return { ok: true, doc: res.data.doc };
}

export async function uploadDocumentFile(
  file: File,
  payload: {
    title: string;
    documentType: 'rnt' | 'sat' | 'certificado' | 'otro';
    vigencia: string;
    isCurrent: boolean;
    description?: string;
  },
): Promise<{ ok: boolean; doc?: AdminDocument; errorMessage?: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('_payload', JSON.stringify(payload));

  const res = await cmsFetch<{ doc?: AdminDocument }>('documents', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok || !res.data?.doc) {
    return {
      ok: false,
      errorMessage: res.errorMessage || 'No se pudo subir el documento.',
    };
  }

  return { ok: true, doc: res.data.doc };
}
