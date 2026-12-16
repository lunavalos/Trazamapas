import type { PayloadTrip, PayloadTripCategory, PayloadTripOperator } from './payload';

const VIAJELY_BASE_URL = 'https://viaje.ly';
const VIAJELY_AGENCY_SLUG = 'trazamapas';
const REVALIDATE_SECONDS = 3600; // 1 hora de caché en el servidor
const FETCH_TIMEOUT_MS = 6000;

export interface MegaTravelRegionDef {
  key: string;
  label: string;
  iconName: string;
}

export const MEGATRAVEL_REGIONS: MegaTravelRegionDef[] = [
  { key: 'europa', label: 'Europa', iconName: 'Globe2' },
  { key: 'cruceros', label: 'Cruceros', iconName: 'Ship' },
  { key: 'usa', label: 'Estados Unidos', iconName: 'Castle' },
  { key: 'canada', label: 'Canadá', iconName: 'Compass' },
  { key: 'caribe', label: 'Cuba y Caribe', iconName: 'Palmtree' },
  { key: 'mexico', label: 'Nacionales', iconName: 'MapPin' },
  { key: 'sudamerica', label: 'Sudamérica', iconName: 'Compass' },
  { key: 'centroamerica', label: 'Centroamérica', iconName: 'Palmtree' },
  { key: 'asia', label: 'Asia', iconName: 'Plane' },
  { key: 'moriente', label: 'Medio Oriente', iconName: 'Compass' },
  { key: 'africa', label: 'África', iconName: 'Globe2' },
];

const REGION_BY_KEY = new Map(MEGATRAVEL_REGIONS.map((r) => [r.key, r]));

interface RawMegaTravelAirline {
  name?: string;
  code?: string;
  img?: string;
}

interface RawMegaTravelItem {
  mt: number | string;
  name: string;
  slug?: string;
  days?: number;
  nights?: number;
  price_from?: number;
  taxes?: number;
  currency?: string;
  room_type?: string;
  img?: string;
  cities?: string[];
  countries?: string[];
  department?: string;
  operator?: string;
  vigencia?: string;
  category_name?: string | null;
  classification_name?: string | null;
  airlines?: RawMegaTravelAirline[];
}

export interface MegaTravelLiveTrip extends PayloadTrip {
  source: 'megatravel';
  mtCode: string;
  department?: string;
  departmentLabel?: string;
  priceFrom?: number;
  taxes?: number;
  currency?: string;
  roomType?: string;
  vigencia?: string;
  cities?: string[];
  countries?: string[];
  airlinesList?: RawMegaTravelAirline[];
  externalUrl: string;
}

export interface MegaTravelItineraryDay {
  dayNumber: string;
  dayLabel: string;
  title: string;
  description: string;
}

export interface MegaTravelTripDetail {
  mtCode: string;
  title: string;
  subtitle?: string;
  coverImage: string;
  countries: string[];
  cities: string[];
  days?: string;
  nights?: string;
  price?: string;
  currency?: string;
  taxes?: string;
  roomNote?: string;
  includesFlight: boolean;
  airlines: { name: string; img?: string }[];
  departuresText?: string;
  includes: string[];
  notIncludes: string[];
  itinerary: MegaTravelItineraryDay[];
  hotelsHtml?: string;
  ratesHtml?: string;
  visasHtml?: string;
  notesHtml?: string;
  sourceUrl: string;
}

export const MEGATRAVEL_OPERATOR: PayloadTripOperator = {
  id: 'mega-travel',
  title: 'MEGA Travel',
  value: 'mega-travel',
};

