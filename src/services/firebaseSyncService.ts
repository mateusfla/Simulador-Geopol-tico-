import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  GovernmentIndex,
  InstitutionalSeat,
  MacroIndicator,
  NationalLawRecord,
  NewsArticle,
  PlayerInvite,
  PresidentialState,
} from '../types/simulation';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebaseClient';

export interface CloudUserSession {
  uid: string;
  displayName: string;
  email: string | null;
  emailVerified: boolean;
  photoUrl: string | null;
}

export interface RoomStateSnapshot {
  seats: InstitutionalSeat[];
  invites: PlayerInvite[];
  indices: GovernmentIndex[];
  indicators: MacroIndicator[];
  presidentialState: PresidentialState;
  latestNews: NewsArticle[];
}

export interface CloudRoomRecord {
  roomId: string;
  title: string;
  hostUid: string;
  hostName: string;
  countryName: string;
  cycleLabel: string;
  memberUids: string[];
  stateSnapshot: RoomStateSnapshot;
}

function mapFirebaseUser(user: User | null): CloudUserSession | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Comandante',
    email: user.email,
    emailVerified: user.emailVerified,
    photoUrl: user.photoURL,
  };
}

export function subscribeFirebaseAuth(
  callback: (session: CloudUserSession | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback(mapFirebaseUser(user));
  });
}

