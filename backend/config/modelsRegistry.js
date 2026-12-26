const mongoose = require('mongoose');
const { memoryStore } = require('./inMemoryDb');
const { createModel } = require('./inMemoryAdapter');

const inMemoryModels = {};

function getActiveModel(name, collectionName, mongooseModel) {
  if (mongoose.connection.readyState === 1) {
    return mongooseModel;
  }
  if (!inMemoryModels[name]) {
    inMemoryModels[name] = createModel(collectionName, memoryStore);
  }
  return inMemoryModels[name];
}

function createModelProxy(name, collectionName, mongooseModel) {
  return new Proxy(mongooseModel, {
    get(target, prop) {
      const active = getActiveModel(name, collectionName, mongooseModel);
      const val = active[prop];
      if (typeof val === 'function') {
        return val.bind(active);
      }
      return val;
    },
    construct(target, args) {
      const active = getActiveModel(name, collectionName, mongooseModel);
      return new active(...args);
    }
  });
}

module.exports = { getActiveModel, createModelProxy };
