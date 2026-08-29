export type AppRole =
  | 'SUPER_ADMIN'
  | 'CEO'
  | 'AUDITOR'
  | 'ACCOUNTANT'
  | 'BRANCH_MANAGER'
  | 'VAULT_MANAGER'
  | 'CASHIER'
  | 'SALES_OFFICER'
  | 'ENGINEER';

export const ALL_ROLES: AppRole[] = [
  'SUPER_ADMIN',
  'CEO',
  'AUDITOR',
  'ACCOUNTANT',
  'BRANCH_MANAGER',
  'VAULT_MANAGER',
  'CASHIER',
  'SALES_OFFICER',
  'ENGINEER',
];

const FULL_ACCESS: AppRole[] = ['SUPER_ADMIN', 'CEO'];

/** Routes a role may open. Auditor is view-everywhere; cashiers stay on commerce. */
export const ROUTE_ROLES: Record<string, AppRole[]> = {
  '/': ALL_ROLES,
  '/devices': ALL_ROLES,
  '/receiving': [...FULL_ACCESS, 'BRANCH_MANAGER', 'VAULT_MANAGER'],
  '/transfers': [...FULL_ACCESS, 'BRANCH_MANAGER', 'VAULT_MANAGER'],
  '/inventory': [...FULL_ACCESS, 'BRANCH_MANAGER', 'VAULT_MANAGER', 'AUDITOR'],
  '/sales': [...FULL_ACCESS, 'BRANCH_MANAGER', 'CASHIER', 'SALES_OFFICER'],
  '/swaps': [...FULL_ACCESS, 'BRANCH_MANAGER', 'CASHIER'],
  '/returns': [...FULL_ACCESS, 'BRANCH_MANAGER', 'CASHIER', 'AUDITOR'],
  '/repairs': [...FULL_ACCESS, 'BRANCH_MANAGER', 'ENGINEER'],
  '/purchases': [...FULL_ACCESS, 'BRANCH_MANAGER', 'VAULT_MANAGER', 'ACCOUNTANT'],
  '/customers': [...FULL_ACCESS, 'BRANCH_MANAGER', 'CASHIER', 'SALES_OFFICER', 'ACCOUNTANT'],
  '/suppliers': [...FULL_ACCESS, 'BRANCH_MANAGER', 'VAULT_MANAGER', 'ACCOUNTANT'],
  '/expenses': [...FULL_ACCESS, 'ACCOUNTANT', 'BRANCH_MANAGER'],
  '/accounting': [...FULL_ACCESS, 'AUDITOR', 'ACCOUNTANT', 'BRANCH_MANAGER'],
  '/reports': [...FULL_ACCESS, 'AUDITOR', 'ACCOUNTANT', 'BRANCH_MANAGER'],
  '/branches': [...FULL_ACCESS, 'AUDITOR'],
  '/approvals': [...FULL_ACCESS, 'AUDITOR', 'BRANCH_MANAGER', 'ACCOUNTANT'],
  '/audit': [...FULL_ACCESS, 'AUDITOR'],
  '/sync': ALL_ROLES,
  '/settings': [...FULL_ACCESS, 'BRANCH_MANAGER'],
};

export function canAccessRoute(role: string | undefined, href: string): boolean {
  if (!role) return false;
  const match = Object.keys(ROUTE_ROLES)
    .sort((a, b) => b.length - a.length)
    .find((key) => key === href || (key !== '/' && href.startsWith(key)));
  if (!match) return FULL_ACCESS.includes(role as AppRole) || role === 'AUDITOR';
  return ROUTE_ROLES[match].includes(role as AppRole);
}

export function canWrite(role: string | undefined): boolean {
  return Boolean(role) && role !== 'AUDITOR';
}

export function roleLabel(role: string | undefined): string {
  if (!role) return 'Staff';
  return role.replace(/_/g, ' ');
}

export function initialsFromName(name: string | undefined | null): string {
  if (!name) return 'AT';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
