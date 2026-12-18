import { Suspense } from 'react';
import {
  getTrips,
  getTripCategories,
  getTripOperators,
  type PayloadTrip,
  type PayloadTripCategory,
  type PayloadTripOperator,
} from '@/lib/payload';
import {
  getMegaTravelTrips,
  MEGATRAVEL_OPERATOR,
  type MegaTravelLiveTrip,
} from '@/lib/megatravel';
import {
  getNefertariTrips,
  NEFERTARI_OPERATOR,
  type NefertariLiveTrip,
} from '@/lib/nefertari';
import ViajesClient from '@/components/ViajesClient';

export const revalidate = 3600; // ISR, cache por 1 hora

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default async function ViajesPage() {
  const [payloadTrips, payloadCategories, payloadOperators, megaResult, nefertariResult] =
    await Promise.all([
      getTrips(),
      getTripCategories(),
      getTripOperators(),
      getMegaTravelTrips(),
      getNefertariTrips(),
    ]);

  // 1. Unificar operadores (Payload + MEGA Travel + Nefertari)
  const existingMegaOp = payloadOperators.find(
    (op) =>
      normalizeKey(op.value || '').includes('mega') ||
      normalizeKey(op.title || '').includes('mega'),
  );
  const megaOperator: PayloadTripOperator = existingMegaOp || MEGATRAVEL_OPERATOR;

  const existingNefertariOp = payloadOperators.find(
    (op) =>
      normalizeKey(op.value || '').includes('nefertari') ||
      normalizeKey(op.title || '').includes('nefertari'),
  );
  const nefertariOperator: PayloadTripOperator = existingNefertariOp || NEFERTARI_OPERATOR;

  const mergedOperators: PayloadTripOperator[] = [...payloadOperators];
  if (!existingMegaOp && megaResult.trips.length > 0) {
    mergedOperators.push(megaOperator);
  }
  if (!existingNefertariOp && nefertariResult.trips.length > 0) {
    mergedOperators.push(nefertariOperator);
  }

  // 2. Unificar categorías evitando duplicados por título o valor
  const categoryByNorm = new Map<string, PayloadTripCategory>();
  const mergedCategories: PayloadTripCategory[] = [];

  const registerCategory = (cat: PayloadTripCategory) => {
    const byTitle = categoryByNorm.get(normalizeKey(cat.title));
    const byVal = cat.value ? categoryByNorm.get(normalizeKey(cat.value)) : undefined;
    if (byTitle || byVal) return;

    mergedCategories.push(cat);
    categoryByNorm.set(normalizeKey(cat.title), cat);
    if (cat.value) categoryByNorm.set(normalizeKey(cat.value), cat);
  };

  for (const cat of payloadCategories) registerCategory(cat);
  for (const cat of megaResult.categories) registerCategory(cat);
  for (const cat of nefertariResult.categories) registerCategory(cat);

  const resolveUnifiedCategory = (cat: PayloadTripCategory): PayloadTripCategory => {
    return (
      categoryByNorm.get(normalizeKey(cat.title)) ||
      (cat.value ? categoryByNorm.get(normalizeKey(cat.value)) : undefined) ||
      cat
    );
  };

  // 3. Normalizar viajes de MEGA Travel
  const normalizedMegaTrips: MegaTravelLiveTrip[] = megaResult.trips.map((trip) => {
    const rawCats = (trip.categories || []) as PayloadTripCategory[];
    const unifiedCats = rawCats.map(resolveUnifiedCategory);
    return {
      ...trip,
      operator: megaOperator,
      categories: unifiedCats.length > 0 ? unifiedCats : trip.categories,
    };
  });

  // 4. Normalizar viajes de Nefertari
  const normalizedNefertariTrips: NefertariLiveTrip[] = nefertariResult.trips.map((trip) => {
    const rawCats = (trip.categories || []) as PayloadTripCategory[];
    const seen = new Set<string>();
    const unifiedCats: PayloadTripCategory[] = [];
    for (const c of rawCats) {
      const resolved = resolveUnifiedCategory(c);
      if (!seen.has(resolved.value)) {
        seen.add(resolved.value);
        unifiedCats.push(resolved);
      }
    }
    return {
      ...trip,
      operator: nefertariOperator,
      categories: unifiedCats.length > 0 ? unifiedCats : trip.categories,
    };
  });

  const combinedTrips: Array<PayloadTrip | MegaTravelLiveTrip | NefertariLiveTrip> = [
    ...payloadTrips,
    ...normalizedMegaTrips,
    ...normalizedNefertariTrips,
  ];

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f5f8]" />}>
      <ViajesClient
        trips={combinedTrips}
        initialCategories={mergedCategories}
        initialOperators={mergedOperators}
      />
    </Suspense>
  );
}
