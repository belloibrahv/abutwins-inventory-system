import { NextResponse } from 'next/server';
import { mockSalesOrders } from '@/lib/mockData';

export async function GET() {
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
