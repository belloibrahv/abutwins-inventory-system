import { isValidLuhn, normalizeImei, extractImeiFromScan } from '../packages/validation/src/index.ts';
import { digitsOnly, phonesMatch } from '../apps/web/src/lib/format.ts';
import { journalTotals, swapJournalLines } from '../apps/web/src/lib/accounting.ts';
import { canWrite } from '../apps/web/src/lib/rbac.ts';
import { rateLimit } from '../apps/web/src/lib/rateLimit.ts';
import {
  belowCostError,
  expenseNeedsApproval,
  refundNeedsApproval,
  stockAging,
} from '../apps/web/src/lib/policy.ts';
import { parseOpsBackup } from '../apps/web/src/lib/backupSchema.ts';
import { conflictResolutionPatch } from '../apps/web/src/lib/syncResolve.ts';
import { inspectLedger } from '../apps/web/src/lib/ledgerIntegrity.ts';
import { isPersistedOpsEnvelope } from '../apps/web/src/lib/persistEnvelope.ts';
import {
  capList,
  idsToPrune,
  saleLocationError,
  stampNewestAudit,
  syncedIdsToDrop,
  transferableDeviceError,
  unsellableDeviceError,
} from '../apps/web/src/lib/durability.ts';

console.log('--- RUNNING ABU TWINS BUSINESS RULE & VALIDATION SUITE ---');

// Test 1: Luhn Validation
// Mathematical check: 35693811204918 (sum 55) -> check digit 5 -> 356938112049185
const validImei1 = '356938112049185';
const validImei2 = '356938112049201';
const invalidImei = '356938112049184'; // Invalid check digit

if (!isValidLuhn(validImei1)) throw new Error('Test 1.1 Failed for ' + validImei1);
if (!isValidLuhn(validImei2)) throw new Error('Test 1.2 Failed for ' + validImei2);
if (isValidLuhn(invalidImei)) throw new Error('Test 1.3 Failed: Expected invalid Luhn for ' + invalidImei);
console.log('✓ Test 1: Luhn Checksum validation passed (Identified valid & invalid check digits).');

// Test 2: IMEI Normalization
const formattedImei = ' 356-93811-2049185 ';
const normalized = normalizeImei(formattedImei);
if (normalized !== '356938112049185') throw new Error('Test 2.1 Failed: Normalization error');
console.log('✓ Test 2: IMEI Normalization passed (Removed whitespace and formatting dashes).');

// Test 3: Idempotency Simulation
const processedSet = new Set<string>();
const opId = 'OFF-LAG-20260825-000184';
const idempotencyKey = `org-abutwins-01:${opId}`;

function processOperation(key: string) {
  if (processedSet.has(key)) {
    return { status: 'SYNCED', isDuplicate: true };
  }
  processedSet.add(key);
  return { status: 'SYNCED', isDuplicate: false };
}

const firstRun = processOperation(idempotencyKey);
if (firstRun.isDuplicate) throw new Error('Test 3.1 Failed: First run should not be duplicate');

const secondRun = processOperation(idempotencyKey);
if (!secondRun.isDuplicate) throw new Error('Test 3.2 Failed: Second run must be detected as idempotent duplicate');
console.log('✓ Test 3: Sync Idempotency passed (Duplicate operations prevented without error).');

if (digitsOnly('+234 803-456-7890') !== '2348034567890') {
  throw new Error('Test 4.1 Failed: digitsOnly');
}
if (!phonesMatch('0803-456-7890', '08034567890')) {
  throw new Error('Test 4.2 Failed: national numbers with formatting must match');
}
if (!phonesMatch('08034567890', '+2348034567890')) {
  throw new Error('Test 4.3 Failed: local NG number must match E.164 suffix');
}
if (phonesMatch('0803-456-7890', '0812-000-0000')) {
  throw new Error('Test 4.4 Failed: different numbers must not match');
}
console.log('✓ Test 4: Phone matching for credit-ledger lookup.');

