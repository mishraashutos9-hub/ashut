import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  getDocFromServer,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { UserRole } from '../types/crm';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

export interface PersistedUserProfile {
  uid: string;
  email: string;
  displayName: string;
  selectedRole: UserRole;
  selectedExecutiveId: string;
}

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const VALID_ROLES: UserRole[] = [
  'Sales Executive',
  'Showroom Manager',
  'Customer Relations',
  'Admin',
];

function sanitizeUserProfileInput(input: PersistedUserProfile): PersistedUserProfile {
  const safeUid = input.uid.slice(0, 128);
  if (!ID_PATTERN.test(safeUid)) {
    throw new Error('Invalid user UID format.');
  }
  const safeExec = input.selectedExecutiveId.slice(0, 64);
  if (!ID_PATTERN.test(safeExec)) {
    throw new Error('Invalid executive ID format.');
  }
  const safeRole = VALID_ROLES.includes(input.selectedRole)
    ? input.selectedRole
    : 'Sales Executive';
  return {
    uid: safeUid,
    email: input.email.trim().slice(0, 160),
    displayName: (input.displayName.trim() || 'Showroom Operator').slice(0, 80),
    selectedRole: safeRole,
    selectedExecutiveId: safeExec,
  };
}

export async function loadUserProfile(uid: string): Promise<PersistedUserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      email: String(data.email ?? ''),
      displayName: String(data.displayName ?? 'Showroom Operator'),
      selectedRole: VALID_ROLES.includes(data.selectedRole)
        ? data.selectedRole
        : 'Sales Executive',
      selectedExecutiveId: String(data.selectedExecutiveId ?? 'exec_1'),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(profile: PersistedUserProfile): Promise<void> {
  const clean = sanitizeUserProfileInput(profile);
  const path = `users/${clean.uid}`;
  try {
    const ref = doc(db, 'users', clean.uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: clean.displayName,
        selectedRole: clean.selectedRole,
        selectedExecutiveId: clean.selectedExecutiveId,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