function formatPriceAmount(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatVigencia(raw?: string): string {
  if (!raw) return 'Salidas programadas';
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw;
  const months = [
    'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
    'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
  ];
  const [, year, month, day] = match;
  const monthIdx = Number(month) - 1;
  return `Vigente al ${Number(day)} ${months[monthIdx] || month} ${year}`;
}

function normalizeSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function mapRawToTrip(
  raw: RawMegaTravelItem,
  fallbackRegionKey?: string,
): MegaTravelLiveTrip {
  const mtCode = String(raw.mt);
  const deptKey = (raw.department || fallbackRegionKey || '').toLowerCase();
  const region = REGION_BY_KEY.get(deptKey);
  const regionValue = region ? `mt-${region.key}` : 'mt-otros';
  const regionLabel = region ? region.label : 'Internacional';

  const days = Number(raw.days || 0);
  const nights = Number(raw.nights || 0);
  const durationParts: string[] = [];
  if (days > 0) durationParts.push(`${days} ${days === 1 ? 'día' : 'días'}`);
  if (nights > 0) durationParts.push(`${nights} ${nights === 1 ? 'noche' : 'noches'}`);
  const duration = durationParts.length > 0 ? durationParts.join(' · ') : 'Consultar duración';

  const countries = Array.isArray(raw.countries) ? raw.countries.filter(Boolean) : [];
  const cities = Array.isArray(raw.cities) ? raw.cities.filter(Boolean) : [];
  const location =
    countries.length > 0
      ? countries.join(', ')
      : cities.slice(0, 3).join(', ') || regionLabel;

  const currency = raw.currency || 'USD';
  let priceStr: string | undefined;
  if (typeof raw.price_from === 'number' && raw.price_from > 0) {
    priceStr = `Desde $${formatPriceAmount(raw.price_from)} ${currency}`;
    if (typeof raw.taxes === 'number' && raw.taxes > 0) {
      priceStr += ` + $${formatPriceAmount(raw.taxes)} imp.`;
    }
  }

  const airlinesList = Array.isArray(raw.airlines) ? raw.airlines : [];
  const airlineNames = airlinesList
    .map((a) => a.name)
    .filter((n): n is string => Boolean(n));

  const itemSlug = raw.slug ? normalizeSlug(raw.slug) : normalizeSlug(raw.name || mtCode);
  const shortDesc =
    cities.length > 0
      ? `Visitando ${cities.slice(0, 6).join(', ')}${cities.length > 6 ? ' y más' : ''}.`
      : `Paquete de ${duration} por ${location}.`;

  return {
    id: `mt-${mtCode}`,
    source: 'megatravel',
    mtCode,
    title: raw.name,
    slug: `mt-${mtCode}-${itemSlug}`,
    location,
    duration,
    bestTime: formatVigencia(raw.vigencia),
    price: priceStr,
    airline: airlineNames.length > 0 ? airlineNames.join(' / ') : undefined,
    shortDesc,
    featuredImage: raw.img ? { url: raw.img } : undefined,
    categories: [
      {
        id: regionValue,
        title: regionLabel,
        value: regionValue,
        iconName: region?.iconName || 'Globe2',
      },
    ],
    operator: MEGATRAVEL_OPERATOR,
    department: deptKey || undefined,
    departmentLabel: regionLabel,
    priceFrom: raw.price_from,
    taxes: raw.taxes,
    currency,
    roomType: raw.room_type || 'DBL',
    vigencia: raw.vigencia,
    cities,
    countries,
    airlinesList,
    externalUrl: `${VIAJELY_BASE_URL}/${VIAJELY_AGENCY_SLUG}/${mtCode}.html`,
  };
}

async function fetchRegionOffers(regionKey: string): Promise<RawMegaTravelItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${VIAJELY_BASE_URL}/ofertas/${encodeURIComponent(regionKey)}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TrazaMapasWeb/1.0',
      },
      signal: controller.signal,
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      collection?: RawMegaTravelItem[];
      top?: RawMegaTravelItem[];
    };
    return [...(data.top || []), ...(data.collection || [])];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function getMegaTravelTrips(): Promise<{
  trips: MegaTravelLiveTrip[];
  categories: PayloadTripCategory[];
}> {
  const keysToFetch = ['all', ...MEGATRAVEL_REGIONS.map((r) => r.key)];
  const results = await Promise.all(
    keysToFetch.map(async (key) => ({
      key,
      items: await fetchRegionOffers(key),
    })),
  );

  const byMt = new Map<string, MegaTravelLiveTrip>();
  const activeRegionKeys = new Set<string>();

  for (const { key, items } of results) {
    for (const raw of items) {
      if (!raw || !raw.mt || !raw.name) continue;
      const mt = String(raw.mt);
      const fallbackRegion = key === 'all' ? undefined : key;
      const mapped = mapRawToTrip(raw, fallbackRegion);
      if (mapped.department && REGION_BY_KEY.has(mapped.department)) {
        activeRegionKeys.add(mapped.department);
      }
      if (!byMt.has(mt)) {
        byMt.set(mt, mapped);
      }
    }
  }

  const categories: PayloadTripCategory[] = MEGATRAVEL_REGIONS.filter((r) =>
    activeRegionKeys.has(r.key),
  ).map((r) => ({
    id: `mt-${r.key}`,
    title: r.label,
    value: `mt-${r.key}`,
    iconName: r.iconName,
  }));

  return {
    trips: Array.from(byMt.values()),
    categories,
  };
}

export function extractMegaTravelCodeFromSlug(slug: string): string | null {
  const match = slug.match(/^mt-(\d+)(?:-|$)/i);
  return match ? match[1] : null;
}