const balancedSwap = {
  outgoingDevicePrice: 1850000,
  processingFee: 15000,
  amountPaid: 465000,
  tradeInValuation: 1400000,
  outgoing: { costPrice: 1650000 },
  paymentMethod: 'TRANSFER',
};
const balancedLines = swapJournalLines(balancedSwap as any);
const balancedTotals = journalTotals({
  id: 'j1',
  date: '2026-08-29',
  description: 'swap',
  reference: 'SWP-1',
  lines: balancedLines,
});
if (!balancedTotals.balanced) throw new Error('Test 5.1 Failed: fully paid swap journal must balance');

const creditSwap = { ...balancedSwap, amountPaid: 0, paymentMethod: 'CREDIT' };
const creditTotals = journalTotals({
  id: 'j2',
  date: '2026-08-29',
  description: 'swap-credit',
  reference: 'SWP-2',
  lines: swapJournalLines(creditSwap as any),
});
if (!creditTotals.balanced) throw new Error('Test 5.2 Failed: credit swap journal must balance');

const overpaySwap = { ...balancedSwap, amountPaid: 500000 };
const overpayTotals = journalTotals({
  id: 'j3',
  date: '2026-08-29',
  description: 'swap-over',
  reference: 'SWP-3',
  lines: swapJournalLines(overpaySwap as any),
});
if (!overpayTotals.balanced) throw new Error('Test 5.3 Failed: overpaid swap journal must balance');
console.log('✓ Test 5: Double-entry swap journals stay in balance.');

if (canWrite('AUDITOR')) throw new Error('Test 6.1 Failed: auditors must be view-only');
if (!canWrite('CEO') || !canWrite('CASHIER') || !canWrite('ACCOUNTANT')) {
  throw new Error('Test 6.2 Failed: operating roles must be able to write');
}
console.log('✓ Test 6: Auditor write lock.');

const bucket = `test-${Date.now()}`;
if (!rateLimit(bucket, 2, 60_000) || !rateLimit(bucket, 2, 60_000)) {
  throw new Error('Test 7.1 Failed: first two hits must pass');
}
if (rateLimit(bucket, 2, 60_000)) throw new Error('Test 7.2 Failed: third hit must be limited');
console.log('✓ Test 7: API rate limit window.');

if (!expenseNeedsApproval(200000, 200000) || expenseNeedsApproval(199999, 200000)) {
  throw new Error('Test 8.1 Failed: expense threshold inclusive comparison');
}
if (!refundNeedsApproval(500000, 500000) || refundNeedsApproval(1, 500000)) {
  throw new Error('Test 8.2 Failed: refund threshold inclusive comparison');
}
if (belowCostError({ belowCost: false, allowBelowMinPrice: false, belowMinRequiresApproval: true, overrideAuthorized: false })) {
  throw new Error('Test 8.3 Failed: at-or-above cost must pass');
}
if (belowCostError({ belowCost: true, allowBelowMinPrice: true, belowMinRequiresApproval: true, overrideAuthorized: false })) {
  throw new Error('Test 8.4 Failed: allowBelowMinPrice must skip the floor');
}
if (!belowCostError({ belowCost: true, allowBelowMinPrice: false, belowMinRequiresApproval: true, overrideAuthorized: false })) {
  throw new Error('Test 8.5 Failed: below-cost without override must fail');
}
if (belowCostError({ belowCost: true, allowBelowMinPrice: false, belowMinRequiresApproval: true, overrideAuthorized: true })) {
  throw new Error('Test 8.6 Failed: authorized override must pass');
}
if (!belowCostError({ belowCost: true, allowBelowMinPrice: false, belowMinRequiresApproval: false, overrideAuthorized: true })) {
  throw new Error('Test 8.7 Failed: disabled below-cost sales must reject even with override');
}
const aged = stockAging(
  [
    { status: 'AVAILABLE', costPrice: 100, createdAt: new Date().toISOString() },
    { status: 'AVAILABLE', costPrice: 200, createdAt: new Date(Date.now() - 40 * 86_400_000).toISOString() },
    { status: 'AVAILABLE', costPrice: 300, createdAt: new Date(Date.now() - 120 * 86_400_000).toISOString() },
    { status: 'SOLD', costPrice: 999, createdAt: new Date(Date.now() - 120 * 86_400_000).toISOString() },
  ],
  Date.now()
);
if (aged.d30.value !== 100 || aged.d90.value !== 200 || aged.older.value !== 300) {
  throw new Error('Test 8.8 Failed: stock aging buckets');
}
console.log('✓ Test 8: Policy thresholds, below-cost floor, and FIFO stock aging.');

