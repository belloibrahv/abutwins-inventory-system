export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function formatNairaCompact(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `₦${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `₦${(amount / 1_000).toFixed(0)}k`;
  }
  return formatNaira(amount);
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function nationalNgDigits(value: string): string {
  const digits = digitsOnly(value);
  if (digits.startsWith('234') && digits.length >= 13) return digits.slice(3);
  if (digits.startsWith('0') && digits.length >= 11) return digits.slice(1);
  return digits;
}

export function phonesMatch(a: string, b: string): boolean {
  const da = digitsOnly(a);
  const db = digitsOnly(b);
  if (!da || !db) return false;
  if (da === db || da.endsWith(db) || db.endsWith(da)) return true;
  const na = nationalNgDigits(a);
  const nb = nationalNgDigits(b);
  return na === nb || na.endsWith(nb) || nb.endsWith(na);
}

export function timeAgo(iso: string): string {
  const delta = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.round(delta / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  return `${days}d`;
}
