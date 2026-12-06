# StokKu Firestore Security Specification

## 1. Data Invariants
1. **Store Ownership Invariant**: Every store workspace document `/stores/{storeId}` has an immutable `ownerId` matching the authenticated creator's `request.auth.uid`, and `email_verified` must be `true`.
2. **Master Gate Invariant**: All subcollections under `/stores/{storeId}` (`products`, `suppliers`, `stockIn`, `stockOut`, `auditLogs`) require the parent `/stores/{storeId}` document to exist (or `existsAfter` during atomic workspace initialization) and belong to `request.auth.uid`.
3. **Referential & Atomicity Invariant**:
   - Every `StockInRecord` must reference an existing `Product` and `Supplier` in the same store (checked via `exists()` or `existsAfter()`).
   - Every `StockOutRecord` must reference an existing `Product` in the same store.
   - `AuditEntry` documents are append-only (`allow update, delete: if false`).
4. **Terminal State Locking Invariant**: Once a `StockInRecord` or `StockOutRecord` reaches `status == 'Batal'`, no further updates are permitted by standard users.
5. **PII Isolation Invariant**: User emails are stored strictly in `/users/{userId}/private/info` readable only by the owning `userId` (`isOwner(userId)`). Public profiles contain no PII.
6. **Temporal & Schema Integrity Invariant**: All `createdAt` and `updatedAt` fields must equal `request.time`. All documents enforce `keys().hasAll(...)` and `keys().hasOnly(...)` on create, and `affectedKeys().hasOnly(...)` on named update actions.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Read/Write**: Reading `/stores/user1/products/prod1` with `auth: null`.
2. **Unverified Email Write**: Creating `/stores/user1` with `auth: { uid: 'user1', token: { email_verified: false } }`.
3. **Cross-Tenant Spoofing (Create)**: Creating `/stores/user1/products/prod1` while signed in as `user2` with `ownerId: 'user1'`.
4. **Shadow / Ghost Field Injection**: Creating a `Product` with an extra undeclared field `{ ..., isAdminOverride: true }`.
5. **ID Poisoning**: Creating `/stores/user1/products/invalid$id!` or a 200-char ID string.
6. **Client-Forged Timestamp**: Creating a `StockOutRecord` with a static client timestamp instead of `request.time`.
7. **Immutable Owner Tampering**: Updating a `Product` to change `ownerId` from `user1` to `user2`.
8. **Negative Stock Manipulation**: Updating `Product.stock` to `-5`.
9. **Terminal State Re-Activation**: Updating a `StockInRecord` whose existing `status` is `'Batal'` back to `'Aktif'`.
10. **PII Snooping**: Reading `/users/user1/private/info` while authenticated as `user2`.
11. **Unscoped List Scraping**: Querying `/stores` without `where('ownerId', '==', uid)`.
12. **Audit Log Tampering**: Attempting to update or delete an `AuditEntry` under `/stores/user1/auditLogs/aud1`.
