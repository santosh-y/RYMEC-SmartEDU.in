# SmartEdu AI Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity Integrity**: A `users/{uid}` document can only be created for the authenticated user's own `uid` (unless created by a verified administrator), and `data.uid` must equal the document path `{uid}`.
2. **Privilege Escalation Prevention**: Non-admin users can never self-assign `role == 'admin'` on creation or modify `role`, `assignedSections`, `branch`, or `email` on update. Only an authorized administrator (`isAdmin()`) can assign or change user roles and assigned sections.
3. **PII Isolation**: `users/{uid}` contains institutional `email` PII. `get` is restricted to `isOwner(uid)` or `isAdmin()`. `list` is strictly restricted to `isAdmin()`.
4. **Immutability & Temporal Integrity**: `uid`, `email`, and `createdAt` are immutable after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
5. **Bounded Arrays & Strings**: `assignedSections` is bounded to at most 3 items from `['A', 'B', 'C']`. All strings enforce strict `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Privilege Escalation on Signup**: Non-admin creates `users/{ownUid}` with `role: "admin"` -> **MUST FAIL (`PERMISSION_DENIED`)**.
2. **Role Tampering on Update**: Faculty user updates their own `users/{ownUid}` changing `role` from `"faculty"` to `"admin"` -> **MUST FAIL (`PERMISSION_DENIED`)**.
3. **Section Hijacking**: Faculty user updates their own `assignedSections` from `["A"]` to `["A", "B", "C"]` -> **MUST FAIL (`PERMISSION_DENIED`)**.
4. **Shadow Field Injection**: User or admin writes `users/{uid}` with an extra ghost key `isSuperAdmin: true` -> **MUST FAIL (`PERMISSION_DENIED`)**.
5. **UID Spoofing**: User creates `users/{otherUid}` or sets `data.uid != uid` -> **MUST FAIL (`PERMISSION_DENIED`)**.
6. **PII Scraping (Get)**: Faculty user calls `getDoc` on another user's `users/{otherUid}` -> **MUST FAIL (`PERMISSION_DENIED`)**.
7. **PII Scraping (List)**: Faculty user calls `getDocs` on `users` collection -> **MUST FAIL (`PERMISSION_DENIED`)**.
8. **Email Spoofing**: Unverified user (`email_verified == false`) claiming bootstrapped admin email attempts admin read/write -> **MUST FAIL (`PERMISSION_DENIED`)**.
9. **Path Variable Poisoning**: Attacker targets `users/../../../admin` or a 1.5KB invalid document ID -> **MUST FAIL (`PERMISSION_DENIED`)**.
10. **Array Exhaustion**: Write with `assignedSections: ["A", "B", "C", "D"]` (exceeds max 3 or invalid element) -> **MUST FAIL (`PERMISSION_DENIED`)**.
11. **Value Poisoning**: Admin updates `role` to a boolean `true` or 500-char string -> **MUST FAIL (`PERMISSION_DENIED`)**.
12. **Timestamp Tampering & Immutable Field Mutation**: User backdates `createdAt` on create or alters `createdAt`/`email`/`uid` on update -> **MUST FAIL (`PERMISSION_DENIED`)**.
