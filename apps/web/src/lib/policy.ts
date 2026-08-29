export function expenseNeedsApproval(amount: number, threshold: number): boolean {
  return amount >= threshold;
}

export function refundNeedsApproval(amount: number, threshold: number): boolean {
  return amount >= threshold;
}

export function belowCostError(params: {
  belowCost: boolean;
  allowBelowMinPrice: boolean;
  belowMinRequiresApproval: boolean;
  overrideAuthorized: boolean;
}): string | null {
  if (!params.belowCost) return null;
  if (params.allowBelowMinPrice) return null;
  if (params.belowMinRequiresApproval) {
    if (params.overrideAuthorized) return null;
    return 'PRICE FLOOR: manager override is required before selling below cost.';
  }
  return 'Sales below cost are disabled in platform settings.';
}

export function stockAging(
  devices: Array<{ status: string; costPrice: number; createdAt: string }>,
  now = Date.now()
) {
  const sellable = new Set([
    'AVAILABLE',
    'AT_STORE',
    'RESERVED',
    'TRANSFER_PENDING',
    'IN_TRANSIT',
    'REFURBISHED',
  ]);
  const buckets = {
    d30: { units: 0, value: 0 },
    d90: { units: 0, value: 0 },
    older: { units: 0, value: 0 },
  };
  for (const device of devices) {
    if (!sellable.has(device.status)) continue;
    const days = (now - new Date(device.createdAt).getTime()) / 86_400_000;
    const bucket = days <= 30 ? buckets.d30 : days <= 90 ? buckets.d90 : buckets.older;
    bucket.units += 1;
    bucket.value += device.costPrice;
  }
  return buckets;
}
