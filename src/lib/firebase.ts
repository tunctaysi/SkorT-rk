import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

/* CRITICAL: Always pass firestoreDatabaseId explicitly for named Enterprise DB */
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

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFromFirebase(): Promise<void> {
  await signOut(auth);
}

export function getFirebaseAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return host
        ? `Bu alan adı (${host}) Firebase yetkili alan adları listesinde ekli değil. Firebase Console > Authentication > Settings > Authorized domains bölümünden ekleyin.`
        : 'Bu alan adı Firebase yetkili alan adları listesinde ekli değil.';
    case 'auth/popup-blocked':
      return 'Tarayıcınız açılır pencereyi engelledi. Lütfen pop-up izni verin ve tekrar deneyin.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google giriş penceresi kapatıldı. Tekrar deneyebilirsiniz.';
    case 'auth/operation-not-allowed':
      return 'Google ile giriş bu Firebase projesinde etkin değil. Firebase Console üzerinden Google sağlayıcısını açın.';
    case 'auth/network-request-failed':
      return 'Bağlantı hatası oluştu. İnternet bağlantınızı kontrol edip tekrar deneyin.';
    case 'auth/invalid-api-key':
      return 'Firebase API anahtarı geçersiz veya bu alan adı için kısıtlanmış.';
    default:
      return code
        ? `Google ile giriş tamamlanamadı (${code}). Lütfen tekrar deneyin.`
        : 'Google ile giriş iptal edildi veya tamamlanamadı. Lütfen tekrar deneyin.';
  }
}

let connectionCheckStarted = false;

export async function testConnection(): Promise<void> {
  if (connectionCheckStarted) return;
  connectionCheckStarted = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
