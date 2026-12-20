import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);

let localSessionToken: string | null = null;
let localSessionPromise: Promise<string> | null = null;
let passcodeRequiredCache: boolean | null = null;

export interface AuthModeInfo {
  mode: 'local';
  requiresPasscode: boolean;
}

export async function getAuthMode(): Promise<AuthModeInfo> {
  const resp = await fetch('/api/auth/mode');
  if (!resp.ok) {
    throw new Error('Gagal memeriksa mode akses server.');
  }
  const data = (await resp.json()) as AuthModeInfo;
  passcodeRequiredCache = Boolean(data.requiresPasscode);
  return data;
}

export function hasActiveSession(): boolean {
  return Boolean(localSessionToken || auth.currentUser);
}

export function clearLocalSession(): void {
  localSessionToken = null;
  localSessionPromise = null;
}

export async function ensureLocalSession(passcode?: string): Promise<string> {
  if (localSessionToken && !passcode) {
    return localSessionToken;
  }
  if (!passcode && localSessionPromise) {
    return localSessionPromise;
  }

  const run = async (): Promise<string> => {
    const resp = await fetch('/api/auth/local-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(passcode ? { passcode } : {}),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      token?: string;
      error?: string;
    };
    if (!resp.ok || !json.token) {
      throw new Error(json.error || 'Gagal memulai sesi ruang kerja.');
    }
    localSessionToken = json.token;
    return json.token;
  };

  if (passcode) {
    return run();
  }

  localSessionPromise = run().finally(() => {
    localSessionPromise = null;
  });
  return localSessionPromise;
}

export const logOut = async (): Promise<void> => {
  clearLocalSession();
  if (auth.currentUser) {
    await signOut(auth);
  }
};

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  let token = localSessionToken;

  if (!token) {
    await auth.authStateReady();
    if (auth.currentUser) {
      token = await auth.currentUser.getIdToken();
    } else if (passcodeRequiredCache !== true) {
      token = await ensureLocalSession();
    } else {
      throw new Error('Silakan masukkan kode akses terlebih dahulu.');
    }
  }

  const buildHeaders = (bearer: string): Headers => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${bearer}`);
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return headers;
  };

  const resp = await fetch(input, { ...init, headers: buildHeaders(token) });

  // Transparently renew local session once if server restarted with a fresh signing secret
  if (resp.status === 401 && token.startsWith('local.') && passcodeRequiredCache !== true) {
    if (localSessionToken === token) {
      clearLocalSession();
    }
    const renewed = await ensureLocalSession();
    return fetch(input, { ...init, headers: buildHeaders(renewed) });
  }

  return resp;
}

