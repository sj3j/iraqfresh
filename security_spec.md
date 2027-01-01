# Iraq Fresh Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths are denied read and write by default.
2. **Strict Admin Gate**: Only verified administrators (`request.auth != null && request.auth.token.email_verified == true` AND either bootstrapped admin `hejydbu@gmail.com` or existing `/admins/{uid}` record) can create, update, or delete `/menu_items/{itemId}` and `/product_media/{itemId}`.
3. **No Self-Privilege Escalation**: Regular users cannot read other admins or create/update `/admins/{uid}` records.
4. **Public Non-PII Menu Catalog**: `/menu_items/{itemId}` and `/product_media/{itemId}` contain strictly non-PII café product data (Arabic drink name, prices, flavor options, product card photo) and are readable so QR menu visitors can browse without signing in.
5. **Strict Payload & Size Boundaries**: Every string, array (`options_ar.size() <= 10`), numeric price (`>= 0 && <= 5000`), document ID (`^[a-zA-Z0-9_\-]+$`), and server timestamp (`request.time`) is strictly validated on create and update; shadow fields are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.
6. **Image URL Safety**: `product_media.imageUrl` must match a safe `data:image/(jpeg|png|webp);base64,...` or `https://...` prefix and stay `<= 220000` characters.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated item creation**: Anonymous write to `/menu_items/item-99`.
2. **Unverified admin email spoofing**: Auth token with `email: "hejydbu@gmail.com"` and `email_verified: false`.
3. **Non-admin authenticated user write**: Verified regular user (`user@example.com`) creating `/menu_items/item-99`.
4. **Self-promotion to admin**: Non-admin creating `/admins/{ownUid}` with `role: "admin"`.
5. **Shadow / ghost field injection on create**: Admin creating `/menu_items/item-99` with extra field `isAdminBypass: true`.
6. **Shadow / ghost field injection on update**: Admin updating `/menu_items/item-21` with unlisted key `secretFlag: true`.
7. **Immutable `createdAt` tampering on update**: Admin modifying `createdAt` during an update.
8. **Client-forged timestamp**: Admin setting `updatedAt` to a client-chosen timestamp != `request.time`.
9. **ID poisoning**: Admin writing to `/menu_items/invalid id with spaces!`.
10. **Oversized `options_ar` array**: Admin submitting 15 flavor options (`> 10` limit).
11. **XSS scheme in product media**: Admin writing `imageUrl: "javascript:alert(1)"` to `/product_media/item-1`.
12. **Identity spoofing in `updatedBy`**: Admin writing `updatedBy: "other-user-uid"` != `request.auth.uid`.
