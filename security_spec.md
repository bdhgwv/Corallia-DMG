# Corallia Power-Ups Security Specification

## 1. Data Invariants
1. **No PII**: Neither `uses`, `scores`, nor `config/settings` ever stores emails, phone numbers, or personal names. Only CG codes (`A1`–`U6`), house letters (`A`, `E`, `I`, `O`, `U`), power-up IDs, timestamps, numeric deltas, and actor UIDs exist.
2. **Verified Write Identity**: All creates, updates, and deletes require an authenticated Firebase user with `request.auth.token.email_verified == true`.
3. **Actor Attribution**: `updatedBy` / `createdBy` must equal `request.auth.uid`.
4. **Access Policy**: The bootstrapped admin (`ongenqi345@gmail.com` with `email_verified == true`) always has full control. Other verified users may control `uses` and `scores` only while `config/settings.allowAllVerified` is `true` (default when the settings document does not yet exist). Only the admin can toggle `allowAllVerified`.
5. **Document ID Hardening**:
   - `uses/{useId}` must match `^r[0-2]-[AEIOU][1-6]-(immunity|any|shield|move|twin)$`.
   - `scores/{scoreId}` must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
   - `config/settings` is a singleton path.
6. **Strict Schema & Bounds**:
   - `uses`: exact required/allowed keys (`hasAll` + `hasOnly`), `earned == true`, `round` in `0..2`, `cg` matches `^[AEIOU][1-6]$`, `powerId` in the 5 power-ups, optional `start`/`end` integers with `end > start` and `end - start <= 600000`, `updatedAt == request.time`.
   - `scores`: exact keys `['house', 'pts', 'at', 'createdAt', 'createdBy']`, `house` in `['A','E','I','O','U']`, `pts` integer strictly within `-100..100` and `pts != 0`, `at` positive integer, `createdAt == request.time`. Score entries are immutable (no `update`); undo is performed via `delete`.
   - `config/settings`: exact keys `['dur', 'allowAllVerified', 'updatedAt', 'updatedBy']`, `dur` has exactly the 5 power-up keys each integer `1..600`, `updatedAt == request.time`.
7. **Live Public Read**: A stage projector or audience screen can read non-PII `uses`, `scores`, and `config/settings` to display the live game board. No PII collections exist.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated power-up activation**: `CREATE /uses/r0-A1-immunity` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified email write**: `CREATE /scores/s1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Admin email spoof**: `UPDATE /config/settings` changing `allowAllVerified: false` with `email: 'ongenqi345@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow field injection on use**: `CREATE /uses/r0-A1-immunity` adding `isAdmin: true` -> `PERMISSION_DENIED`.
5. **UID spoofing on score**: `CREATE /scores/s2` with `createdBy: 'other-user-uid'` -> `PERMISSION_DENIED`.
6. **ID poisoning on use**: `CREATE /uses/r0-A1-immunity-XXXX...1500chars` -> `PERMISSION_DENIED`.
7. **Invalid power-up duration**: `UPDATE /config/settings` with `dur.immunity: 9999` -> `PERMISSION_DENIED`.
8. **Score overflow**: `CREATE /scores/s3` with `pts: 999999` -> `PERMISSION_DENIED`.
9. **Score mutation tamper**: `UPDATE /scores/s4` changing `pts` from `1` to `10` -> `PERMISSION_DENIED`.
10. **Forged server timestamp**: `CREATE /uses/r0-A1-any` with `updatedAt` in the past/future (`!= request.time`) -> `PERMISSION_DENIED`.
11. **Inverted countdown window**: `UPDATE /uses/r0-A1-shield` with `start: 2000, end: 1000` -> `PERMISSION_DENIED`.
12. **Non-admin policy lock**: Verified non-admin tries `UPDATE /config/settings` changing `allowAllVerified` -> `PERMISSION_DENIED`.
