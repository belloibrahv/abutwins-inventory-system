export type IntegrityIssue = {
  code: 'DUPLICATE_IMEI' | 'MISSING_SALE_DEVICE' | 'SALE_STATUS_DRIFT';
  message: string;
  count: number;
};

export function inspectLedger(params: {
  devices: Array<{ id: string; imei1: string; imei2?: string | null; status: string }>;
  salesOrders: Array<{
    id: string;
    referenceNumber: string;
    items: Array<{ deviceId: string }>;
  }>;
}): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const imeiOwners = new Map<string, string[]>();
  for (const device of params.devices) {
    for (const imei of [device.imei1, device.imei2].filter(Boolean) as string[]) {
      const list = imeiOwners.get(imei) || [];
      list.push(device.id);
      imeiOwners.set(imei, list);
    }
  }
  const duplicateImeis = [...imeiOwners.entries()].filter(([, ids]) => new Set(ids).size > 1);
  if (duplicateImeis.length) {
    issues.push({
      code: 'DUPLICATE_IMEI',
      count: duplicateImeis.length,
      message: `${duplicateImeis.length} IMEI(s) are registered on more than one device.`,
    });
  }

  const byId = new Map(params.devices.map((d) => [d.id, d]));
  let missing = 0;
  let drift = 0;
  for (const sale of params.salesOrders) {
    for (const item of sale.items) {
      const device = byId.get(item.deviceId);
      if (!device) {
        missing += 1;
        continue;
      }
      if (device.status === 'AVAILABLE' || device.status === 'AT_STORE') {
        drift += 1;
      }
    }
  }
  if (missing) {
    issues.push({
      code: 'MISSING_SALE_DEVICE',
      count: missing,
      message: `${missing} sold line(s) point at a device that is no longer in the registry.`,
    });
  }
  if (drift) {
    issues.push({
      code: 'SALE_STATUS_DRIFT',
      count: drift,
      message: `${drift} sold line(s) still show as available on the shelf.`,
    });
  }
  return issues;
}
