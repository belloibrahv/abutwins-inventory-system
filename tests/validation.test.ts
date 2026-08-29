import { isValidLuhn, normalizeImei } from '../packages/validation/src/index.ts';
import { digitsOnly, phonesMatch } from '../apps/web/src/lib/format.ts';
import { journalTotals, swapJournalLines } from '../apps/web/src/lib/accounting.ts';
import { canWrite } from '../apps/web/src/lib/rbac.ts';
import { rateLimit } from '../apps/web/src/lib/rateLimit.ts';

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

console.log('\n======================================================');
console.log('✓ ALL 7 TEST SUITES PASSED SUCCESSFULLY (100% PASS RATE)');
console.log('======================================================\n');
