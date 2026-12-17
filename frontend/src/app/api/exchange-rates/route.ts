import { NextRequest, NextResponse } from 'next/server';
import { getResolvedExchangeRates } from '@/lib/exchangeRates';

export async function GET(req: NextRequest) {
  const fresh = req.nextUrl.searchParams.get('fresh') === '1';

  const data = await getResolvedExchangeRates({ forceRefresh: fresh });

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': fresh
        ? 'no-store'
        : 'public, s-maxage=900, stale-while-revalidate=1800',
    },
  });
}
