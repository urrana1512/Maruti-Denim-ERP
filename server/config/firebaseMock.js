
const firestoreWrapper = require('./firebase');
const crypto = require('crypto');

class FirebaseMongooseMock {
  constructor(collectionName, schemaMethods = {}) {
    this.collectionName = collectionName;
    this.schemaMethods = schemaMethods;
  }

  _wrapDoc(data) {
    if (!data) return null;
    const doc = { ...data };

    // Attach schema methods (like matchPassword)
    for (const [key, fn] of Object.entries(this.schemaMethods)) {
      doc[key] = fn.bind(doc);
    }

    doc.save = async () => {
      if (doc.password && !doc.password.startsWith('$2a$') && !doc.password.startsWith('$2b$')) {
        const bcrypt = require('bcryptjs');
        const salt = await bcrypt.genSalt(10);
        doc.password = await bcrypt.hash(doc.password, salt);
      }

      // Clean functions out of data before sending to Firestore
      const plainData = {};
      for (const [key, value] of Object.entries(doc)) {
        if (typeof value !== 'function') {
          plainData[key] = value;
        }
      }

      await firestoreWrapper.setDoc(this.collectionName, doc._id || doc.id, plainData, false);
      return doc;
    };

    // Mock select, populate, sort, limit for chainability
    doc.select = function() { return this; };
    doc.populate = function() { return this; };
    doc.sort = function() { return this; };
    doc.limit = function() { return this; };

    return doc;
  }

  _createQueryPromise(execFn) {
    let promise = null;
    const getPromise = () => {
      if (!promise) promise = execFn();
      return promise;
    };

    const queryObj = {
      then: (onFulfilled, onRejected) => getPromise().then(onFulfilled, onRejected),
      catch: (onRejected) => getPromise().catch(onRejected),
      finally: (onFinally) => getPromise().finally(onFinally),
      select: () => queryObj,
      populate: () => queryObj,
      sort: () => queryObj,
      limit: () => queryObj,
      exec: () => getPromise()
    };
    return queryObj;
  }

  findOne(query) {
    return this._createQueryPromise(async () => {
      const filters = { ...query };
      const docs = await firestoreWrapper.getCollection(this.collectionName, filters);
      if (docs.length > 0) return this._wrapDoc(docs[0]);
      return null;
    });
  }

  findById(id) {
    return this.findOne({ _id: id });
  }

  find(query) {
    return this._createQueryPromise(async () => {
      const filters = query || {};
      const docs = await firestoreWrapper.getCollection(this.collectionName, filters);
      return docs.map(d => this._wrapDoc(d));
    });
  }

  countDocuments(query) {
    return this._createQueryPromise(async () => {
      const filters = query || {};
      const docs = await firestoreWrapper.getCollection(this.collectionName, filters);
      return docs.length;
    });
  }

  async create(data) {
    const id = data._id || data.id || crypto.randomUUID();
    const docToSave = { ...data, _id: id, id: id, createdAt: new Date().toISOString() };

    // Mimic Mongoose pre-save hook for passwords
    if (docToSave.password && !docToSave.password.startsWith('$2a$') && !docToSave.password.startsWith('$2b$')) {
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      docToSave.password = await bcrypt.hash(docToSave.password, salt);
    }

    // Clean functions
    const plainData = {};
    for (const [key, value] of Object.entries(docToSave)) {
      if (typeof value !== 'function') plainData[key] = value;
    }

    const saved = await firestoreWrapper.setDoc(this.collectionName, id, plainData, false);
    return this._wrapDoc(saved);
  }

  async deleteOne(query) {
    const doc = await this.findOne(query);
    if (doc) {
      await firestoreWrapper.deleteDoc(this.collectionName, doc._id);
    }
  }

  async deleteMany(query) {
    const docs = await this.find(query);
    for (const doc of docs) {
      await firestoreWrapper.deleteDoc(this.collectionName, doc._id);
    }
  }
}

module.exports = FirebaseMongooseMock;
