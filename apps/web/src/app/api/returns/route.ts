import { NextResponse } from 'next/server';
import { mockReturns } from '@/lib/mockData';

export async function GET() {
  return NextResponse.json({
    data: mockReturns,
    meta: { requestId: 'returns', total: mockReturns.length, timestamp: new Date().toISOString() },
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body?.salesOrderId || !body?.scannedImei) {
    return NextResponse.json({ error: 'salesOrderId and scannedImei are required' }, { status: 400 });
  }
  const mismatch = body.expectedImei && body.expectedImei !== body.scannedImei;
  if (mismatch && !body.overrideReason) {
    return NextResponse.json(
      { error: 'RETURN_DEVICE_MISMATCH', message: 'Supervisor override required when scanned IMEI does not match the invoice.' },
      { status: 409 }
    );
  }
  return NextResponse.json(
    {
      data: {
        accepted: true,
        referenceNumber: `RMA-API-${Date.now()}`,
        isImeiMismatch: Boolean(mismatch),
      },
      meta: { requestId: 'returns-create', timestamp: new Date().toISOString() },
    },
    { status: 202 }
  );
}
