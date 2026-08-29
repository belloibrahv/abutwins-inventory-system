import { NextResponse } from 'next/server';
import { mockDevices } from '@/lib/mockData';
import { enforceRateLimit } from '@/lib/apiGuard';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'imei-search');
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || searchParams.get('imei') || '').trim().toLowerCase();
  if (!q) {
    return NextResponse.json({ data: [], meta: { requestId: 'imei-search', timestamp: new Date().toISOString() } });
  }
  const data = mockDevices.filter(
    (d) =>
      d.imei1.toLowerCase().includes(q) ||
      d.imei2?.toLowerCase().includes(q) ||
      d.serialNumber?.toLowerCase().includes(q) ||
      d.productName.toLowerCase().includes(q)
  );
  return NextResponse.json({
    data,
    meta: { requestId: 'imei-search', timestamp: new Date().toISOString(), total: data.length },
  });
}
