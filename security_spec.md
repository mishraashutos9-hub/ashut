# DriveIQ CRM Security Specification (Phase 0)

## 1. Data Invariants
1. **User Profile Ownership**: A `/users/{userId}` document can only be created or read by the verified authenticated user whose `request.auth.uid == userId` (or an explicit admin).
2. **Identity Integrity**: `incoming().uid` on `/users/{userId}` must equal `request.auth.uid`, and `incoming().email` must match `request.auth.token.email` with `email_verified == true`.
3. **Immutable Audit Fields**: `uid`, `email`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Role Picker Isolation**: `selectedRole` is restricted strictly to the 4 showroom workspace roles (`Sales Executive`, `Showroom Manager`, `Customer Relations`, `Admin`) for client UI switching; real Firestore administrative privilege lives exclusively in `/admins/{userId}` or the verified bootstrap owner email and cannot be self-granted via `/users/{userId}`.
5. **PII & Collection Containment**: No blanket `isSignedIn()` reads or lists. List queries on `/users` require `resource.data.uid == request.auth.uid || isAdmin()`. Unknown fields ("shadow keys") are rejected via `hasAll` + `hasOnly`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/user_1` -> Denied (not signed in).
2. Unverified email (`email_verified: false`) creating `/users/user_1` -> Denied.
3. Identity spoofing: User A creating `/users/user_B` -> Denied (`userId != request.auth.uid`).
4. UID mismatch: User A creating `/users/user_A` with `{ uid: "user_B" }` -> Denied.
5. Email spoofing: User A creating `/users/user_A` with `{ email: "mishraashutos9@gmail.com" }` when token email differs -> Denied.
6. Shadow field injection: Creating `/users/user_A` with extra key `{ isSuperAdmin: true }` -> Denied (`hasOnly`).
7. Client timestamp forgery: Creating `/users/user_A` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> Denied.
8. Invalid role value: Setting `selectedRole: "RootOwner"` -> Denied (enum check).
9. Oversized ID / Resource Poisoning: Creating `/users/<150-char-id>` or `displayName` > 80 chars -> Denied (`isValidId` + `.size()`).
10. Immutable field tampering: Updating `uid` or `createdAt` on `/users/user_A` -> Denied.
11. Privilege escalation: Non-admin writing to `/admins/user_A` -> Denied.
12. Blanket query scraping: Non-admin running `list` on `/users` without `where('uid', '==', auth.uid)` -> Denied (`allow list` checks `resource.data.uid == request.auth.uid`).
