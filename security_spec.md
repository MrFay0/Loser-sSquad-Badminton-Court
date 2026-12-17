# Firestore Security Specification

## 1. Data Invariants
1. A `players/{playerId}` document may only be created, read, or updated by the authenticated user whose `request.auth.uid == playerId`.
2. `playerId` and `createdAt` are immutable after creation; timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
3. `players/{playerId}` never exposes PII (`email`, `phone`, `passwordHash`) and cannot hold shadow fields (`role`, `isAdmin`, `verified`).
4. `ownedItems` is strictly bounded (`<= 150` items) with string IDs (`<= 48` chars).
5. `leaderboard/{playerId}` contains strictly non-PII public match stats and equipped cosmetics; only the owner (`request.auth.uid == playerId`) may create or update their entry, with bounded ratings (`0..5000`).

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Cross-user profile read (`GET /players/otherUid` by user A) -> Denied (`isOwner` check).
2. Cross-user profile write (`CREATE /players/otherUid` with `playerId: uidA`) -> Denied (`playerId == request.auth.uid` + path check).
3. Shadow field injection (`role: "admin"`, `isAdmin: true`) on profile create -> Denied (`hasOnly` check).
4. Shadow field injection on profile update -> Denied (`affectedKeys().hasOnly(...)`).
5. Unbounded array DoS (`ownedItems` with 200 items) -> Denied (`size() <= 150`).
6. Invalid array element type (`ownedItems: [12345]`) -> Denied (`ownedItems[0] is string`).
7. Oversized displayName (`300` chars) or blank displayName -> Denied (`size() >= 2 && size() <= 24`).
8. Invalid path ID poisoning (`/players/bad$id!`) -> Denied (`isValidId`).
9. Forged `createdAt` or `updatedAt` timestamp not equal to `request.time` -> Denied.
10. Modifying immutable `playerId` or `createdAt` during update -> Denied.
11. Forged rating overflow (`rating: 999999`) or negative coins (`coins: -500`) -> Denied (`coins >= 0 && coins <= 1000000`, `rating >= 100 && rating <= 5000`).
12. Cross-user leaderboard overwrite (`UPDATE /leaderboard/otherUid`) -> Denied.
