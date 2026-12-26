import { initializeApp, getApps, getApp } from "firebase/app"
import {
  clearIndexedDbPersistence,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  type Firestore,
} from "firebase/firestore"

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp()

function createDb() {
  if (typeof window === "undefined") {
    return getFirestore(app)
  }

  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    })
  } catch {
    return getFirestore(app)
  }
}

let db: Firestore = createDb()
let cacheClearPromise: Promise<void> | null = null

export async function getDb() {
  while (cacheClearPromise) {
    await cacheClearPromise
  }
  return db
}

async function clearAndReinitialize() {
  const current = db

  try {
    await terminate(current)
  } catch {
    // Sign-out must not fail if Firestore is already terminated.
  }

  try {
    await clearIndexedDbPersistence(current)
  } catch {
    // Ignore expected errors such as failed-precondition when another tab holds IndexedDB.
  }

  try {
    db = createDb()
  } catch {
    // Keep sign-out from throwing if Firestore cannot be re-created.
  }
}

export async function clearFirestoreCache() {
  if (typeof window === "undefined") {
    return
  }

  if (cacheClearPromise) {
    return cacheClearPromise
  }

  cacheClearPromise = clearAndReinitialize()
  try {
    await cacheClearPromise
  } finally {
    cacheClearPromise = null
  }
}
