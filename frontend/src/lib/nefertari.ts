import type { PayloadTrip, PayloadTripCategory, PayloadTripOperator } from './payload';

const NEFERTARI_API_BASE = 'https://nefertaritravel.com.mx/wp-json/custom/v1';
const REVALIDATE_SECONDS = 3600; // 1 hora de caché en el servidor
const FETCH_TIMEOUT_MS = 7000;

export interface NefertariDestinoDef {
  id: number;
  slug: string;
  label: string;
  iconName: string;
  /** Canonical category value for unifying with existing regions */
  canonicalValue: string;
}

export const NEFERTARI_DESTINOS: NefertariDestinoDef[] = [
  { id: 3, slug: 'salidas-garantizadas', label: 'Salidas Garantizadas', iconName: 'Ticket', canonicalValue: 'nf-salidas-garantizadas' },
  { id: 4, slug: 'europa', label: 'Europa', iconName: 'Globe2', canonicalValue: 'mt-europa' },
  { id: 389, slug: 'asia', label: 'Asia', iconName: 'Plane', canonicalValue: 'mt-asia' },
  { id: 5, slug: 'medio-oriente', label: 'Medio Oriente', iconName: 'Compass', canonicalValue: 'mt-moriente' },
  { id: 6, slug: 'america', label: 'América', iconName: 'Compass', canonicalValue: 'nf-america' },
  { id: 2, slug: 'salidas-nacionales', label: 'Nacionales', iconName: 'MapPin', canonicalValue: 'mt-mexico' },
  { id: 388, slug: 'cruceros-en-grecia', label: 'Cruceros', iconName: 'Ship', canonicalValue: 'mt-cruceros' },
];

const DESTINO_BY_ID = new Map(NEFERTARI_DESTINOS.map((d) => [d.id, d]));
const DESTINO_BY_SLUG = new Map(NEFERTARI_DESTINOS.map((d) => [d.slug, d]));

export const NEFERTARI_OPERATOR: PayloadTripOperator = {
  id: 'nefertari',
  title: 'Nefertari',
  value: 'nefertari',
};

interface RawNefertariImage {
  url?: string;
  width?: number;
  height?: number;
}

interface RawNefertariListItem {
  id: number | string;
  slug: string;
  name: string;
  clave?: string;
  dias?: string | number;
  noches?: string | number;
  moneda?: string;
  desde?: string | number;
  impuestos_no_incluidos?: string | number;
  mes_de_salidas?: string[];
  paises?: Array<{ pais?: string }>;
  ciudades?: Array<{ ciudad?: string }>;
  galeria?: string[];
  imagen_destacada?: RawNefertariImage | string | null;
  destinos_detalles?: Array<{ id?: number; name?: string; slug?: string }>;
}

interface RawNefertariDetail extends RawNefertariListItem {
  descripcion?: string;
  flyer?: string;
  url_youtube?: string;
  doble?: string | number;
  triple?: string | number;
  cuadruple?: string | number;
  sencilla?: string | number;
  menor_de_12?: string | number;
  otros_cargos?: string | number;
  anio_salidas?: string;
  suplemento?: Array<{ fecha?: string; costo?: string | number }>;
  si_incluye?: Array<{ 'si-incluido'?: string; 'icono-incluye'?: string }>;
  no_incluido?: Array<{ 'no-incluido'?: string }>;
  itinerario?: Array<{ 'titulo-itinerario'?: string; 'detalle-por-dia'?: string }>;
  opcionales?: Array<{
    opcionales?: string;
    'costo-opcionales'?: string | number;
    moneda?: string;
  }>;
  hoteles_previstos?: string[];
  notas?: Array<{ notas?: string }>;
}

export interface NefertariLiveTrip extends PayloadTrip {
  source: 'nefertari';
  tourCode?: string;
  departmentLabel?: string;
  priceFrom?: number;
  taxes?: number;
  currency?: string;
  roomType?: string;
  cities?: string[];
  countries?: string[];
  departureMonths?: string[];
}

