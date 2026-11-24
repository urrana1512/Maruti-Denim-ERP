const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { getFirestore } = require('firebase-admin/firestore');
const { encryptData, decryptData } = require('../utils/encryption');

let rtdb = null;
let firestoreDb = null;
let dbMode = 'rtdb'; // 'rtdb', 'firestore', or 'memory'
let isRealFirebase = false;

try {
  let credential = null;
  const databaseURL = process.env.FIREBASE_DATABASE_URL || "https://maruti-denim-default-rtdb.asia-southeast1.firebasedatabase.app";

  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    credential = cert(serviceAccount);
  } else if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    credential = cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    });
  }

  if (credential) {
    if (getApps().length === 0) {
      initializeApp({
        credential,
        databaseURL
      });
    }

    try {
      rtdb = getDatabase();
      dbMode = 'rtdb';
      isRealFirebase = true;
      console.log('[Firebase] Admin SDK initialized with Realtime DB:', databaseURL);
    } catch (rtdbErr) {
      console.warn('[Firebase] Realtime DB init notice:', rtdbErr.message);
      try {
        firestoreDb = getFirestore();
        dbMode = 'firestore';
        isRealFirebase = true;
        console.log('[Firebase] Admin SDK initialized with Cloud Firestore.');
      } catch (fsErr) {
        console.warn('[Firebase] Firestore init notice:', fsErr.message);
      }
    }
  } else {
    console.warn('[Firebase] Credentials not detected in environment. Initializing Local Memory Store.');
  }
} catch (err) {
  console.warn('[Firebase] Initialization notice:', err.message);
}

// In-Memory Fallback Store if live Firebase credentials not set
const memoryStore = {};

function getDocPath(collectionPath, docId) {
  return `${collectionPath}/${docId}`;
}

const firestoreWrapper = {
  isRealFirebase: () => isRealFirebase,
  getDbMode: () => dbMode,

  /**
   * Write Document with AES-256 Field Encryption
   */
  setDoc: async (collectionPath, docId, data, merge = true) => {
    if (isRealFirebase && dbMode === 'rtdb' && rtdb) {
      const ref = rtdb.ref(`${collectionPath}/${docId}`);
      let payload = { ...data, id: docId, _id: docId };
      if (merge) {
        const snap = await ref.once('value');
        const existing = snap.exists() ? snap.val() : {};
        payload = { ...existing, ...payload };
      }
      const encryptedPayload = encryptData(payload);
      await ref.set(encryptedPayload);
      return payload;
    } else if (isRealFirebase && dbMode === 'firestore' && firestoreDb) {
      const ref = firestoreDb.collection(collectionPath).doc(docId);
      const encryptedPayload = encryptData(data);
      await ref.set(encryptedPayload, { merge });
      return { id: docId, ...data };
    } else {
      const path = getDocPath(collectionPath, docId);
      const existing = memoryStore[path] || {};
      const updated = merge ? { ...existing, ...data, id: docId, _id: docId } : { ...data, id: docId, _id: docId };
      memoryStore[path] = updated;
      return updated;
    }
  },

  /**
   * Get Single Document
   */