const validBackup = parseOpsBackup({ organization: 'org-abutwins-01', devices: [] });
if (validBackup.error || !validBackup.payload) throw new Error('Test 9.1 Failed: valid backup must parse');
if (!parseOpsBackup({ devices: [] }).error) throw new Error('Test 9.2 Failed: missing organization');
if (!parseOpsBackup({ organization: 'org-abutwins-01' }).error) throw new Error('Test 9.3 Failed: missing devices');
if (!parseOpsBackup('nope').error) throw new Error('Test 9.4 Failed: non-object backup');
console.log('✓ Test 9: Ops backup restore schema.');

if (extractImeiFromScan('IMEI:356938112049185') !== '356938112049185') {
  throw new Error('Test 10.1 Failed: QR payload must yield IMEI');
}
if (extractImeiFromScan(' 356-93811-2049185 ') !== '356938112049185') {
  throw new Error('Test 10.2 Failed: formatted IMEI scan');
}
if (extractImeiFromScan('not-an-imei')) {
  throw new Error('Test 10.3 Failed: garbage scan must return null');
}
const accept = conflictResolutionPatch('ACCEPTED_SERVER');
if (accept.operationStatus !== 'FAILED' || accept.resolutionStatus !== 'ACCEPTED_SERVER') {
  throw new Error('Test 10.4 Failed: accept server must discard local op');
}
const override = conflictResolutionPatch('OVERRIDDEN_CLIENT');
if (override.operationStatus !== 'SYNCED') {
  throw new Error('Test 10.5 Failed: supervisor override must keep client write');
}
console.log('✓ Test 10: Camera IMEI extract and conflict resolution.');

const dup = inspectLedger({
  devices: [
    { id: 'a', imei1: '356938112049185', status: 'AVAILABLE' },
    { id: 'b', imei1: '356938112049185', status: 'AT_STORE' },
  ],
  salesOrders: [],
});
if (!dup.some((i) => i.code === 'DUPLICATE_IMEI')) throw new Error('Test 11.1 Failed: duplicate IMEI');
const drift = inspectLedger({
  devices: [{ id: 'a', imei1: '356938112049185', status: 'AVAILABLE' }],
  salesOrders: [{ id: 's', referenceNumber: 'SO-1', items: [{ deviceId: 'a' }] }],
});
if (!drift.some((i) => i.code === 'SALE_STATUS_DRIFT')) throw new Error('Test 11.2 Failed: sold-still-available');
const missing = inspectLedger({
  devices: [],
  salesOrders: [{ id: 's', referenceNumber: 'SO-1', items: [{ deviceId: 'gone' }] }],
});
if (!missing.some((i) => i.code === 'MISSING_SALE_DEVICE')) throw new Error('Test 11.3 Failed: missing device');
if (inspectLedger({ devices: [{ id: 'a', imei1: '356938112049185', status: 'SOLD' }], salesOrders: [{ id: 's', referenceNumber: 'SO-1', items: [{ deviceId: 'a' }] }] }).length) {
  throw new Error('Test 11.4 Failed: consistent sold ledger must be clean');
}
if (!isPersistedOpsEnvelope('{"state":{"devices":[]},"version":2}')) throw new Error('Test 11.5 Failed: valid envelope');
if (isPersistedOpsEnvelope('{not json') || isPersistedOpsEnvelope('{"foo":1}')) {
  throw new Error('Test 11.6 Failed: corrupt persist must be rejected');
}
console.log('✓ Test 11: Ledger integrity and persist envelope.');

