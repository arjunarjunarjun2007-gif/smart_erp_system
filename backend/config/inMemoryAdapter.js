const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

function normalizeId(val) {
  if (val === null || val === undefined) return val;
  if (typeof val === 'string') return val;
  if (val._id) return val._id.toString();
  if (val.toString) return val.toString();
  return String(val);
}

function clonePlain(val) {
  if (val === null || val === undefined) return val;
  if (val instanceof Date) return new Date(val.getTime());
  if (Array.isArray(val)) return val.map(clonePlain);
  if (typeof val === 'object') {
    if (val._bsontype === 'ObjectId' || val._bsontype === 'ObjectID' || (val.constructor && val.constructor.name === 'ObjectId')) {
      return val.toString();
    }
    const out = {};
    for (const k of Object.keys(val)) {
      if (k === '_store' || k === '_collectionName') continue;
      out[k] = clonePlain(val[k]);
    }
    return out;
  }
  return val;
}

class Document {
  constructor(data, collectionName, store) {
    const clean = clonePlain(data || {});
    this._id = clean._id ? normalizeId(clean._id) : new mongoose.Types.ObjectId().toString();
    Object.assign(this, clean);
    if (this.status === undefined) {
      const defaultStatusMap = {
        users: 'active',
        placementdrives: 'Upcoming',
        applications: 'Applied',
        fees: 'Pending',
        leaverequests: 'Pending'
      };
      this.status = defaultStatusMap[collectionName] || 'Active';
    }
    if (this.active === undefined) {
      this.active = true;
    }
    Object.defineProperty(this, '_collectionName', {
      value: collectionName,
      enumerable: false,
      writable: true
    });
    Object.defineProperty(this, '_store', {
      value: store,
      enumerable: false,
      writable: true
    });
    this._id = normalizeId(this._id);
  }

  async matchPassword(enteredPassword) {
    if (!this.password) return false;
    return await bcrypt.compare(enteredPassword, this.password);
  }