// --- HTML decoding & sanitization helpers for trip detail page ---

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
  uuml: 'ü',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Ntilde: 'Ñ',
  Uuml: 'Ü',
  iexcl: '¡',
  iquest: '¿',
  ndash: '–',
  mdash: '—',
  laquo: '«',
  raquo: '»',
  deg: '°',
  middot: '·',
  bull: '•',
  euro: '€',
};

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (full, name) => NAMED_ENTITIES[name] ?? full);
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function sanitizeRichHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
}

function extractSectionBlock(html: string, headingRegex: RegExp, contentClass: 'v2-prose' | 'v2-table'): string | null {
  const match = html.match(headingRegex);
  if (!match || match.index === undefined) return null;

  const afterHeading = html.slice(match.index);
  const startMarker = `<div class="${contentClass}">`;
  const startIdx = afterHeading.indexOf(startMarker);
  if (startIdx === -1 || startIdx > 800) return null;

  let cursor = startIdx + startMarker.length;
  let depth = 1;
  const tagRegex = /<\/?div\b[^>]*>/gi;
  tagRegex.lastIndex = cursor;

  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = tagRegex.exec(afterHeading)) !== null) {
    if (tagMatch[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        return afterHeading.slice(cursor, tagMatch.index).trim();
      }
    } else if (!tagMatch[0].endsWith('/>')) {
      depth += 1;
    }
  }

  return null;
}

function extractListItems(htmlBlock: string | null): string[] {
  if (!htmlBlock) return [];
  const items: string[] = [];
  const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let m: RegExpExecArray | null;
  while ((m = liRegex.exec(htmlBlock)) !== null) {
    const clean = stripTags(m[1]).replace(/\s+/g, ' ').trim();
    if (clean) items.push(clean);
  }
  if (items.length === 0) {
    const fallback = stripTags(htmlBlock)
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    return fallback;
  }
  return items;
}

