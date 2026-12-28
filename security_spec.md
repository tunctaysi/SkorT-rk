# GoleBak Firestore Security Spec

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false;`).
2. **PII Isolation**: `/users/{userId}` contains `email`. Only the authenticated, verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can `get`, `create`, `update`, or `delete` their own document. Blanket `list` is forbidden (`allow list: if false`).
3. **Identity Integrity**: `uid` on `/users/{userId}` and `ownerId` on `/users/{userId}/savedCoupons/{couponId}` must equal `request.auth.uid` on create and remain immutable on update.
4. **Master Gate for Subcollections**: Creating or accessing `/users/{userId}/savedCoupons/{couponId}` verifies the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
5. **Strict Schema & Bounds**: Every create enforces `hasAll` + `hasOnly` (no shadow/ghost fields like `isAdmin` or `isPremium`), strict types, string `.size()` limits, bounded arrays (`favoriteMatches.size() <= 50`, `favoriteLeagues.size() <= 30`), hex color regex, and numeric bounds (`brightness` 70..120).
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create and is immutable; `updatedAt` must equal `request.time` on create and update.
7. **ID Poisoning Guard**: Every single-document target checks `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. Dirty Dozen Negative Test Payloads
1. Unauthenticated read of `/users/u1` -> `PERMISSION_DENIED`.
2. Authenticated user `u2` reading `/users/u1` (PII leak attempt) -> `PERMISSION_DENIED`.
3. `list` query on `/users` collection -> `PERMISSION_DENIED`.
4. Creating `/users/u1` with `email_verified: false` -> `PERMISSION_DENIED`.
5. Creating `/users/u1` with spoofed `uid: "u2"` -> `PERMISSION_DENIED`.
6. Creating `/users/u1` with ghost privilege field `{ isPremium: true }` -> `PERMISSION_DENIED`.
7. Creating `/users/u1` with invalid `favoriteColor: "red"` -> `PERMISSION_DENIED`.
8. Updating `/users/u1` with `brightness: 500` (out of 70..120 range) -> `PERMISSION_DENIED`.
9. Updating `/users/u1` modifying immutable `createdAt` or `uid` -> `PERMISSION_DENIED`.
10. Creating `/users/u1` with forged client `createdAt` timestamp (not `request.time`) -> `PERMISSION_DENIED`.
11. Creating `/users/u1/savedCoupons/c1` when parent `/users/u1` does not exist -> `PERMISSION_DENIED`.
12. Creating `/users/u1/savedCoupons/bad$id` with invalid characters -> `PERMISSION_DENIED`.
