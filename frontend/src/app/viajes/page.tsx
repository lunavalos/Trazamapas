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
  const [payloadTrips, payloadCategories, payloadOperators, megaResult] =
    await Promise.all([
      getTrips(),
      getTripCategories(),
      getTripOperators(),
      getMegaTravelTrips(),
    ]);

  // Detectar si ya existe un operador de Mega Travel en Payload para unificar el filtro
  const existingMegaOp = payloadOperators.find(
    (op) =>
      normalizeKey(op.value || '').includes('mega') ||
      normalizeKey(op.title || '').includes('mega'),
  );
  const megaOperator: PayloadTripOperator = existingMegaOp || MEGATRAVEL_OPERATOR;

  const mergedOperators: PayloadTripOperator[] = existingMegaOp
    ? payloadOperators
    : megaResult.trips.length > 0
      ? [...payloadOperators, megaOperator]
      : payloadOperators;

  // Unificar categorías evitando duplicados por título/slug
  const existingCategoryByNorm = new Map<string, PayloadTripCategory>();
  for (const cat of payloadCategories) {
    existingCategoryByNorm.set(normalizeKey(cat.title), cat);
    if (cat.value) existingCategoryByNorm.set(normalizeKey(cat.value), cat);
  }

  const mergedCategories: PayloadTripCategory[] = [...payloadCategories];
  for (const mtCat of megaResult.categories) {
    const matchByTitle = existingCategoryByNorm.get(normalizeKey(mtCat.title));
    if (!matchByTitle) {
      mergedCategories.push(mtCat);
    }
  }

  // Ajustar cada viaje de Mega Travel para que apunte al operador unificado y a la categoría unificada
  const normalizedMegaTrips: MegaTravelLiveTrip[] = megaResult.trips.map((trip) => {
    const deptLabel = trip.departmentLabel || '';
    const existingCat =
      existingCategoryByNorm.get(normalizeKey(deptLabel)) ||
      (trip.department ? existingCategoryByNorm.get(normalizeKey(trip.department)) : undefined);

    return {
      ...trip,
      operator: megaOperator,
      categories: existingCat ? [existingCat] : trip.categories,
    };
  });

  const combinedTrips: Array<PayloadTrip | MegaTravelLiveTrip> = [
    ...payloadTrips,
    ...normalizedMegaTrips,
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
