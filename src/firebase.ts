import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const configuredDatabaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  '(default)';
export const db = getFirestore(app, configuredDatabaseId);
export const auth = getAuth(app);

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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export type CrueltyLevel = 'LEVE' | 'MORDAZ' | 'DEVASTADOR';

export interface ConsultationRecord {
  id: string;
  sessionId: string;
  name: string;
  question: string;
  cruelty: CrueltyLevel;
  headline: string;
  verdict: string;
  shortSummary: string;
  regCode: string;
  timestampDisplay: string;
  createdAtMs: number;
}

const SESSION_ID_REGEX = /^[A-Za-z0-9_\-]{8,40}$/;

/**
 * Normaliza un código anónimo de sesión para cumplir estrictamente con `^[A-Za-z0-9_\-]{8,40}$`.
 */
export function normalizeSessionId(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_\-]/g, '')
    .slice(0, 40);
}

export function isValidSessionId(raw: string): boolean {
  const normalized = normalizeSessionId(raw);
  return SESSION_ID_REGEX.test(normalized);
}

/**
 * Genera un código anónimo de terminal criptográficamente aleatorio (sin datos personales ni correos).
 * Ejemplo: ORAC-7F3A-9K2B-4M8Q
 */
export function generateAnonymousSessionId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let chars = '';
  for (let i = 0; i < bytes.length; i++) {
    chars += alphabet[bytes[i] % alphabet.length];
  }
  return `ORAC-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

export function getOrCreateLocalSessionId(): string {
  const stored = localStorage.getItem('oraculo_session_id') || '';
  if (isValidSessionId(stored)) {
    return normalizeSessionId(stored);
  }
  const fresh = generateAnonymousSessionId();
  localStorage.setItem('oraculo_session_id', fresh);
  return fresh;
}

/**
 * Genera una marca de tiempo cyberpunk estilo [2084.11.04 - 03:41]
 */
export function generateCyberTimestamp(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const mins = String(now.getMinutes()).padStart(2, '0');
  return `2084.${month}.${day} - ${hours}:${mins}`;
}

/**
 * Genera un código de registro estilo 0842-A
 */
export function generateRegCode(countOffset = 0): string {
  const baseNum = 840 + ((Math.floor(Date.now() / 1000) + countOffset) % 159);
  const letters = ['A', 'B', 'C', 'X', 'Z', 'K'];
  const letter = letters[Math.floor(Math.random() * letters.length)];
  return `${String(baseNum).padStart(4, '0')}-${letter}`;
}

export async function saveConsultationToFirestore(
  input: Omit<ConsultationRecord, 'id'>
): Promise<ConsultationRecord> {
  const cleanSessionId = normalizeSessionId(input.sessionId);
  if (!isValidSessionId(cleanSessionId)) {
    throw new Error('Código de sesión inválido para guardar en Firestore.');
  }

  const consultationId = `reg_${Date.now()}_${Math.random()
    .toString(36)
    .substring(2, 7)}`;
  const path = `sessions/${cleanSessionId}/consultations/${consultationId}`;

  const payload = {
    sessionId: cleanSessionId,
    name: input.name.trim().slice(0, 80) || 'ANÓNIMO',
    question: input.question.trim().slice(0, 250),
    cruelty: input.cruelty,
    headline: input.headline.trim().slice(0, 120),
    verdict: input.verdict.trim().slice(0, 600),
    shortSummary: input.shortSummary.trim().slice(0, 160),
    regCode: input.regCode.trim().slice(0, 16),
    timestampDisplay: input.timestampDisplay.trim().slice(0, 32),
    createdAtMs: input.createdAtMs,
  };

  try {
    await setDoc(
      doc(db, 'sessions', cleanSessionId, 'consultations', consultationId),
      payload
    );
    return {
      id: consultationId,
      ...payload,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchConsultationsBySession(
  sessionId: string
): Promise<ConsultationRecord[]> {
  const cleanSessionId = normalizeSessionId(sessionId);
  if (!isValidSessionId(cleanSessionId)) {
    return [];
  }
  const path = `sessions/${cleanSessionId}/consultations`;

  try {
    const q = query(
      collection(db, 'sessions', cleanSessionId, 'consultations'),
      where('sessionId', '==', cleanSessionId)
    );
    const snap = await getDocs(q);
    const records: ConsultationRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Omit<ConsultationRecord, 'id'>;
      records.push({
        id: docSnap.id,
        ...data,
      });
    });
    records.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function clearConsultationsBySession(
  sessionId: string
): Promise<void> {
  const cleanSessionId = normalizeSessionId(sessionId);
  if (!isValidSessionId(cleanSessionId)) {
    return;
  }
  const path = `sessions/${cleanSessionId}/consultations`;

  try {
    const q = query(
      collection(db, 'sessions', cleanSessionId, 'consultations'),
      where('sessionId', '==', cleanSessionId)
    );
    const snap = await getDocs(q);
    const deletions: Promise<void>[] = [];
    snap.forEach((docSnap) => {
      deletions.push(
        deleteDoc(
          doc(db, 'sessions', cleanSessionId, 'consultations', docSnap.id)
        )
      );
    });
    await Promise.all(deletions);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