export interface NefertariTripDetail {
  id: string;
  slug: string;
  title: string;
  code?: string;
  description?: string;
  coverImage: string;
  flyerUrl?: string;
  gallery: string[];
  countries: string[];
  cities: string[];
  days?: number;
  nights?: number;
  currency: string;
  priceFrom?: number;
  doble?: number;
  triple?: number;
  cuadruple?: number;
  sencilla?: number;
  menorDe12?: number;
  taxes?: number;
  departureMonths: string[];
  supplements: Array<{ fecha: string; costo: number }>;
  includes: string[];
  notIncludes: string[];
  itinerary: Array<{ dayNumber: string; title: string; description: string }>;
  hotels: string[];
  optionals: Array<{ text: string; cost?: number; currency?: string }>;
  notes: string[];
}

function parseNum(val: unknown): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const n = parseFloat(cleaned);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return undefined;
}

function formatPriceAmount(amount: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount);
}

function resolveCoverImage(
  imagenDestacada: RawNefertariImage | string | null | undefined,
  galeria?: string[],
): string {
  if (typeof imagenDestacada === 'string' && imagenDestacada.startsWith('http')) {
    return imagenDestacada;
  }
  if (
    imagenDestacada &&
    typeof imagenDestacada === 'object' &&
    typeof imagenDestacada.url === 'string' &&
    imagenDestacada.url.startsWith('http')
  ) {
    return imagenDestacada.url;
  }
  if (Array.isArray(galeria)) {
    const first = galeria.find((u) => typeof u === 'string' && u.startsWith('http'));
    if (first) return first;
  }
  return '/images/04_desfile_personajes_disneyland_california.webp';
}

function mapRawToLiveTrip(
  raw: RawNefertariListItem,
  fallbackDestino: NefertariDestinoDef,
): NefertariLiveTrip {
  const days = parseNum(raw.dias) || 0;
  const nights = parseNum(raw.noches) || 0;
  const durationParts: string[] = [];
  if (days > 0) durationParts.push(`${days} ${days === 1 ? 'día' : 'días'}`);
  if (nights > 0) durationParts.push(`${nights} ${nights === 1 ? 'noche' : 'noches'}`);
  const duration = durationParts.length > 0 ? durationParts.join(' · ') : 'Consultar duración';

  const countries = Array.isArray(raw.paises)
    ? raw.paises.map((p) => p?.pais?.trim()).filter((x): x is string => Boolean(x))
    : [];
  const cities = Array.isArray(raw.ciudades)
    ? raw.ciudades.map((c) => c?.ciudad?.trim()).filter((x): x is string => Boolean(x))
    : [];
  const departureMonths = Array.isArray(raw.mes_de_salidas)
    ? raw.mes_de_salidas.map((m) => String(m).trim()).filter(Boolean)
    : [];

  // Mapear destinos_detalles a categorías canónicas
  const catMap = new Map<string, PayloadTripCategory>();
  const addCat = (def: NefertariDestinoDef) => {
    if (!catMap.has(def.canonicalValue)) {
      catMap.set(def.canonicalValue, {
        id: def.canonicalValue,
        title: def.label,
        value: def.canonicalValue,
        iconName: def.iconName,
      });
    }
  };

  if (Array.isArray(raw.destinos_detalles) && raw.destinos_detalles.length > 0) {
    for (const det of raw.destinos_detalles) {
      const def =
        (det.id ? DESTINO_BY_ID.get(det.id) : undefined) ||
        (det.slug ? DESTINO_BY_SLUG.get(det.slug) : undefined);
      if (def) addCat(def);
    }
  }
  addCat(fallbackDestino);

  // Elegir etiqueta principal de región (preferir región geográfica antes que "Salidas Garantizadas")
  const cats = Array.from(catMap.values());
  const primaryCat =
    cats.find((c) => c.value !== 'nf-salidas-garantizadas') || cats[0];

  const location =
    countries.length > 0
      ? countries.join(', ')
      : cities.slice(0, 3).join(', ') || primaryCat?.title || 'Internacional';

  const priceFrom = parseNum(raw.desde);
  const taxes = parseNum(raw.impuestos_no_incluidos);
  const currency = raw.moneda || 'USD';

  let priceStr: string | undefined;
  if (priceFrom) {
    priceStr = `Desde $${formatPriceAmount(priceFrom)} ${currency}`;
    if (taxes) {
      priceStr += ` + $${formatPriceAmount(taxes)} imp.`;
    }
  }

  const coverUrl = resolveCoverImage(raw.imagen_destacada, raw.galeria);
  const shortDesc =
    cities.length > 0
      ? `Visitando ${cities.slice(0, 6).join(', ')}${cities.length > 6 ? ' y más' : ''}.`
      : `Paquete de ${duration} por ${location}.`;

  return {
    id: `nf-${raw.id}`,
    source: 'nefertari',
    tourCode: raw.clave?.trim() || undefined,
    title: raw.name.trim(),
    slug: `nf-${raw.slug}`,
    location,
    duration,
    bestTime:
      departureMonths.length > 0
        ? `Salidas: ${departureMonths.join(', ')}`
        : 'Salidas programadas',
    price: priceStr,
    shortDesc,
    featuredImage: { url: coverUrl },
    categories: cats,
    operator: NEFERTARI_OPERATOR,
    departmentLabel: primaryCat?.title || fallbackDestino.label,
    priceFrom,
    taxes,
    currency,
    roomType: 'DBL',
    cities,
    countries,
    departureMonths,
  };
}

