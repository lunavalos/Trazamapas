import { getTripCategories, getTrips } from '@/lib/payload';
import { getMegaTravelTrips } from '@/lib/megatravel';
import ContactClient from './ContactClient';

export const revalidate = 3600;

export default async function ContactoPage() {
  const [categories, trips, megaResult] = await Promise.all([
    getTripCategories(),
    getTrips(),
    getMegaTravelTrips(),
  ]);

  return (
    <ContactClient
      categories={categories}
      trips={[...trips, ...megaResult.trips]}
    />
  );
}
