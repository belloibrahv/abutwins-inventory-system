import { NextResponse } from 'next/server';
import { clientKey, rateLimit } from './rateLimit';

export function enforceRateLimit(request: Request, bucket: string, limit = 60) {
  if (!rateLimit(`${bucket}:${clientKey(request)}`, limit)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }
  return null;
}
