import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { SectionCode, UserProfile, UserRole } from '../types/academic';

const BOOTSTRAPPED_ADMIN_EMAIL = 'ssantoshy51@gmail.com';
const VALID_SECTIONS: SectionCode[] = ['A', 'B', 'C'];

function sanitizeName(raw: string | null | undefined, email: string | null | undefined): string {
  const candidate = (raw || email?.split('@')[0] || 'SmartEdu User').trim();
  return candidate.slice(0, 120) || 'SmartEdu User';
}

function normalizeSections(sections: unknown): SectionCode[] {
  if (!Array.isArray(sections)) return ['A'];
  const filtered = sections.filter((s): s is SectionCode =>
    VALID_SECTIONS.includes(s as SectionCode)
  );
  return filtered.slice(0, 3);
}

export async function getOrProvisionUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap && snap.exists()) {
    const data = snap.data();
    return {
      uid: String(data.uid || user.uid),
      name: String(data.name || sanitizeName(user.displayName, user.email)),
      email: String(data.email || user.email || ''),
      role: data.role === 'admin' ? 'admin' : 'faculty',
      assignedSections: normalizeSections(data.assignedSections),
      branch: 'CSE',
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }

  if (!user.emailVerified) {
    throw new Error(
      'Your account profile has not been provisioned yet and your email is not verified. Ask an administrator to create your profile or sign in with a verified Google account.'
    );
  }

  const email = (user.email || '').trim().slice(0, 254);
  if (!email) {
    throw new Error('Authenticated account does not have an email address.');
  }

  const isBootstrappedAdmin = email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
  const initialRole: UserRole = isBootstrappedAdmin ? 'admin' : 'faculty';
  const initialSections: SectionCode[] = isBootstrappedAdmin ? ['A', 'B', 'C'] : ['A', 'B'];
  const name = sanitizeName(user.displayName, email);

  const payload = {
    uid: user.uid,
    name,
    email,
    role: initialRole,
    assignedSections: initialSections,
    branch: 'CSE' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid: user.uid,
    name,
    email,
    role: initialRole,
    assignedSections: initialSections,
    branch: 'CSE',
  };
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snapshot = await getDocs(collection(db, path));
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        name: String(data.name || 'Unnamed User'),
        email: String(data.email || ''),
        role: data.role === 'admin' ? 'admin' : 'faculty',
        assignedSections: normalizeSections(data.assignedSections),
        branch: 'CSE',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToUsers(
  onUpdate: (users: UserProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: UserProfile[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          name: String(data.name || 'Unnamed User'),
          email: String(data.email || ''),
          role: data.role === 'admin' ? 'admin' : 'faculty',
          assignedSections: normalizeSections(data.assignedSections),
          branch: 'CSE',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function updateUserRoleAndSections(
  targetUid: string,
  updates: {
    name: string;
    role: UserRole;
    assignedSections: SectionCode[];
  }
): Promise<void> {
  const path = `users/${targetUid}`;
  const safeName = updates.name.trim().slice(0, 120);
  if (!safeName) {
    throw new Error('User display name cannot be empty.');
  }
  const safeSections = normalizeSections(updates.assignedSections);

  try {
    await updateDoc(doc(db, 'users', targetUid), {
      name: safeName,
      role: updates.role,
      assignedSections: safeSections,
      branch: 'CSE',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOwnProfileName(uid: string, name: string): Promise<void> {
  const path = `users/${uid}`;
  const safeName = name.trim().slice(0, 120);
  if (!safeName) {
    throw new Error('Display name cannot be empty.');
  }

  try {
    await updateDoc(doc(db, 'users', uid), {
      name: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
