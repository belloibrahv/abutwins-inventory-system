import { NextResponse } from 'next/server';
import { mockSwapDeals } from '@/lib/mockData';
import { enforceRateLimit } from '@/lib/apiGuard';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'swaps-get');
  if (limited) return limited;
  return NextResponse.json({
    data: mockSwapDeals,
    meta: { requestId: 'swaps', total: mockSwapDeals.length, timestamp: new Date().toISOString() },
  });
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'swaps-post', 30);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  if (!body?.customerName || !body?.outgoingDeviceId || !body?.tradeIn?.imei1) {
    return NextResponse.json(
      { error: 'customerName, outgoingDeviceId, and tradeIn.imei1 are required' },
      { status: 400 }
    );
  }
  return NextResponse.json(
    {
      data: {
        accepted: true,
        referenceNumber: `SWP-API-${Date.now()}`,
        customerName: body.customerName,
      },
      meta: { requestId: 'swaps-create', timestamp: new Date().toISOString() },
    },
    { status: 202 }
  );
}
