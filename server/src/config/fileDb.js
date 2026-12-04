/**
 * Local JSON-file database.
 *
 * MongoDB is switched off (see config/db.js). This module stands in for it and
 * implements just the part of the MongoDB driver API the app uses, so the
 * controllers and models work unchanged:
 *
 *   client.db(name).collection(name) →
 *     findOne, find().project().sort().toArray(), insertOne, updateOne,
 *     findOneAndUpdate, deleteOne, createIndex, bulkWrite(updateOne)
 *   Update operators: $set, $unset, $inc, $setOnInsert
 *   Filter operators: equality, $exists, $in, $ne, $regex
 *
 * Data is kept in memory and written to server/data/db.json after every change.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '../../data');
const DATA_FILE = process.env.FILE_DB_PATH || path.join(DATA_DIR, 'db.json');

// ─── ObjectId stand-in (24-char hex string) ──────────────────────────────────
class ObjectId {
  constructor(value) {
    this.value = value === undefined ? crypto.randomBytes(12).toString('hex') : String(value);
  }
  static isValid(value) {
    return /^[0-9a-fA-F]{24}$/.test(String(value ?? ''));
  }
  toString() { return this.value; }
  toJSON() { return this.value; }
  equals(other) { return this.value === String(other); }
}

const idToString = (v) => (v instanceof ObjectId ? v.value : v);
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

// ─── Filter matching ─────────────────────────────────────────────────────────
const getPath = (obj, dotted) => dotted.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

const matchValue = (actual, expected) => {
  const exp = idToString(expected);
  if (exp && typeof exp === 'object' && !Array.isArray(exp)) {
    return Object.entries(exp).every(([op, arg]) => {
      switch (op) {
        case '$exists': return (actual !== undefined) === Boolean(arg);
        case '$in': return arg.map(idToString).includes(idToString(actual));
        case '$ne': return idToString(actual) !== idToString(arg);
        case '$regex': return new RegExp(arg instanceof RegExp ? arg : String(arg)).test(String(actual ?? ''));
        default: throw new Error(`fileDb: unsupported filter operator ${op}`);
      }
    });
  }
  return idToString(actual) === exp;
};

const matches = (doc, filter = {}) =>
  Object.entries(filter).every(([key, expected]) => matchValue(getPath(doc, key), expected));

// ─── Update operators ────────────────────────────────────────────────────────
const setPath = (obj, dotted, value) => {
  const keys = dotted.split('.');
  let cur = obj;
  keys.slice(0, -1).forEach((k) => {
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  });
  cur[keys[keys.length - 1]] = value;
};

const unsetPath = (obj, dotted) => {
  const keys = dotted.split('.');
  let cur = obj;
  for (const k of keys.slice(0, -1)) {
    if (cur[k] == null) return;
    cur = cur[k];
  }
  delete cur[keys[keys.length - 1]];
};

const applyUpdate = (doc, update, isInsert) => {
  Object.keys(update).forEach((op) => {
    if (!['$set', '$unset', '$inc', '$setOnInsert'].includes(op)) {
      throw new Error(`fileDb: unsupported update operator ${op}`);
    }
  });
  Object.entries(update.$set || {}).forEach(([k, v]) => setPath(doc, k, clone(v)));
  Object.keys(update.$unset || {}).forEach((k) => unsetPath(doc, k));
  Object.entries(update.$inc || {}).forEach(([k, v]) => setPath(doc, k, (Number(getPath(doc, k)) || 0) + v));
  if (isInsert) Object.entries(update.$setOnInsert || {}).forEach(([k, v]) => setPath(doc, k, clone(v)));
};

// Document created by an upsert: equality fields from the filter, then the update
const buildUpsertDoc = (filter, update) => {
  const doc = {};
  Object.entries(filter).forEach(([k, v]) => {
    const val = idToString(v);
    if (!(val && typeof val === 'object')) setPath(doc, k, clone(val));
  });
  if (doc._id === undefined) doc._id = new ObjectId().toString();
  applyUpdate(doc, update, true);
  return doc;
};

// ─── Collection ──────────────────────────────────────────────────────────────
class Collection {
  constructor(store, dbName, name) {
    this.store = store;
    this.dbName = dbName;
    this.name = name;
  }

  get docs() {
    const db = (this.store.data[this.dbName] ||= {});
    return (db[this.name] ||= []);
  }

  async findOne(filter = {}, options = {}) {
    const doc = this.docs.find((d) => matches(d, filter));
    return doc ? this.project(clone(doc), options.projection) : null;
  }

  find(filter = {}) {
    const self = this;
    let rows = self.docs.filter((d) => matches(d, filter)).map(clone);
    const cursor = {
      project(spec) { rows = rows.map((r) => self.project(r, spec)); return cursor; },
      sort(spec) {
        const [[key, dir]] = Object.entries(spec);
        rows.sort((a, b) => {
          const x = getPath(a, key);
          const y = getPath(b, key);
          if (x === y) return 0;
          if (x === undefined) return 1;
          if (y === undefined) return -1;
          return (x > y ? 1 : -1) * dir;
        });
        return cursor;
      },
      async toArray() { return rows; },
    };
    return cursor;
  }

  project(doc, spec) {
    if (!spec) return doc;
    const out = { _id: doc._id };
    Object.keys(spec).forEach((k) => { if (spec[k] && doc[k] !== undefined) out[k] = doc[k]; });
    return out;
  }

  async insertOne(doc) {
    const stored = clone(doc);
    stored._id = idToString(doc._id) || new ObjectId().toString();
    this.docs.push(stored);
    this.store.save();
    return { acknowledged: true, insertedId: new ObjectId(stored._id) };
  }

  async updateOne(filter, update, options = {}) {
    const doc = this.docs.find((d) => matches(d, filter));
    if (doc) {
      applyUpdate(doc, update, false);
      this.store.save();
      return { matchedCount: 1, modifiedCount: 1, upsertedCount: 0 };
    }
    if (options.upsert) {
      const created = buildUpsertDoc(filter, update);
      this.docs.push(created);
      this.store.save();
      return { matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: created._id };
    }
    return { matchedCount: 0, modifiedCount: 0, upsertedCount: 0 };
  }

  async findOneAndUpdate(filter, update, options = {}) {
    let doc = this.docs.find((d) => matches(d, filter));
    let before = doc ? clone(doc) : null;
    if (doc) {
      applyUpdate(doc, update, false);
    } else if (options.upsert) {
      doc = buildUpsertDoc(filter, update);
      this.docs.push(doc);
    } else {
      return null;
    }
    this.store.save();
    return options.returnDocument === 'after' ? clone(doc) : before;
  }

  async deleteOne(filter) {
    const i = this.docs.findIndex((d) => matches(d, filter));
    if (i === -1) return { acknowledged: true, deletedCount: 0 };
    this.docs.splice(i, 1);
    this.store.save();
    return { acknowledged: true, deletedCount: 1 };
  }

  // Uniqueness is only a safety net for the seeded lists, so this is a no-op here
  async createIndex() { return 'ok'; }

  async bulkWrite(ops) {
    for (const op of ops) {
      if (!op.updateOne) throw new Error('fileDb: bulkWrite supports updateOne only');
      await this.updateOne(op.updateOne.filter, op.updateOne.update, { upsert: op.updateOne.upsert });
    }
    return { ok: 1 };
  }
}

// ─── Store + client facade ───────────────────────────────────────────────────
class FileStore {
  constructor(file) {
    this.file = file;
    this.data = {};
    try {
      this.data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
      if (err.code !== 'ENOENT') console.warn('[fileDb] Could not read data file, starting empty:', err.message);
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
}

/** Same shape as a MongoClient for the calls the app makes. */
const createFileClient = (file = DATA_FILE) => {
  const store = new FileStore(file);
  return {
    isFileDb: true,
    file,
    db: (dbName = 'Invoice') => ({
      collection: (name) => new Collection(store, dbName, name),
      admin: () => ({ ping: async () => ({ ok: 1 }) }),
    }),
    close: async () => {},
  };
};

module.exports = { createFileClient, ObjectId, DATA_FILE };