export async function signInWithGoogleFirebase(): Promise<CloudUserSession | null> {
  const result = await signInWithPopup(auth, googleProvider);
  const session = mapFirebaseUser(result.user);
  if (!session) return null;

  const userPath = `users/${session.uid}`;
  const userRef = doc(db, 'users', session.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid: session.uid,
        displayName: session.displayName.slice(0, 80),
        ...(session.photoUrl ? { photoUrl: session.photoUrl.slice(0, 500) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName: session.displayName.slice(0, 80),
        ...(session.photoUrl ? { photoUrl: session.photoUrl.slice(0, 500) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
  return session;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function buildRoomId(seed?: string): string {
  const clean = (seed || 'brasil')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10) || 'brasil';
  const suffix = Math.random().toString(36).slice(2, 8);
  return `sala-${clean}-${suffix}`;
}

export async function createOrSyncOnlineRoom(params: {
  roomId: string;
  title: string;
  countryName: string;
  cycleLabel: string;
  snapshot: RoomStateSnapshot;
}): Promise<CloudRoomRecord | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const roomPath = `rooms/${params.roomId}`;
  const roomRef = doc(db, 'rooms', params.roomId);
  try {
    const existingSnap = await getDoc(roomRef);
    if (!existingSnap.exists()) {
      const payload = {
        roomId: params.roomId,
        title: params.title.slice(0, 120),
        hostUid: user.uid,
        hostName: (user.displayName || 'Anfitrião').slice(0, 80),
        countryName: params.countryName.slice(0, 60),
        cycleLabel: params.cycleLabel.slice(0, 60),
        memberUids: [user.uid],
        stateSnapshot: sanitizeForFirestore(params.snapshot),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(roomRef, payload);
      await updateDoc(doc(db, 'users', user.uid), {
        activeRoomId: params.roomId,
        updatedAt: serverTimestamp(),
      });
      return {
        roomId: params.roomId,
        title: payload.title,
        hostUid: user.uid,
        hostName: payload.hostName,
        countryName: payload.countryName,
        cycleLabel: payload.cycleLabel,
        memberUids: [user.uid],
        stateSnapshot: params.snapshot,
      };
    }

    const existingData = existingSnap.data() as CloudRoomRecord;
    await updateDoc(roomRef, {
      title: params.title.slice(0, 120),
      countryName: params.countryName.slice(0, 60),
      cycleLabel: params.cycleLabel.slice(0, 60),
      memberUids: existingData.memberUids.includes(user.uid)
        ? existingData.memberUids
        : [...existingData.memberUids.slice(0, 24), user.uid],
      stateSnapshot: sanitizeForFirestore(params.snapshot),
      updatedAt: serverTimestamp(),
    });
    return {
      ...existingData,
      cycleLabel: params.cycleLabel,
      stateSnapshot: params.snapshot,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, roomPath);
  }
}

export async function publishRoomInviteToCloud(params: {
  roomId: string;
  invite: PlayerInvite;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const invitePath = `rooms/${params.roomId}/invites/${params.invite.code}`;
  try {
    await setDoc(doc(db, 'rooms', params.roomId, 'invites', params.invite.code), {
      code: params.invite.code,
      roomId: params.roomId,
      seatId: params.invite.seatId,
      officeTitle: params.invite.officeTitle.slice(0, 120),
      inviteeName: params.invite.inviteeName.slice(0, 80),
      status: 'pending',
      createdByUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, invitePath);
  }
}

export async function fetchPendingCloudInvite(params: {
  roomId: string;
  code: string;
}): Promise<{
  code: string;
  roomId: string;
  seatId: string;
  officeTitle: string;
  inviteeName: string;
  status: 'pending' | 'accepted' | 'revoked';
} | null> {
  if (!auth.currentUser) return null;
  const invitePath = `rooms/${params.roomId}/invites/${params.code}`;
  try {
    const snap = await getDoc(doc(db, 'rooms', params.roomId, 'invites', params.code));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      code: string;
      roomId: string;
      seatId: string;
      officeTitle: string;
      inviteeName: string;
      status: 'pending' | 'accepted' | 'revoked';
    };
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, invitePath);
  }
}

export async function acceptCloudInviteAtomic(params: {
  roomId: string;
  code: string;
  playerName: string;
}): Promise<{ ok: boolean; room?: CloudRoomRecord; error?: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, error: 'Conecte sua conta Google para confirmar entrada na sala online.' };
  }
  const roomPath = `rooms/${params.roomId}`;
  const invitePath = `rooms/${params.roomId}/invites/${params.code}`;
  try {
    const [roomSnap, inviteSnap] = await Promise.all([
      getDoc(doc(db, 'rooms', params.roomId)),
      getDoc(doc(db, 'rooms', params.roomId, 'invites', params.code)),
    ]);
    if (!roomSnap.exists() || !inviteSnap.exists()) {
      return { ok: false, error: 'Sala ou convite não encontrado na nuvem.' };
    }
    const roomData = roomSnap.data() as CloudRoomRecord;
    const inviteData = inviteSnap.data() as {
      seatId: string;
      status: string;
      inviteeName: string;
    };
    if (inviteData.status !== 'pending') {
      return { ok: false, error: 'Este convite já foi utilizado ou revogado.' };
    }

    const nextMembers = roomData.memberUids.includes(user.uid)
      ? roomData.memberUids
      : [...roomData.memberUids.slice(0, 24), user.uid];

    const updatedSeats = roomData.stateSnapshot.seats.map((seat) =>
      seat.id === inviteData.seatId
        ? {
            ...seat,
            controllerType: 'human' as const,
            holderName: params.playerName.trim() || inviteData.inviteeName,
            holderHandle: user.email || undefined,
            updatedAtLabel: 'Conectado via sala online',
          }
        : seat
    );

    const updatedInvites = (roomData.stateSnapshot.invites ?? []).map((inv) =>
      inv.code === params.code ? { ...inv, status: 'accepted' as const } : inv
    );

    const nextSnapshot: RoomStateSnapshot = {
      ...roomData.stateSnapshot,
      seats: updatedSeats,
      invites: updatedInvites,
    };

    const batch = writeBatch(db);
    batch.update(doc(db, 'rooms', params.roomId, 'invites', params.code), {
      status: 'accepted',
      claimedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'rooms', params.roomId), {
      memberUids: nextMembers,
      stateSnapshot: sanitizeForFirestore(nextSnapshot),
      lastClaimedInviteCode: params.code,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', user.uid), {
      activeRoomId: params.roomId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      ok: true,
      room: {
        ...roomData,
        memberUids: nextMembers,
        stateSnapshot: nextSnapshot,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${roomPath} & ${invitePath}`);
  }
}

export async function syncNewsRecordToCloud(roomId: string, article: NewsArticle): Promise<void> {
  const user = auth.currentUser;
  if (!user || !roomId) return;
  const safeId = article.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const newsPath = `rooms/${roomId}/news/${safeId}`;
  try {
    await setDoc(doc(db, 'rooms', roomId, 'news', safeId), {
      id: safeId,
      roomId,
      authorUid: user.uid,
      referenceCode: (article.referenceCode || 'ARQ-001').slice(0, 24),
      storyArc: (article.storyArc || 'Histórico da República').slice(0, 100),
      title: article.title.slice(0, 220),
      category: article.category,
      publishedLabel: article.publishedLabel.slice(0, 80),
      sourceDesk: article.sourceDesk.slice(0, 100),
      summary: article.summary.slice(0, 600),
      body: article.body.slice(0, 6000),
      ...(article.subheadline ? { subheadline: article.subheadline.slice(0, 260) } : {}),
      ...(typeof article.chapterNumber === 'number'
        ? { chapterNumber: Math.max(1, Math.min(999, Math.round(article.chapterNumber))) }
        : {}),
      ...(article.paragraphs && article.paragraphs.length > 0
        ? { paragraphs: article.paragraphs.slice(0, 10).map((p) => p.slice(0, 1200)) }
        : {}),
      ...(article.citedReferences && article.citedReferences.length > 0
        ? { citedReferences: article.citedReferences.slice(0, 10) }
        : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, newsPath);
  }
}

export async function syncNationalLawToCloud(roomId: string, law: NationalLawRecord): Promise<void> {
  const user = auth.currentUser;
  if (!user || !roomId) return;
  const safeId = law.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const lawPath = `rooms/${roomId}/laws/${safeId}`;
  try {
    await setDoc(doc(db, 'rooms', roomId, 'laws', safeId), {
      id: safeId,
      roomId,
      code: law.code.slice(0, 40),
      title: law.title.slice(0, 180),
      status: law.status,
      progressPercent: Math.max(0, Math.min(100, law.progressPercent)),
      category: law.category.slice(0, 60),
      summary: law.summary.slice(0, 800),
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lawPath);
  }
}

export async function loadUserActiveRooms(): Promise<CloudRoomRecord[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const roomsPath = 'rooms';
  try {
    const q = query(
      collection(db, roomsPath),
      where('memberUids', 'array-contains', user.uid)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudRoomRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, roomsPath);
  }
}

export function subscribeToCloudRoom(
  roomId: string,
  onUpdate: (room: CloudRoomRecord) => void
): Unsubscribe {
  const roomPath = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as CloudRoomRecord);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, roomPath);
    }
  );
}

function sanitizeForFirestore<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}
