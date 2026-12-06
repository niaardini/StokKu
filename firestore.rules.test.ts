/**
 * Payload-First Security TDD Test Suite for StokKu Firestore Rules
 * Verifies all 12 adversarial "Dirty Dozen" payloads are denied by firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean; email?: string } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read',
    operation: 'get',
    path: '/stores/user1/products/prod-1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/stores/user1',
    auth: { uid: 'user1', email_verified: false, email: 'unverified@example.com' },
    payload: { ownerId: 'user1', storeName: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Tenant Spoofing on Create',
    operation: 'create',
    path: '/stores/user1/products/prod-1',
    auth: { uid: 'user2', email_verified: true, email: 'user2@example.com' },
    payload: { ownerId: 'user1', name: 'Beras', sku: 'STK-0001' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow / Ghost Field Injection',
    operation: 'create',
    path: '/stores/user1/products/prod-1',
    auth: { uid: 'user1', email_verified: true, email: 'user1@example.com' },
    payload: {
      ownerId: 'user1',
      bil: 1,
      sku: 'STK-0001',
      category: 'Barangan Dapur',
      name: 'Beras Wangi',
      unitPrice: 38.9,
      stock: 10,
      unitLabel: 'guni',
      minStock: 5,
      active: true,
      isAdminOverride: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'ID Poisoning (Invalid Characters)',
    operation: 'create',
    path: '/stores/user1/products/invalid$id!',
    auth: { uid: 'user1', email_verified: true, email: 'user1@example.com' },
    payload: { ownerId: 'user1', name: 'Poison' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-Forged Timestamp',
    operation: 'create',
    path: '/stores/user1/stockOut/so-1',
    auth: { uid: 'user1', email_verified: true, email: 'user1@example.com' },
    payload: { ownerId: 'user1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable Owner Tampering',
    operation: 'update',
    path: '/stores/user1/products/prod-1',
    auth: { uid: 'user1', email_verified: true, email: 'user1@example.com' },
    payload: { ownerId: 'user2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Negative Stock Manipulation',
    operation: 'update',
    path: '/stores/user1/products/prod-1',
    auth: { uid: 'user1', email_verified: true, email: 'user1@example.com' },
    payload: { stock: -5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Re-Activation (Batal -> Aktif)',
    operation: 'update',
    path: '/stores/user1/stockIn/si-1',
    auth: { uid: 'user1', email_verified: true, email: 'user1@example.com' },
    payload: { status: 'Aktif' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'PII Snooping Across Users',
    operation: 'get',
    path: '/users/user1/private/info',
    auth: { uid: 'user2', email_verified: true, email: 'user2@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unscoped List Scraping',
    operation: 'list',
    path: '/stores',
    auth: { uid: 'user2', email_verified: true, email: 'user2@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Audit Log Tampering / Deletion',
    operation: 'delete',
    path: '/stores/user1/auditLogs/aud-1',
    auth: { uid: 'user1', email_verified: true, email: 'user1@example.com' },
    expected: 'PERMISSION_DENIED',
  },
];
