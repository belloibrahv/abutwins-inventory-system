import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'abutwins-web',
    persist: 'indexeddb',
    backup: 'ops-json',
  });
}
