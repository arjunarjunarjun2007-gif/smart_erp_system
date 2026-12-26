const mongoose = require('mongoose');

// In-memory data store holding all collections in memory
const memoryStore = {
  users: [],
  departments: [],
  courses: [],
  subjects: [],
  faculties: [],
  classincharges: [],
  students: [],
  attendances: [],
  marks: [],
  fees: [],
  payments: [],
  leaverequests: [],
  timetables: [],
  companies: [],
  placementdrives: [],
  applications: [],
  notifications: [],
  aipredictions: [],
  chatmessages: []
};

// Generate valid 24-char hex ObjectId
const generateObjectId = () => {
  const timestamp = Math.floor(new Date().getTime() / 1000).toString(16).padStart(8, '0');
  const randomHex = 'xxxxxxxxxxxxxxxx'.replace(/[x]/g, () => (Math.floor(Math.random() * 16)).toString(16));
  return new mongoose.Types.ObjectId(timestamp + randomHex);
};

module.exports = { memoryStore, generateObjectId };
