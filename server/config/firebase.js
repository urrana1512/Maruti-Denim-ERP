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
  getDoc: async (collectionPath, docId) => {
    if (isRealFirebase && dbMode === 'rtdb' && rtdb) {
      const ref = rtdb.ref(`${collectionPath}/${docId}`);
      const snap = await ref.once('value');
      if (!snap.exists()) return null;
      const rawData = snap.val();
      return decryptData({ _id: docId, id: docId, ...rawData });
    } else if (isRealFirebase && dbMode === 'firestore' && firestoreDb) {
      const snap = await firestoreDb.collection(collectionPath).doc(docId).get();
      if (!snap.exists) return null;
      return decryptData({ _id: snap.id, id: snap.id, ...snap.data() });
    } else {
      const path = getDocPath(collectionPath, docId);
      const item = memoryStore[path];
      if (!item) return null;
      return decryptData(item);
    }
  },

  /**
   * Query Collection
   */
  getCollection: async (collectionPath, filters = {}) => {
    if (isRealFirebase && dbMode === 'rtdb' && rtdb) {
      const ref = rtdb.ref(collectionPath);
      const snap = await ref.once('value');
      if (!snap.exists()) return [];
      const rawObj = snap.val() || {};
      const results = [];
      for (const [id, rawData] of Object.entries(rawObj)) {
        if (typeof rawData !== 'object' || rawData === null) continue;
        const decrypted = decryptData({ _id: id, id, ...rawData });
        let match = true;
        for (const [k, v] of Object.entries(filters)) {
          if (v !== undefined && v !== null && v !== 'ALL') {
            if (decrypted[k] !== v) {
              match = false;
              break;
            }
          }
        }
        if (match) results.push(decrypted);
      }
      return results;
    } else if (isRealFirebase && dbMode === 'firestore' && firestoreDb) {
      let query = firestoreDb.collection(collectionPath);
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null && value !== 'ALL') {
          query = query.where(key, '==', value);
        }
      }
      const snap = await query.get();
      return snap.docs.map(doc => decryptData({ _id: doc.id, id: doc.id, ...doc.data() }));
    } else {
      const results = [];
      const prefix = `${collectionPath}/`;
      for (const [path, data] of Object.entries(memoryStore)) {
        if (path.startsWith(prefix) && path.split('/').length === collectionPath.split('/').length + 1) {
          const decrypted = decryptData(data);
          let match = true;
          for (const [k, v] of Object.entries(filters)) {
            if (v !== undefined && v !== null && v !== 'ALL' && decrypted[k] !== v) {
              match = false;
              break;
            }
          }
          if (match) results.push(decrypted);
        }
      }
      return results;
    }
  },

  /**
   * Delete Document
   */
  deleteDoc: async (collectionPath, docId) => {
    if (isRealFirebase && dbMode === 'rtdb' && rtdb) {
      await rtdb.ref(`${collectionPath}/${docId}`).remove();
    } else if (isRealFirebase && dbMode === 'firestore' && firestoreDb) {
      await firestoreDb.collection(collectionPath).doc(docId).delete();
    } else {
      const path = getDocPath(collectionPath, docId);
      delete memoryStore[path];
    }
    return true;
  },

  /**
   * Get Subcollection path for Tenant Isolation
   */
  getTenantCollectionPath: (companyCode, subCollection) => {
    const code = (companyCode || 'maruti_nandan').toLowerCase().trim();
    return `companies/${code}/${subCollection}`;
  }
};

module.exports = firestoreWrapper;
