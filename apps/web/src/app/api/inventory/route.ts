import { NextResponse } from 'next/server';
import { mockDevices, mockProducts, mockLocations } from '@/lib/mockData';
import { enforceRateLimit } from '@/lib/apiGuard';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'inventory-get');
  if (limited) return limited;
  const byLocation = mockLocations
    .filter((l) => !l.isVirtual)
    .map((loc) => {
      const devices = mockDevices.filter((d) => d.currentLocationId === loc.id);
      return {
        locationId: loc.id,
        locationName: loc.name,
        units: devices.length,
        value: devices.reduce((sum, d) => sum + d.costPrice, 0),
      };
    });

  return NextResponse.json({
    data: {
      products: mockProducts.length,
      devices: mockDevices.length,
      byLocation,
    },
    meta: { requestId: 'inventory', timestamp: new Date().toISOString() },
  });
}
