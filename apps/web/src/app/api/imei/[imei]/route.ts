import { NextResponse } from 'next/server';
import { mockDeviceHistories, mockDevices } from '@/lib/mockData';
import { normalizeImei } from '@abutwins/validation';
import { enforceRateLimit } from '@/lib/apiGuard';

export async function GET(request: Request, context: { params: Promise<{ imei: string }> }) {
  const limited = enforceRateLimit(request, 'imei-lookup');
  if (limited) return limited;
  const { imei } = await context.params;
  const clean = normalizeImei(imei);
  const device = mockDevices.find((d) => d.imei1 === clean || d.imei2 === clean);
  if (!device) {
    return NextResponse.json({ error: `Device with IMEI ${clean} was not found.` }, { status: 404 });
  }
  const history = mockDeviceHistories[device.id] || [];
  return NextResponse.json({
    data: { ...device, history },
    meta: { requestId: 'imei-lookup', timestamp: new Date().toISOString() },
  });
}
