# Iraq Fresh Firestore Security Specification (Phase 0 TDD — Owner & RBAC)

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths are denied read and write by default.
2. **Verified Email Gate**: Every privileged read/write requires `request.auth != null && request.auth.token.email_verified == true` with a valid email string (5–100 chars).
3. **Bootstrapped Owners**: `almdrydyl335@gmail.com` and `hejydbu@gmail.com` are immutable bootstrapped Owners who always have full access and cannot be overwritten, demoted, or deleted via `/admins`.
4. **Tiered RBAC Roles (`/admins/{adminId}`)**:
   - `owner`: Full portal access, including listing, adding, updating roles/status, and removing non-bootstrapped admins (cannot self-demote or self-delete).
   - `manager`: Can create, update, and delete `/menu_items` and `/product_media`; cannot list or write `/admins`.
   - `editor`: Can create and update `/menu_items` and `/product_media`; cannot delete catalog records or manage `/admins`.
   - `viewer`: Read-only access to the admin portal; cannot create, update, or delete any collection.
   - Inactive admins (`isActive == false`) immediately lose all RBAC permissions.
5. **PII Isolation**: `/admins/{adminId}` contains email addresses and is strictly restricted: `get` allowed only for the user's own deterministic email doc ID or an Owner; `list` allowed only for Owners with `limit <= 100`.
6. **Public Non-PII Menu Catalog**: `/menu_items/{itemId}` and `/product_media/{itemId}` contain strictly non-PII café product data and remain readable by QR menu visitors (`list` bounded to `limit <= 200`).
7. **Strict Payload & Size Boundaries**: Every string, array (`options_ar.size() <= 10`), numeric price (`0..5000`), document ID (`^[a-zA-Z0-9_\-]+$`), email format, and server timestamp (`request.time`) is strictly validated on create and update; shadow fields are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated item creation**: Anonymous write to `/menu_items/item-99`.
2. **Unverified owner email spoofing**: Auth token with `email: "almdrydyl335@gmail.com"` and `email_verified: false`.
3. **Viewer write attempt**: Active `viewer` trying to create or update `/menu_items/item-99`.
4. **Editor delete attempt**: Active `editor` trying to delete `/menu_items/item-99` or `/product_media/item-99`.
5. **Manager privilege escalation**: Active `manager` trying to create or update `/admins/{adminId}` to grant `owner` role.
6. **Inactive admin write attempt**: Admin with `isActive: false` trying to edit `/menu_items/item-99`.
7. **Bootstrapped owner tampering**: Any user (even another Owner) trying to overwrite or delete `almdrydyl335__at__gmail__dot__com` or `hejydbu__at__gmail__dot__com`.
8. **Self-promotion to owner**: Regular verified user creating `/admins/{ownEmailKey}` with `role: "owner"`.
9. **Shadow / ghost field injection on admin or menu write**: Owner creating `/admins/{id}` with extra field `superBypass: true`, or Manager creating `/menu_items/item-99` with `isAdminBypass: true`.
10. **Immutable field tampering on update**: Owner attempting to change `email`, `addedBy`, or `createdAt` on an existing `/admins/{id}`, or Manager changing `createdAt` on `/menu_items/item-21`.
11. **ID poisoning & email/docId mismatch**: Owner creating `/admins/wrong-id` where `adminId != emailToAdminDocId(email)`, or writing `/menu_items/bad id!`.
12. **Identity spoofing & XSS media**: Admin setting `updatedBy != request.auth.uid`, forging `updatedAt != request.time`, or writing `imageUrl: "javascript:alert(1)"` to `/product_media/item-1`.