async function fetchToursByDestino(
  destino: NefertariDestinoDef,
): Promise<RawNefertariListItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(
      `${NEFERTARI_API_BASE}/get-tours-by-destino?destino=${destino.id}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TrazaMapasWeb/1.0',
        },
        signal: controller.signal,
        next: { revalidate: REVALIDATE_SECONDS },
      },
    );
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as RawNefertariListItem[]) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function getNefertariTrips(): Promise<{
  trips: NefertariLiveTrip[];
  categories: PayloadTripCategory[];
}> {
  const results = await Promise.all(
    NEFERTARI_DESTINOS.map(async (destino) => ({
      destino,
      items: await fetchToursByDestino(destino),
    })),
  );

  const byId = new Map<string, NefertariLiveTrip>();
  const activeCatValues = new Set<string>();

  for (const { destino, items } of results) {
    for (const raw of items) {
      if (!raw || !raw.slug || !raw.name) continue;
      const key = String(raw.id || raw.slug);
      const mapped = mapRawToLiveTrip(raw, destino);

      for (const c of (mapped.categories || []) as PayloadTripCategory[]) {
        if (c?.value) activeCatValues.add(c.value);
      }

      const existing = byId.get(key);
      if (!existing) {
        byId.set(key, mapped);
      } else {
        // Combinar categorías si el mismo viaje apareció en varios destinos
        const existingCats = (existing.categories || []) as PayloadTripCategory[];
        const incomingCats = (mapped.categories || []) as PayloadTripCategory[];
        const seen = new Set(existingCats.map((c) => c.value));
        for (const c of incomingCats) {
          if (!seen.has(c.value)) {
            existingCats.push(c);
            seen.add(c.value);
          }
        }
        existing.categories = existingCats;
      }
    }
  }

  const uniqueCatDefs = new Map<string, PayloadTripCategory>();
  for (const d of NEFERTARI_DESTINOS) {
    if (activeCatValues.has(d.canonicalValue) && !uniqueCatDefs.has(d.canonicalValue)) {
      uniqueCatDefs.set(d.canonicalValue, {
        id: d.canonicalValue,
        title: d.label,
        value: d.canonicalValue,
        iconName: d.iconName,
      });
    }
  }

  return {
    trips: Array.from(byId.values()),
    categories: Array.from(uniqueCatDefs.values()),
  };
}

export function extractNefertariSlug(slug: string): string | null {
  if (!slug.toLowerCase().startsWith('nf-')) return null;
  const rest = slug.slice(3).trim();
  return rest || null;
}

export async function getNefertariTripDetail(
  nefertariSlug: string,
): Promise<NefertariTripDetail | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS + 1500);

  let raw: RawNefertariDetail;
  try {
    const res = await fetch(
      `${NEFERTARI_API_BASE}/get-tour-by-slug?slug=${encodeURIComponent(nefertariSlug)}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TrazaMapasWeb/1.0',
        },
        signal: controller.signal,
        next: { revalidate: REVALIDATE_SECONDS },
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data !== 'object' || !data.name) return null;
    raw = data as RawNefertariDetail;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }

  const gallery = Array.isArray(raw.galeria)
    ? raw.galeria.filter((u): u is string => typeof u === 'string' && u.startsWith('http'))
    : [];

  const coverImage = resolveCoverImage(raw.imagen_destacada, gallery);

  const countries = Array.isArray(raw.paises)
    ? raw.paises.map((p) => p?.pais?.trim()).filter((x): x is string => Boolean(x))
    : [];
  const cities = Array.isArray(raw.ciudades)
    ? raw.ciudades.map((c) => c?.ciudad?.trim()).filter((x): x is string => Boolean(x))
    : [];
  const departureMonths = Array.isArray(raw.mes_de_salidas)
    ? raw.mes_de_salidas.map((m) => String(m).trim()).filter(Boolean)
    : [];

  const supplements = Array.isArray(raw.suplemento)
    ? raw.suplemento
        .filter((s) => s?.fecha)
        .map((s) => ({
          fecha: String(s.fecha).trim(),
          costo: parseNum(s.costo) || 0,
        }))
    : [];

  const includes = Array.isArray(raw.si_incluye)
    ? raw.si_incluye
        .map((i) => i?.['si-incluido']?.trim())
        .filter((x): x is string => Boolean(x))
    : [];

  const notIncludes = Array.isArray(raw.no_incluido)
    ? raw.no_incluido
        .map((i) => i?.['no-incluido']?.trim())
        .filter((x): x is string => Boolean(x))
    : [];

  const itinerary = Array.isArray(raw.itinerario)
    ? raw.itinerario
        .filter((d) => d?.['titulo-itinerario'] || d?.['detalle-por-dia'])
        .map((d, idx) => ({
          dayNumber: String(idx + 1).padStart(2, '0'),
          title: (d['titulo-itinerario'] || `Día ${idx + 1}`).trim(),
          description: (d['detalle-por-dia'] || '').trim(),
        }))
    : [];

  const hotels = Array.isArray(raw.hoteles_previstos)
    ? raw.hoteles_previstos.map((h) => String(h).trim()).filter(Boolean)
    : [];

  const optionals = Array.isArray(raw.opcionales)
    ? raw.opcionales
        .map((o) => ({
          text: (o?.opcionales || '').trim(),
          cost: parseNum(o?.['costo-opcionales']),
          currency: o?.moneda || raw.moneda || 'USD',
        }))
        .filter((o) => Boolean(o.text))
    : [];

  const notes = Array.isArray(raw.notas)
    ? raw.notas.map((n) => n?.notas?.trim()).filter((x): x is string => Boolean(x))
    : [];

  return {
    id: String(raw.id),
    slug: raw.slug,
    title: raw.name.trim(),
    code: raw.clave?.trim() || undefined,
    description: raw.descripcion?.trim() || undefined,
    coverImage,
    flyerUrl:
      typeof raw.flyer === 'string' && raw.flyer.startsWith('http')
        ? raw.flyer
        : undefined,
    gallery,
    countries,
    cities,
    days: parseNum(raw.dias),
    nights: parseNum(raw.noches),
    currency: raw.moneda || 'USD',
    priceFrom: parseNum(raw.desde),
    doble: parseNum(raw.doble),
    triple: parseNum(raw.triple),
    cuadruple: parseNum(raw.cuadruple),
    sencilla: parseNum(raw.sencilla),
    menorDe12: parseNum(raw.menor_de_12),
    taxes: parseNum(raw.impuestos_no_incluidos),
    departureMonths,
    supplements,
    includes,
    notIncludes,
    itinerary,
    hotels,
    optionals,
    notes,
  };
}
