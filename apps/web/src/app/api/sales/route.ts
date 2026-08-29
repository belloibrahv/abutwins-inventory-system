import { NextResponse } from 'next/server';
import { mockSalesOrders } from '@/lib/mockData';
import { isValidLuhn, normalizeImei } from '@abutwins/validation';
import { enforceRateLimit } from '@/lib/apiGuard';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'sales-get');
  if (limited) return limited;
  return NextResponse.json({
    data: mockSalesOrders,
    meta: {
      page: 1,
      pageSize: mockSalesOrders.length,
      total: mockSalesOrders.length,
      totalPages: 1,
      requestId: 'sales',
    },
  });
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'sales-post', 30);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  const items = Array.isArray(body?.items) ? body.items : [];
  if (!body?.customerName || !items.length) {
    return NextResponse.json({ error: 'customerName and items are required' }, { status: 400 });
  }
  for (const item of items) {
    const imei = item.imei1 || item.imei;
    if (imei) {
      const clean = normalizeImei(String(imei));
      if (!isValidLuhn(clean)) {
        return NextResponse.json({ error: `IMEI failed Luhn check: ${clean}` }, { status: 400 });
      }
    }
  }
  return NextResponse.json(
    {
      data: {
        accepted: true,
        referenceNumber: `SO-API-${Date.now()}`,
        customerName: body.customerName,
        itemCount: items.length,
      },
      meta: { requestId: 'sales-create', timestamp: new Date().toISOString() },
    },
    { status: 202 }
  );
}