export async function getMegaTravelTripDetail(
  mtCode: string,
): Promise<MegaTravelTripDetail | null> {
  const sourceUrl = `${VIAJELY_BASE_URL}/${VIAJELY_AGENCY_SLUG}/${encodeURIComponent(mtCode)}.html`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS + 2000);

  let html: string;
  try {
    const res = await fetch(sourceUrl, {
      headers: {
        Accept: 'text/html',
        'User-Agent': 'TrazaMapasWeb/1.0',
      },
      signal: controller.signal,
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    html = await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!h1Match) return null;
  const title = stripTags(h1Match[1]);

  const subtitleMatch = html.match(/<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/i);
  const subtitle = subtitleMatch ? stripTags(subtitleMatch[1]) : undefined;

  // High-res cover image
  const coverMatch = html.match(
    /<img[^>]+src="(https:\/\/(?:one\.cdnmega\.com|travelium\.b-cdn\.net)\/images\/viajes\/covers\/[^"]+)"/i,
  ) || html.match(
    /<img[^>]+src="(https:\/\/(?:one\.cdnmega\.com|travelium\.b-cdn\.net)[^"]+)"/i,
  );
  const coverImage = coverMatch
    ? decodeHtmlEntities(coverMatch[1])
    : '/images/04_desfile_personajes_disneyland_california.webp';

  // Countries & cities
  const countries: string[] = [];
  const visitandoIdx = html.indexOf('>Visitando</h2>');
  if (visitandoIdx !== -1) {
    const visitSection = html.slice(visitandoIdx, visitandoIdx + 2500);
    const countryRegex = /<span[^>]*fi-[a-z]{2}[^>]*><\/span>\s*([^<]+?)\s*<\/span>/gi;
    let cm: RegExpExecArray | null;
    while ((cm = countryRegex.exec(visitSection)) !== null) {
      const c = decodeHtmlEntities(cm[1]).trim();
      if (c && !countries.includes(c)) countries.push(c);
    }
  }

  let cities: string[] = [];
  const citiesLineMatch = html.match(/Ciudades:<\/span>\s*([\s\S]*?)<\/p>/i);
  if (citiesLineMatch) {
    cities = stripTags(citiesLineMatch[1])
      .split(/[·•,]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Stats (days / nights)
  const daysMatch = html.match(/>(\d+)<\/p>\s*<p[^>]*>\s*D[ií]as?\s*<\/p>/i);
  const nightsMatch = html.match(/>(\d+)<\/p>\s*<p[^>]*>\s*Noches?\s*<\/p>/i);

  // Price block
  const roomNoteMatch = html.match(/>(Desde\s*·[^<]+)<\/p>/i);
  const priceBlockMatch = html.match(
    /(\$[\d,]+)\s*<span[^>]*>\s*([A-Z]{3})\s*<\/span>/i,
  );
  const taxesMatch = html.match(/>(\+\s*[\d,]+\s*imp\.?)<\/p>/i);

  // Flight & airlines
  const includesFlight = /¡Incluye vuelo!/i.test(html);
  const airlines: { name: string; img?: string }[] = [];
  const airlineRegex =
    /<img[^>]+src="(https:\/\/one\.cdnmega\.com\/images\/aerolineas\/[^"]+)"[^>]+alt="([^"]+)"/gi;
  let am: RegExpExecArray | null;
  while ((am = airlineRegex.exec(html)) !== null) {
    const name = decodeHtmlEntities(am[2]).trim();
    if (name && !airlines.some((a) => a.name === name)) {
      airlines.push({ name, img: decodeHtmlEntities(am[1]) });
    }
  }

  // Departures text
  let departuresText: string | undefined;
  const salidasIdx = html.indexOf('>Salidas</p>');
  if (salidasIdx !== -1) {
    const salidasSlice = html.slice(salidasIdx, salidasIdx + 800);
    const depMatch = salidasSlice.match(/Próximas salidas<\/p>\s*<div[^>]*>([\s\S]*?)<\/div>/i);
    if (depMatch) {
      departuresText = stripTags(depMatch[1]).replace(/\s+/g, ' ').trim();
    }
  }

  // Includes & Not Includes
  const includesHtml = extractSectionBlock(
    html,
    /<h2[^>]*>El viaje\s*<span[^>]*>incluye<\/span><\/h2>/i,
    'v2-prose',
  );
  const notIncludesHtml = extractSectionBlock(
    html,
    /<h2[^>]*>El viaje\s*<span[^>]*>no incluye<\/span><\/h2>/i,
    'v2-prose',
  );

  // Itinerary days
  const itinerary: MegaTravelItineraryDay[] = [];
  const itinIdx = html.indexOf('>Itinerario</h2>');
  if (itinIdx !== -1) {
    const olStart = html.indexOf('<ol', itinIdx);
    const olEnd = olStart !== -1 ? html.indexOf('</ol>', olStart) : -1;
    if (olStart !== -1 && olEnd !== -1) {
      const olHtml = html.slice(olStart, olEnd);
      const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let lm: RegExpExecArray | null;
      while ((lm = liRegex.exec(olHtml)) !== null) {
        const block = lm[1];
        const numMatch = block.match(/>(\d{1,2})<\/span>/);
        const dayLabelMatch = block.match(/>(D[ií]a\s+\d+[^<]*)<\/p>/i);
        const dayTitleMatch = block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const descMatch = block.match(/<div class="v2-prose[^"]*">([\s\S]*?)<\/div>/i);
        if (dayTitleMatch || descMatch) {
          itinerary.push({
            dayNumber: numMatch ? numMatch[1] : String(itinerary.length + 1).padStart(2, '0'),
            dayLabel: dayLabelMatch ? stripTags(dayLabelMatch[1]) : `Día ${itinerary.length + 1}`,
            title: dayTitleMatch ? stripTags(dayTitleMatch[1]) : '',
            description: descMatch ? stripTags(descMatch[1]) : '',
          });
        }
      }
    }
  }

  // Tables & extra notes (sanitized)
  const hotelsRaw = extractSectionBlock(html, /<h2[^>]*>Hoteles<\/h2>/i, 'v2-table');
  const ratesRaw = extractSectionBlock(
    html,
    /<h2[^>]*>Tarifas\s*<span[^>]*>y salidas<\/span><\/h2>/i,
    'v2-table',
  );
  const visasRaw = extractSectionBlock(html, /<h2[^>]*>Visas<\/h2>/i, 'v2-prose');
  const notesRaw = extractSectionBlock(
    html,
    /<h2[^>]*>Notas\s*<span[^>]*>importantes<\/span><\/h2>/i,
    'v2-prose',
  );

  return {
    mtCode,
    title,
    subtitle,
    coverImage,
    countries,
    cities,
    days: daysMatch ? daysMatch[1] : undefined,
    nights: nightsMatch ? nightsMatch[1] : undefined,
    price: priceBlockMatch ? priceBlockMatch[1] : undefined,
    currency: priceBlockMatch ? priceBlockMatch[2] : undefined,
    taxes: taxesMatch ? stripTags(taxesMatch[1]) : undefined,
    roomNote: roomNoteMatch ? stripTags(roomNoteMatch[1]) : undefined,
    includesFlight,
    airlines,
    departuresText,
    includes: extractListItems(includesHtml),
    notIncludes: extractListItems(notIncludesHtml),
    itinerary,
    hotelsHtml: hotelsRaw ? sanitizeRichHtml(hotelsRaw) : undefined,
    ratesHtml: ratesRaw ? sanitizeRichHtml(ratesRaw) : undefined,
    visasHtml: visasRaw ? sanitizeRichHtml(visasRaw) : undefined,
    notesHtml: notesRaw ? sanitizeRichHtml(notesRaw) : undefined,
    sourceUrl,
  };
}