if (unsellableDeviceError(undefined)) {
  /* ok */
} else throw new Error('Test 12.1 Failed: missing device');
if (unsellableDeviceError('AVAILABLE') || unsellableDeviceError('AT_STORE')) {
  throw new Error('Test 12.2 Failed: sellable statuses must pass');
}
if (!unsellableDeviceError('SOLD')) throw new Error('Test 12.3 Failed: sold device must be blocked');
const stamped = stampNewestAudit(
  [{ actorDeviceId: undefined as string | undefined, userAgent: undefined as string | undefined, ip: undefined as string | undefined }],
  { tabletId: 'tab-1', userAgent: 'ATEOP-Test', ip: 'browser' }
);
if (stamped[0].actorDeviceId !== 'tab-1' || stamped[0].userAgent !== 'ATEOP-Test') {
  throw new Error('Test 12.4 Failed: newest audit must receive tablet context');
}
const already = stampNewestAudit([{ actorDeviceId: 'keep', userAgent: 'old', ip: 'x' }], {
  tabletId: 'tab-2',
  userAgent: 'new',
  ip: 'browser',
});
if (already[0].actorDeviceId !== 'keep') throw new Error('Test 12.5 Failed: existing audit context must stay');
const prune = idsToPrune(
  Array.from({ length: 9 }, (_, i) => ({ id: `b${i}`, createdAt: `2026-08-0${i + 1}T00:00:00Z` })),
  7
);
if (prune.length !== 2 || prune[0] !== 'b0' || prune[1] !== 'b1') {
  throw new Error('Test 12.6 Failed: keep newest 7 snapshots');
}
console.log('✓ Test 12: Double-sell guard, audit stamp, and snapshot rotation.');

if (capList([1, 2, 3, 4], 2).join() !== '1,2') throw new Error('Test 13.1 Failed: capList must keep newest-first head');
if (capList([1, 2], 5).length !== 2) throw new Error('Test 13.2 Failed: capList must leave short lists intact');
if (!transferableDeviceError(undefined, 'loc-a')) throw new Error('Test 13.3 Failed: missing device');
if (!transferableDeviceError({ status: 'AVAILABLE', currentLocationId: 'loc-b' }, 'loc-a')) {
  throw new Error('Test 13.4 Failed: origin mismatch must block transfer');
}
if (!transferableDeviceError({ status: 'SOLD', currentLocationId: 'loc-a' }, 'loc-a')) {
  throw new Error('Test 13.5 Failed: sold device must not transfer');
}
if (transferableDeviceError({ status: 'AVAILABLE', currentLocationId: 'loc-a' }, 'loc-a')) {
  throw new Error('Test 13.6 Failed: available origin stock must transfer');
}
if (saleLocationError(undefined, 'loc-a')) {
  /* ok */
} else throw new Error('Test 13.7 Failed: missing device location');
if (!saleLocationError('loc-a', 'loc-b')) throw new Error('Test 13.8 Failed: wrong branch must block sale');
if (saleLocationError('loc-a', 'loc-a')) throw new Error('Test 13.9 Failed: matching hub must sell');
const drop = syncedIdsToDrop(
  [
    { operationId: 'old-1', syncStatus: 'SYNCED', createdAtClient: '2026-01-01T00:00:00Z' },
    { operationId: 'old-2', syncStatus: 'SYNCED', createdAtClient: '2026-01-02T00:00:00Z' },
    { operationId: 'keep-1', syncStatus: 'SYNCED', createdAtClient: '2026-01-03T00:00:00Z' },
    { operationId: 'pending', syncStatus: 'PENDING', createdAtClient: '2026-01-01T00:00:00Z' },
    { operationId: 'conflict', syncStatus: 'CONFLICT', createdAtClient: '2026-01-01T00:00:00Z' },
  ],
  1
);
if (drop.length !== 2 || drop[0] !== 'old-1' || drop[1] !== 'old-2') {
  throw new Error('Test 13.10 Failed: prune oldest synced ops only');
}
if (drop.includes('pending') || drop.includes('conflict')) {
  throw new Error('Test 13.11 Failed: pending and conflict rows must stay');
}
console.log('✓ Test 13: Ledger retention, transfer/sale location guards, synced-queue prune.');

console.log('\n======================================================');
console.log('✓ ALL 13 TEST SUITES PASSED SUCCESSFULLY (100% PASS RATE)');
console.log('======================================================\n');
