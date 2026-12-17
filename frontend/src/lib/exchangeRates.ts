const PAYLOAD_API_URL =
  process.env.NEXT_PUBLIC_PAYLOAD_URL || 'https://admin.trazamapas.com.mx';

const MEGATRAVEL_SITE_URL = 'https://www.megatravel.com.mx/';
const NEFERTARI_TC_API_URL =
  'https://api.salonnefertaritravel.com/api/webPage/tipoCambio';
const NEFERTARI_SITE_URL = 'https://nefertaritravel.com.mx/';

const REVALIDATE_SECONDS = 1800; // 30 minutos de caché
const FETCH_TIMEOUT_MS = 5000;

export type ExchangeRateMode = 'auto' | 'manual';
export type ExchangeRateSource = 'live' | 'manual' | 'fallback' | 'unavailable';

export interface ExchangeRatesConfigDoc {
  megaTravelMode: ExchangeRateMode;
  megaTravelRate: number | null;
  megaTravelVisible: boolean;
  nefertariMode: ExchangeRateMode;
  nefertariRate: number | null;
  nefertariVisible: boolean;
  updatedAt?: string;
}

export interface ResolvedOperatorRate {
  key: 'megatravel' | 'nefertari';
  label: string;
  shortLabel: string;
  rate: number | null;
  liveRate: number | null;
  manualRate: number | null;
  mode: ExchangeRateMode;
  visible: boolean;
  source: ExchangeRateSource;
  officialUrl: string;
}

export interface ExchangeRatesPayload {
  megaTravel: ResolvedOperatorRate;
  nefertari: ResolvedOperatorRate;
  configAvailable: boolean;
  checkedAt: string;
}

function parsePositiveRate(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val > 5 && val < 100) {
    return Math.round(val * 100) / 100;
  }
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed) && parsed > 5 && parsed < 100) {
      return Math.round(parsed * 100) / 100;
    }
  }
  return null;
}

export async function fetchLiveNefertariRate(forceRefresh = false): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(NEFERTARI_TC_API_URL, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TrazaMapasWeb/1.0',
      },
      signal: controller.signal,
      ...(forceRefresh
        ? { cache: 'no-store' as const }
        : { next: { revalidate: REVALIDATE_SECONDS } }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Array<{ valor?: string | number }>;
    };
    return parsePositiveRate(json?.data?.[0]?.valor);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveMegaTravelRate(forceRefresh = false): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS + 2000);
  try {
    const res = await fetch(MEGATRAVEL_SITE_URL, {
      headers: {
        Accept: 'text/html',
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
      signal: controller.signal,
      ...(forceRefresh
        ? { cache: 'no-store' as const }
        : { next: { revalidate: REVALIDATE_SECONDS } }),
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Patrón exacto del navbar de megatravel.com.mx: >TC</span><span ...>19.89</span>
    const exactMatch = html.match(
      />TC<\/span>\s*<span[^>]*>\s*\$?\s*(\d{2}(?:\.\d{1,4})?)\s*<\/span>/i,
    );
    if (exactMatch) {
      const rate = parsePositiveRate(exactMatch[1]);
      if (rate !== null) return rate;
    }

    // Patrón alternativo por si cambia ligeramente el marcado
    const fallbackMatch = html.match(
      /\bTC\b[^0-9]{0,45}\$?\s*(\d{2}\.\d{2})/i,
    );
    if (fallbackMatch) {
      return parsePositiveRate(fallbackMatch[1]);
    }

    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchExchangeRatesConfig(
  forceRefresh = false,
): Promise<{ config: ExchangeRatesConfigDoc; available: boolean }> {
  const defaultConfig: ExchangeRatesConfigDoc = {
    megaTravelMode: 'auto',
    megaTravelRate: null,
    megaTravelVisible: true,
    nefertariMode: 'auto',
    nefertariRate: null,
    nefertariVisible: true,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(`${PAYLOAD_API_URL}/api/globals/exchange-rates`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
      ...(forceRefresh
        ? { cache: 'no-store' as const }
        : { next: { revalidate: 300 } }),
    });
    if (!res.ok) {
      return { config: defaultConfig, available: false };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { config: defaultConfig, available: false };
    }
    const data = (await res.json()) as Partial<ExchangeRatesConfigDoc>;
    return {
      available: true,
      config: {
        megaTravelMode: data.megaTravelMode === 'manual' ? 'manual' : 'auto',
        megaTravelRate: parsePositiveRate(data.megaTravelRate),
        megaTravelVisible: data.megaTravelVisible !== false,
        nefertariMode: data.nefertariMode === 'manual' ? 'manual' : 'auto',
        nefertariRate: parsePositiveRate(data.nefertariRate),
        nefertariVisible: data.nefertariVisible !== false,
        updatedAt: data.updatedAt,
      },
    };
  } catch {
    return { config: defaultConfig, available: false };
  } finally {
    clearTimeout(timer);
  }
}

function resolveOperator(params: {
  key: 'megatravel' | 'nefertari';
  label: string;
  shortLabel: string;
  mode: ExchangeRateMode;
  visible: boolean;
  manualRate: number | null;
  liveRate: number | null;
  officialUrl: string;
}): ResolvedOperatorRate {
  const { mode, manualRate, liveRate } = params;

  if (mode === 'manual' && manualRate !== null) {
    return { ...params, rate: manualRate, source: 'manual' };
  }
  if (liveRate !== null) {
    return { ...params, rate: liveRate, source: 'live' };
  }
  if (manualRate !== null) {
    return { ...params, rate: manualRate, source: 'fallback' };
  }
  return { ...params, rate: null, source: 'unavailable' };
}

export async function getResolvedExchangeRates(options?: {
  forceRefresh?: boolean;
}): Promise<ExchangeRatesPayload> {
  const forceRefresh = Boolean(options?.forceRefresh);

  const [{ config, available }, liveMega, liveNefertari] = await Promise.all([
    fetchExchangeRatesConfig(forceRefresh),
    fetchLiveMegaTravelRate(forceRefresh),
    fetchLiveNefertariRate(forceRefresh),
  ]);

  return {
    megaTravel: resolveOperator({
      key: 'megatravel',
      label: 'MEGA Travel',
      shortLabel: 'Mega',
      mode: config.megaTravelMode,
      visible: config.megaTravelVisible,
      manualRate: config.megaTravelRate,
      liveRate: liveMega,
      officialUrl: MEGATRAVEL_SITE_URL,
    }),
    nefertari: resolveOperator({
      key: 'nefertari',
      label: 'Nefertari',
      shortLabel: 'Nefertari',
      mode: config.nefertariMode,
      visible: config.nefertariVisible,
      manualRate: config.nefertariRate,
      liveRate: liveNefertari,
      officialUrl: NEFERTARI_SITE_URL,
    }),
    configAvailable: available,
    checkedAt: new Date().toISOString(),
  };
}
