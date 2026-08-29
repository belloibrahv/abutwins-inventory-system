import { NextResponse } from 'next/server';
import { mockFinancialSummary } from '@/lib/mockData';

export async function GET() {
  return NextResponse.json({
    data: mockFinancialSummary,
    meta: { requestId: 'reports-monthly', timestamp: new Date().toISOString() },
  });
}
