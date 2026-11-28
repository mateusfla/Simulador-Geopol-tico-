# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}` blocks all unauthenticated and unmapped reads/writes.
2. User documents at `/users/{userId}` are strictly isolated to `request.auth.uid == userId` with verified email (`email_verified == true`), immutable `uid` and `createdAt`, and no blanket `list` access.
3. Room documents at `/rooms/{roomId}` enforce `isValidId(roomId)`, bounded `memberUids` (`<= 25`), immutable `hostUid` and `createdAt`, server timestamp integrity (`updatedAt == request.time`), and action-partitioned updates (`memberSync` vs `inviteJoin`).
4. Subcollections `/rooms/{roomId}/news/{articleId}`, `/rooms/{roomId}/laws/{lawId}`, and `/rooms/{roomId}/invites/{inviteCode}` validate parent room membership via `get()` on `/rooms/{roomId}` (Master Gate) and enforce strict key allowlists (`hasAll` + `hasOnly`) and string size limits.
5. Invites at `/rooms/{roomId}/invites/{inviteCode}` forbid blanket `list` by non-members, allow targeted `get` of pending invites by verified signed-in users, and enforce terminal state locking once `status` transitions to `accepted` or `revoked`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1` or `/rooms/room1`.
2. Reading `/users/otherUser` while signed in as `u1` (PII isolation).
3. Listing `/users` collection (no blanket list).
4. Creating `/users/u1` with spoofed `uid: "admin"` or extra shadow field `isAdmin: true`.
5. Creating `/rooms/bad..id!` with invalid path characters (`isValidId` guard).
6. Creating `/rooms/room1` with `hostUid != request.auth.uid` (identity spoofing).
7. Creating `/rooms/room1` with client-forged `createdAt` (`!= request.time`).
8. Updating `/rooms/room1` to mutate immutable `hostUid` or `createdAt`.
9. Updating `/rooms/room1` with oversized `title` (`> 120` chars) or `memberUids.size() > 25`.
10. Creating `/rooms/room1/news/n1` by a non-member user (`!(request.auth.uid in room.data.memberUids)`).
11. Updating a `revoked` or `accepted` invite `/rooms/room1/invites/SG-101` (terminal state lock).
12. Listing `/rooms/room1/invites` as an outsider who is not a room member.
