# Green Mart Firestore Security Specification

## 1. Data Invariants
1. User PII (`users/{userId}` and `users/{userId}/addresses/*`) is strictly readable and writable only by the owning authenticated user or a verified admin.
2. Users cannot self-assign `role: 'admin'` during registration or profile updates.
3. Public catalog collections (`categories`, `products`, `settings/store`) are readable by everyone and writable only by verified admins.
4. Shopping cart (`users/{userId}/cart/*`) and wishlist (`users/{userId}/wishlist/*`) items belong strictly to the owning user.
5. Orders (`orders/{orderId}`) must reference the caller's `userId` on create, use server timestamps (`request.time`), store positive LKR totals, and never accept arbitrary card numbers/CVVs.
6. Order items (`orders/{orderId}/items/*`) require an existing parent order owned by the caller (or admin).
7. Non-PII `order_tracking/{orderNumber}` permits exact-key `get` lookups only (no `list` scraping) so customers can track orders without exposing PII.
8. Payment records (`payments/{paymentId}`) store gateway transaction references only — zero raw card/CVV fields — and are readable only by the owning user or admin.
9. Product reviews require a verified signed-in author matching `userId == request.auth.uid`, rating between 1 and 5, and moderation updates restricted to admins.
10. Coupons, inventory logs, and subscriber lists are strictly protected from unauthorized writes and scraping.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. **Self-Admin Escalation**: `{ "uid": "u1", "role": "admin", "status": "active" }` on `users/u1` create → `PERMISSION_DENIED`.
2. **Email Spoof Admin**: User token `{ "email": "ict23017@std.uwu.ac.lk", "email_verified": false }` attempting product write → `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Product create with extra key `{ "isFeaturedOverride": true }` → `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated user `u2` calling `get` on `/users/u1` → `PERMISSION_DENIED`.
5. **Unbounded ID Poisoning**: Document ID of 500 chars or containing spaces/symbols → `PERMISSION_DENIED`.
6. **Card Data Storage**: Payment create containing `cardNumber` or `cvv` → `PERMISSION_DENIED` (blocked by `hasOnly`).
7. **Order Ownership Spoof**: User `u1` creating an order with `userId: "u2"` → `PERMISSION_DENIED`.
8. **Terminal State Reopen**: Customer attempting to update a `Delivered` or `Cancelled` order back to `Pending` → `PERMISSION_DENIED`.
9. **List Scraping on Orders**: Unscoped `list` query on `/orders` by non-admin → `PERMISSION_DENIED` unless `resource.data.userId == request.auth.uid`.
10. **Fake Review Rating**: Review with `rating: 99` or `comment: "a"` → `PERMISSION_DENIED`.
11. **Negative Price / Stock Tampering**: Non-admin creating/updating a product or negative order total → `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Order create with forged past `createdAt` not matching `request.time` → `PERMISSION_DENIED`.
