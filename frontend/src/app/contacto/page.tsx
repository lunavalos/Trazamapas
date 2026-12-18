import { getTripCategories, getTrips } from '@/lib/payload';
import { getMegaTravelTrips } from '@/lib/megatravel';
import { getNefertariTrips } from '@/lib/nefertari';
import ContactClient from './ContactClient';

export const revalidate = 3600;

export default async function ContactoPage() {
  const [categories, trips, megaResult, nefertariResult] = await Promise.all([
    getTripCategories(),
    getTrips(),
    getMegaTravelTrips(),
    getNefertariTrips(),
  ]);

  return (
    <ContactClient
      categories={categories}
      trips={[...trips, ...megaResult.trips, ...nefertariResult.trips]}
    />
  );
}