  _runPreSaveHooks() {
    if (this._collectionName === 'attendances' && Array.isArray(this.records)) {
      this.totalStudents = this.records.length;
      this.presentCount = this.records.filter(r => r && (r.status === 'Present' || r.status === 'Late')).length;
      this.absentCount = this.records.filter(r => r && r.status === 'Absent').length;
    }

    if (this._collectionName === 'marks') {
      const maxM = Number(this.maxMarks || 100);
      const obt = Number(this.marksObtained || 0);
      if (maxM > 0) {
        const pct = parseFloat(((obt / maxM) * 100).toFixed(2));
        this.percentage = pct;
        if (pct >= 90) this.grade = 'O';
        else if (pct >= 80) this.grade = 'A+';
        else if (pct >= 70) this.grade = 'A';
        else if (pct >= 60) this.grade = 'B+';
        else if (pct >= 50) this.grade = 'B';
        else if (pct >= 45) this.grade = 'C';
        else if (pct >= 40) this.grade = 'P';
        else this.grade = 'F';
      }
      if (!this.academicYear) this.academicYear = '2025-2026';
      if (!this.examDate) this.examDate = new Date();
    }

    if (this._collectionName === 'fees') {
      if (!this.billNo) {
        this.billNo = `BILL-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      }
      if (this.totalAmount === undefined && this.amount !== undefined) {
        this.totalAmount = Number(this.amount);
      }
      const total = Number(this.totalAmount ?? this.amount ?? 0);
      const paid = Number(this.paidAmount || 0);
      this.totalAmount = total;
      this.paidAmount = paid;
      this.pendingAmount = Math.max(0, total - paid);
      if (this.pendingAmount === 0) {
        this.status = 'Paid';
      } else if (paid > 0 && this.pendingAmount > 0) {
        this.status = 'Partially Paid';
      } else if (this.dueDate && new Date() > new Date(this.dueDate)) {
        this.status = 'Overdue';
      } else {
        this.status = 'Pending';
      }
      if (!Array.isArray(this.paymentHistory)) this.paymentHistory = [];
    }

    if (this._collectionName === 'notifications') {
      if (!Array.isArray(this.readBy)) this.readBy = [];
      if (!this.announcementDate) this.announcementDate = this.createdAt || new Date();
      if (!this.status || this.status === 'Active') this.status = 'Active';
    }

    if (this._collectionName === 'applications') {
      if (!this.academicYear) this.academicYear = '2025-2026';
      if (!this.appliedDate) this.appliedDate = new Date();
    }
  }

  async save() {
    if (this._collectionName === 'users' && this.password && !this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
    this._runPreSaveHooks();
    this.updatedAt = new Date();
    if (!this.createdAt) this.createdAt = new Date();

    const storedPlain = this.toObject();
    const list = this._store[this._collectionName];
    const idx = list.findIndex(d => normalizeId(d._id) === normalizeId(this._id));
    if (idx >= 0) {
      list[idx] = storedPlain;
    } else {
      list.push(storedPlain);
    }
    return this;
  }

  async deleteOne() {
    const list = this._store[this._collectionName];
    const idx = list.findIndex(d => normalizeId(d._id) === normalizeId(this._id));
    if (idx >= 0) {
      list.splice(idx, 1);
    }
    return { deletedCount: idx >= 0 ? 1 : 0 };
  }

  toObject() {
    const copy = {};
    for (const k of Object.keys(this)) {
      if (k === '_store' || k === '_collectionName') continue;
      copy[k] = clonePlain(this[k]);
    }
    return copy;
  }

  toJSON() {
    return this.toObject();
  }
}

function findInStore(store, targetId) {
  const idStr = normalizeId(targetId);
  if (!idStr) return null;
  for (const colName of Object.keys(store)) {
    const list = store[colName];
    if (!Array.isArray(list)) continue;
    const found = list.find(d => d && d._id && normalizeId(d._id) === idStr);
    if (found) {
      return new Document(found, colName, store);
    }
  }
  return null;
}

function populatePathOnTarget(store, target, pathParts, subPopulates) {
  if (!target || pathParts.length === 0) return;

  const [head, ...rest] = pathParts;

  if (Array.isArray(target)) {
    for (const elem of target) {
      populatePathOnTarget(store, elem, pathParts, subPopulates);
    }
    return;
  }

  if (typeof target !== 'object') return;
  const val = target[head];
  if (val === undefined || val === null) return;

  if (rest.length === 0) {
    if (Array.isArray(val)) {
      target[head] = val.map(v => {
        const found = findInStore(store, v);
        if (found && subPopulates && subPopulates.length > 0) {
          for (const sp of subPopulates) {
            populatePathOnTarget(store, found, sp.path.split('.'), sp.populate ? (Array.isArray(sp.populate) ? sp.populate : [sp.populate]) : []);
          }
        }
        return found || v;
      });
    } else {
      const found = findInStore(store, val);
      if (found) {
        if (subPopulates && subPopulates.length > 0) {
          for (const sp of subPopulates) {
            populatePathOnTarget(store, found, sp.path.split('.'), sp.populate ? (Array.isArray(sp.populate) ? sp.populate : [sp.populate]) : []);
          }
        }
        target[head] = found;
      }
    }
  } else {
    populatePathOnTarget(store, val, rest, subPopulates);
  }
}

class Query {
  constructor(dataPromise, store) {
    this._promise = dataPromise;
    this._store = store;
    this._populates = [];
    this._sortObj = null;
    this._skipNum = 0;
    this._limitNum = null;
    this._selectFields = null;
    this._isLean = false;
  }

  populate(pathOrObj) {
    if (typeof pathOrObj === 'string') {
      this._populates.push({ path: pathOrObj });
    } else if (Array.isArray(pathOrObj)) {
      pathOrObj.forEach(p => this.populate(p));
    } else if (pathOrObj && typeof pathOrObj === 'object') {
      this._populates.push(pathOrObj);
    }
    return this;
  }

  sort(sortObj) {
    this._sortObj = sortObj;
    return this;
  }

  skip(n) {
    this._skipNum = Number(n);
    return this;
  }

  limit(n) {
    this._limitNum = Number(n);
    return this;
  }

  select(fields) {
    this._selectFields = fields;
    return this;
  }

  lean() {
    this._isLean = true;
    return this;
  }

  async exec() {
    let result = await this._promise;
    if (!result) return result;

    const isArray = Array.isArray(result);
    let items = isArray ? [...result] : [result];

    // Handle sort before slice
    if (this._sortObj && isArray) {
      const entries = typeof this._sortObj === 'string'
        ? this._sortObj.split(' ').filter(Boolean).map(f => f.startsWith('-') ? [f.substring(1), -1] : [f, 1])
        : Object.entries(this._sortObj);

      const getVal = (obj, pathStr) => {
        const parts = pathStr.split('.');
        let cur = obj;
        for (const p of parts) {
          if (cur == null) return undefined;
          cur = cur[p];
        }
        return cur;
      };

      items.sort((a, b) => {
        for (const [key, dir] of entries) {
          let valA = getVal(a, key);
          let valB = getVal(b, key);
          if (valA instanceof Date) valA = valA.getTime();
          if (valB instanceof Date) valB = valB.getTime();
          if (valA === valB) continue;
          if (valA === undefined || valA === null) return 1;
          if (valB === undefined || valB === null) return -1;
          if (valA < valB) return dir === -1 ? 1 : -1;
          if (valA > valB) return dir === -1 ? -1 : 1;
        }
        return 0;
      });
    }

    // Handle skip & limit
    if (isArray) {
      if (this._skipNum > 0) {
        items = items.slice(this._skipNum);
      }
      if (this._limitNum !== null && this._limitNum >= 0) {
        items = items.slice(0, this._limitNum);
      }
    }

    // Handle populate
    for (const pop of this._populates) {
      const subPops = pop.populate ? (Array.isArray(pop.populate) ? pop.populate : [pop.populate]) : [];
      const pathParts = (pop.path || '').split('.').filter(Boolean);
      for (const item of items) {
        populatePathOnTarget(this._store, item, pathParts, subPops);
      }
    }

    if (this._isLean) {
      items = items.map(it => (typeof it.toObject === 'function' ? it.toObject() : clonePlain(it)));
    }

    return isArray ? items : items[0] || null;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

// Extract nested candidate values (supporting arrays of primitives or subdocs)
function extractValuesAtPath(obj, parts) {
  if (obj === null || obj === undefined) return [];
  if (parts.length === 0) {
    return Array.isArray(obj) ? obj : [obj];
  }
  const [head, ...rest] = parts;
  if (Array.isArray(obj)) {
    let acc = [];
    for (const elem of obj) {
      acc = acc.concat(extractValuesAtPath(elem, parts));
    }
    return acc;
  }
  if (typeof obj !== 'object') return [];
  return extractValuesAtPath(obj[head], rest);
}

function compareCondition(actualVals, expected, isIdKey) {
  if (expected && typeof expected === 'object' && !(expected instanceof Date) && !expected._id) {
    // Handle operator objects: $regex, $in, $nin, $ne, $gte, $lte, $gt, $lt
    const ops = Object.keys(expected).filter(k => k.startsWith('$'));
    if (ops.length > 0) {
      for (const op of ops) {
        if (op === '$options') continue;
        if (op === '$regex') {
          const pattern = expected.$regex instanceof RegExp ? expected.$regex : String(expected.$regex ?? '');
          let re;
          try {
            re = pattern instanceof RegExp ? pattern : new RegExp(pattern, expected.$options || 'i');
          } catch {
            const escaped = String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            re = new RegExp(escaped, expected.$options || 'i');
          }
          if (!actualVals.some(v => re.test(String(v || '')))) return false;
        } else if (op === '$in') {
          const expList = expected.$in.map(x => normalizeId(x));
          const flatVals = actualVals.flatMap(v => Array.isArray(v) ? v : [v]);
          if (!flatVals.some(v => expList.includes(normalizeId(v)))) return false;
        } else if (op === '$nin') {
          const ninList = expected.$nin.map(x => normalizeId(x));
          const flatVals = actualVals.flatMap(v => Array.isArray(v) ? v : [v]);
          if (flatVals.some(v => ninList.includes(normalizeId(v)))) return false;
        } else if (op === '$ne') {
          const neVal = normalizeId(expected.$ne);
          const flatVals = actualVals.flatMap(v => Array.isArray(v) ? v : [v]);
          if (flatVals.some(v => normalizeId(v) === neVal)) return false;
        } else if (['$gte', '$lte', '$gt', '$lt'].includes(op)) {
          const targetCmp = expected[op] instanceof Date ? expected[op].getTime() : expected[op];
          const ok = actualVals.some(v => {
            if (v === undefined || v === null) return false;
            const lhs = v instanceof Date ? v.getTime() : (typeof v === 'string' && expected[op] instanceof Date ? new Date(v).getTime() : v);
            if (op === '$gte') return lhs >= targetCmp;
            if (op === '$lte') return lhs <= targetCmp;
            if (op === '$gt') return lhs > targetCmp;
            if (op === '$lt') return lhs < targetCmp;
            return false;
          });
          if (!ok) return false;
        }
      }
      return true;
    }
  }

  const expStr = normalizeId(expected);
  const flatVals = actualVals.flatMap(v => Array.isArray(v) ? v : [v]);
  if (flatVals.length === 0) {
    return expected === null || expected === undefined;
  }
  return flatVals.some(v => normalizeId(v) === expStr || v === expected);
}

function matchQuery(doc, query) {
  if (!query || Object.keys(query).length === 0) return true;

  for (const key of Object.keys(query)) {
    if (key === '$or') {
      const matchesOr = query.$or.some(subQ => matchQuery(doc, subQ));
      if (!matchesOr) return false;
      continue;
    }

    if (key === '$and') {
      const matchesAnd = query.$and.every(subQ => matchQuery(doc, subQ));
      if (!matchesAnd) return false;
      continue;
    }

    const expected = query[key];
    const parts = key.split('.');
    const actualVals = extractValuesAtPath(doc, parts);

    if (!compareCondition(actualVals, expected, key === '_id')) {
      return false;
    }
  }

  return true;
}

function applyUpdate(targetObj, update = {}) {
  if (update.$set) {
    for (const [k, v] of Object.entries(update.$set)) {
      setByDot(targetObj, k, v);
    }
  }

  if (update.$unset) {
    for (const k of Object.keys(update.$unset)) {
      deleteByDot(targetObj, k);
    }
  }

  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc)) {
      const cur = getByDot(targetObj, k) || 0;
      setByDot(targetObj, k, Number(cur) + Number(v));
    }
  }

  if (update.$addToSet) {
    for (const [k, v] of Object.entries(update.$addToSet)) {
      let arr = getByDot(targetObj, k);
      if (!Array.isArray(arr)) {
        arr = [];
        setByDot(targetObj, k, arr);
      }
      const vStr = normalizeId(v);
      if (!arr.some(item => normalizeId(item) === vStr)) {
        arr.push(v);
      }
    }
  }

  if (update.$pull) {
    for (const [k, v] of Object.entries(update.$pull)) {
      const arr = getByDot(targetObj, k);
      if (Array.isArray(arr)) {
        if (v && typeof v === 'object') {
          setByDot(targetObj, k, arr.filter(el => !matchQuery(el, v)));
        } else {
          const vStr = normalizeId(v);
          setByDot(targetObj, k, arr.filter(el => normalizeId(el) !== vStr));
        }
      }
    }
  }

  for (const [k, v] of Object.entries(update)) {
    if (k.startsWith('$')) continue;
    setByDot(targetObj, k, v);
  }

  targetObj.updatedAt = new Date();
}

function getByDot(obj, path) {
  const parts = path.split('.');
  let curr = obj;
  for (const p of parts) {
    if (curr == null) return undefined;
    curr = curr[p];
  }
  return curr;
}

function setByDot(obj, path, value) {
  const parts = path.split('.');
  let curr = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!curr[parts[i]] || typeof curr[parts[i]] !== 'object') {
      curr[parts[i]] = {};
    }
    curr = curr[parts[i]];
  }
  curr[parts[parts.length - 1]] = value;
}

function deleteByDot(obj, path) {
  const parts = path.split('.');
  let curr = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!curr || typeof curr !== 'object') return;
    curr = curr[parts[i]];
  }
  if (curr && typeof curr === 'object') {
    delete curr[parts[parts.length - 1]];
  }
}

function createModel(collectionName, store) {
  if (!store[collectionName]) store[collectionName] = [];

  function ModelConstructor(data) {
    return new Document(data, collectionName, store);
  }

  ModelConstructor.find = function(query = {}) {
    const fn = async () => {
      const list = store[collectionName];
      return list.filter(d => matchQuery(d, query)).map(d => new Document(d, collectionName, store));
    };
    return new Query(fn(), store);
  };

  ModelConstructor.findOne = function(query = {}) {
    const fn = async () => {
      const list = store[collectionName];
      const found = list.find(d => matchQuery(d, query));
      return found ? new Document(found, collectionName, store) : null;
    };
    return new Query(fn(), store);
  };

  ModelConstructor.findById = function(id) {
    const fn = async () => {
      if (!id) return null;
      const target = normalizeId(id);
      const list = store[collectionName];
      const found = list.find(d => normalizeId(d._id) === target);
      return found ? new Document(found, collectionName, store) : null;
    };
    return new Query(fn(), store);
  };

  ModelConstructor.findByIdAndUpdate = function(id, update, options = {}) {
    const fn = async () => {
      if (!id) return null;
      const target = normalizeId(id);
      const list = store[collectionName];
      const idx = list.findIndex(d => normalizeId(d._id) === target);
      if (idx >= 0) {
        applyUpdate(list[idx], update);
        const doc = new Document(list[idx], collectionName, store);
        doc._runPreSaveHooks();
        list[idx] = doc.toObject();
        return doc;
      }
      return null;
    };
    return new Query(fn(), store);
  };

  ModelConstructor.findOneAndUpdate = function(query = {}, update = {}, options = {}) {
    const fn = async () => {
      const list = store[collectionName];
      const idx = list.findIndex(d => matchQuery(d, query));
      if (idx >= 0) {
        applyUpdate(list[idx], update);
        const doc = new Document(list[idx], collectionName, store);
        doc._runPreSaveHooks();
        list[idx] = doc.toObject();
        return doc;
      }
      return null;
    };
    return new Query(fn(), store);
  };

  ModelConstructor.findByIdAndDelete = async function(id) {
    if (!id) return null;
    const target = normalizeId(id);
    const list = store[collectionName];
    const idx = list.findIndex(d => normalizeId(d._id) === target);
    if (idx >= 0) {
      const removed = list.splice(idx, 1)[0];
      return new Document(removed, collectionName, store);
    }
    return null;
  };

  ModelConstructor.create = async function(docOrDocs) {
    if (Array.isArray(docOrDocs)) {
      return await ModelConstructor.insertMany(docOrDocs);
    }
    const doc = new Document(docOrDocs, collectionName, store);
    await doc.save();
    return doc;
  };

  ModelConstructor.insertMany = async function(docs) {
    const created = [];
    for (const d of docs) {
      const doc = new Document(d, collectionName, store);
      await doc.save();
      created.push(doc);
    }
    return created;
  };

  ModelConstructor.deleteMany = async function(query = {}) {
    const list = store[collectionName];
    if (Object.keys(query).length === 0) {
      const count = list.length;
      store[collectionName] = [];
      return { deletedCount: count };
    }
    const remaining = list.filter(d => !matchQuery(d, query));
    const deletedCount = list.length - remaining.length;
    store[collectionName] = remaining;
    return { deletedCount };
  };

  ModelConstructor.updateMany = async function(query = {}, update = {}) {
    const list = store[collectionName];
    let modifiedCount = 0;
    for (let i = 0; i < list.length; i++) {
      if (matchQuery(list[i], query)) {
        applyUpdate(list[i], update);
        const doc = new Document(list[i], collectionName, store);
        doc._runPreSaveHooks();
        list[i] = doc.toObject();
        modifiedCount++;
      }
    }
    return { modifiedCount };
  };

  ModelConstructor.countDocuments = async function(query = {}) {
    const list = store[collectionName];
    return list.filter(d => matchQuery(d, query)).length;
  };

  ModelConstructor.aggregate = async function(pipeline = []) {
    let items = store[collectionName].map(d => clonePlain(d));

    for (const stage of pipeline) {
      if (stage.$match) {
        items = items.filter(d => matchQuery(d, stage.$match));
      } else if (stage.$unwind) {
        const path = (typeof stage.$unwind === 'string' ? stage.$unwind : stage.$unwind.path).replace(/^\$/, '');
        const nextItems = [];
        for (const item of items) {
          const arr = getByDot(item, path);
          if (Array.isArray(arr)) {
            for (const el of arr) {
              const copy = clonePlain(item);
              setByDot(copy, path, el);
              nextItems.push(copy);
            }
          } else if (arr) {
            nextItems.push(item);
          }
        }
        items = nextItems;
      } else if (stage.$lookup) {
        const { from, localField, foreignField, as } = stage.$lookup;
        const targetList = store[from] || [];
        items = items.map(item => {
          const localVal = normalizeId(getByDot(item, localField));
          const matched = targetList.filter(t => normalizeId(getByDot(t, foreignField)) === localVal).map(clonePlain);
          return { ...item, [as]: matched };
        });
      } else if (stage.$bucket) {
        const { groupBy, boundaries = [], default: defLabel = 'Other', output = {} } = stage.$bucket;
        const fieldPath = String(groupBy).replace(/^\$/, '');
        const buckets = {};
        for (const item of items) {
          const val = Number(getByDot(item, fieldPath));
          let bucketKey = defLabel;
          for (let i = 0; i < boundaries.length - 1; i++) {
            if (!isNaN(val) && val >= boundaries[i] && val < boundaries[i + 1]) {
              bucketKey = boundaries[i];
              break;
            }
          }
          if (!buckets[bucketKey]) {
            buckets[bucketKey] = { _id: bucketKey, count: 0 };
          }
          if (output.count && output.count.$sum === 1) {
            buckets[bucketKey].count += 1;
          }
        }
        items = Object.values(buckets).sort((a, b) => (a._id > b._id ? 1 : -1));
      } else if (stage.$group) {
        const idField = stage.$group._id;
        const groups = {};
        for (const item of items) {
          let groupKey = null;
          if (idField === null) {
            groupKey = null;
          } else if (typeof idField === 'string' && idField.startsWith('$')) {
            groupKey = normalizeId(getByDot(item, idField.substring(1)));
          } else if (idField && typeof idField === 'object' && idField.$dateToString) {
            const dField = String(idField.$dateToString.date || '$date').replace(/^\$/, '');
            const dVal = getByDot(item, dField);
            groupKey = dVal ? new Date(dVal).toISOString().split('T')[0] : 'unknown';
          } else {
            groupKey = item[idField];
          }

          const mapKey = String(groupKey);
          if (!groups[mapKey]) {
            groups[mapKey] = { _id: groupKey };
            for (const [k, v] of Object.entries(stage.$group)) {
              if (k !== '_id') {
                if (v.$sum !== undefined) groups[mapKey][k] = 0;
                else if (v.$avg !== undefined) groups[mapKey][k] = { sum: 0, count: 0 };
                else if (v.$max !== undefined) groups[mapKey][k] = null;
                else if (v.$min !== undefined) groups[mapKey][k] = null;
              }
            }
          }

          for (const [k, v] of Object.entries(stage.$group)) {
            if (k !== '_id') {
              if (v.$sum === 1) {
                groups[mapKey][k] += 1;
              } else if (typeof v.$sum === 'string' && v.$sum.startsWith('$')) {
                groups[mapKey][k] += Number(getByDot(item, v.$sum.substring(1)) || 0);
              } else if (v.$avg && typeof v.$avg === 'string' && v.$avg.startsWith('$')) {
                const n = Number(getByDot(item, v.$avg.substring(1)) || 0);
                groups[mapKey][k].sum += n;
                groups[mapKey][k].count += 1;
              } else if (v.$max && typeof v.$max === 'string' && v.$max.startsWith('$')) {
                const n = Number(getByDot(item, v.$max.substring(1)) || 0);
                if (groups[mapKey][k] === null || n > groups[mapKey][k]) groups[mapKey][k] = n;
              } else if (v.$min && typeof v.$min === 'string' && v.$min.startsWith('$')) {
                const n = Number(getByDot(item, v.$min.substring(1)) || 0);
                if (groups[mapKey][k] === null || n < groups[mapKey][k]) groups[mapKey][k] = n;
              }
            }
          }
        }
        items = Object.values(groups).map(g => {
          const formatted = { _id: g._id };
          for (const [k, v] of Object.entries(g)) {
            if (k !== '_id') {
              if (v && typeof v === 'object' && v.count !== undefined) {
                formatted[k] = v.count > 0 ? v.sum / v.count : 0;
              } else {
                formatted[k] = v;
              }
            }
          }
          return formatted;
        });
      } else if (stage.$project) {
        items = items.map(item => {
          const proj = { _id: item._id };
          for (const [k, v] of Object.entries(stage.$project)) {
            if (v === 1) proj[k] = item[k];
            else if (typeof v === 'string' && v.startsWith('$')) proj[k] = getByDot(item, v.substring(1));
          }
          return proj;
        });
      } else if (stage.$sort) {
        const entries = Object.entries(stage.$sort);
        items.sort((a, b) => {
          for (const [key, dir] of entries) {
            if (a[key] < b[key]) return dir === -1 ? 1 : -1;
            if (a[key] > b[key]) return dir === -1 ? -1 : 1;
          }
          return 0;
        });
      } else if (stage.$limit) {
        items = items.slice(0, stage.$limit);
      }
    }

    return items;
  };

  return ModelConstructor;
}

module.exports = { createModel };
