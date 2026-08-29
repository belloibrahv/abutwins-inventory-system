import { NextResponse } from 'next/server';
import { mockFinancialSummary } from '@/lib/mockData';
import { enforceRateLimit } from '@/lib/apiGuard';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'reports-get');
  if (limited) return limited;
  return NextResponse.json({
    data: mockFinancialSummary,
    meta: { requestId: 'reports-monthly', timestamp: new Date().toISOString() },
  });
}
