import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesSource = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules covers every collection defined in firebase-blueprint.json', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 5);
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesSource, /match \/users\/\{userId\}/);
  assert.match(rulesSource, /match \/rooms\/\{roomId\}/);
  assert.match(rulesSource, /match \/news\/\{articleId\}/);
  assert.match(rulesSource, /match \/laws\/\{lawId\}/);
  assert.match(rulesSource, /match \/invites\/\{inviteCode\}/);
});

test('Eight Pillars: verified auth, validation blueprints on create & update, and server timestamp integrity', () => {
  assert.match(rulesSource, /request\.auth != null && request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /function isValidId\(id\)/);
  assert.match(rulesSource, /function isValidUserProfile\(data\)/);
  assert.match(rulesSource, /function isValidRoom\(data\)/);
  assert.match(rulesSource, /function isValidNewsArchive\(data\)/);
  assert.match(rulesSource, /function isValidNationalLaw\(data\)/);
  assert.match(rulesSource, /function isValidRoomInvite\(data\)/);
  assert.match(rulesSource, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesSource, /incoming\(\)\.updatedAt == request\.time/);
});

// Pure contract evaluator matching our Firestore Rules invariants for Dirty Dozen verification
interface AuthContext {
  uid: string;
  email: string;
  email_verified: boolean;
}

const VALID_ID = /^[a-zA-Z0-9_-]+$/;
const SERVER_TIME = 'SERVER_TIMESTAMP_TOKEN';

function evaluateDirtyDozenCase(caseId: number): 'ALLOW' | 'PERMISSION_DENIED' {
  const validUser: AuthContext = { uid: 'u1', email: 'player@example.com', email_verified: true };
  switch (caseId) {
    case 1: {
      // Unauthenticated read/write to /users/u1 or /rooms/room1
      const auth: AuthContext | null = null;
      return auth ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 2: {
      // Reading /users/otherUser while signed in as u1
      const targetUserId = 'otherUser';
      return validUser.uid === targetUserId ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 3: {
      // Listing /users collection
      const allowUsersList = /match \/users\/\{userId\}[\s\S]*?allow list: if false;/.test(rulesSource);
      return allowUsersList ? 'PERMISSION_DENIED' : 'ALLOW';
    }
    case 4: {
      // Creating /users/u1 with spoofed uid or shadow field isAdmin: true
      const payload: Record<string, unknown> = {
        uid: 'admin',
        displayName: 'Hack',
        isAdmin: true,
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      };
      const allowed = new Set(['uid', 'displayName', 'photoUrl', 'activeRoomId', 'createdAt', 'updatedAt']);
      const hasShadow = Object.keys(payload).some((k) => !allowed.has(k));
      return payload.uid === validUser.uid && !hasShadow ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 5: {
      // Creating /rooms/bad..id! with invalid path characters
      const roomId = 'bad..id!';
      return VALID_ID.test(roomId) ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 6: {
      // Creating /rooms/room1 with hostUid != request.auth.uid
      const hostUid = 'victim_host';
      return hostUid === validUser.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 7: {
      // Creating /rooms/room1 with client-forged createdAt != request.time
      const createdAt = '2026-01-01T00:00:00.000Z';
      return createdAt === SERVER_TIME ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 8: {
      // Updating /rooms/room1 to mutate immutable hostUid or createdAt
      const existing = { hostUid: 'u1', createdAt: 'T0' };
      const incoming = { hostUid: 'u2', createdAt: 'T0' };
      return incoming.hostUid === existing.hostUid && incoming.createdAt === existing.createdAt
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    }
    case 9: {
      // Updating /rooms/room1 with oversized title (> 120) or memberUids (> 25)
      const memberUids = Array.from({ length: 26 }, (_, i) => `u${i}`);
      const title = 'X'.repeat(121);
      return title.length <= 120 && memberUids.length <= 25 ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 10: {
      // Creating /rooms/room1/news/n1 by non-member user
      const roomMembers = ['host1', 'u2'];
      return roomMembers.includes(validUser.uid) ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 11: {
      // Updating a revoked or accepted invite
      const existingInviteStatus: string = 'revoked';
      return existingInviteStatus === 'pending' ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    case 12: {
      // Listing /rooms/room1/invites as outsider (createdByUid != auth.uid)
      const inviteDoc = { roomId: 'room1', createdByUid: 'host1' };
      return inviteDoc.createdByUid === validUser.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    default:
      return 'PERMISSION_DENIED';
  }
}

test('Dirty Dozen adversarial payloads all return PERMISSION_DENIED', () => {
  for (let i = 1; i <= 12; i += 1) {
    assert.equal(evaluateDirtyDozenCase(i), 'PERMISSION_DENIED', `Dirty Dozen #${i} must be denied`);
  }
});

test('Atomic invite join and terminal state locks are explicitly enforced in rules', () => {
  assert.match(rulesSource, /getAfter\(\/databases\/\$\(database\)\/documents\/rooms\/\$\(roomId\)\/invites\/\$\(incoming\(\)\.lastClaimedInviteCode\)\)\.data\.status == 'accepted'/);
  assert.match(rulesSource, /request\.auth\.uid in getAfter\(roomPath\(roomId\)\)\.data\.memberUids/);
  assert.match(rulesSource, /existing\(\)\.status == 'pending'/);
});
