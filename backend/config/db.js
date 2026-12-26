const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

let isInMemoryMode = false;

/**
 * Find an installed or cached local mongod.exe / mongod binary so local development
 * persists directly to real MongoDB WiredTiger storage on disk without manual service setup.
 */
async function resolveLocalMongodBinary() {
  const cacheDirs = [
    path.join(os.homedir(), '.cache', 'mongodb-binaries'),
    path.join(process.env.LOCALAPPDATA || '', 'mongodb-binaries')
  ].filter(Boolean);

  for (const dir of cacheDirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => /^mongod/i.test(f) && (process.platform !== 'win32' || f.endsWith('.exe')));
    // Prefer newest version (e.g. 7.0.x over 4.4.x)
    files.sort().reverse();
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isFile()) {
        return fullPath;
      }
    }
  }

  // Fallback to mongodb-memory-server binary locator if available
  try {
    const { MongoBinary } = require('mongodb-memory-server-core');
    const resolved = await MongoBinary.getPath();
    if (resolved && fs.existsSync(resolved)) return resolved;
  } catch (_) {}

  return null;
}

/**
 * Spawn a persistent local mongod daemon backed by backend/mongodb-data/.
 */
async function ensureLocalPersistentMongod(uri) {
  let parsed;
  try {
    parsed = new URL(uri);
  } catch (_) {
    return false;
  }

  const isLocalHost = ['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname);
  if (!isLocalHost || parsed.protocol !== 'mongodb:') {
    return false;
  }

  const mongodBin = await resolveLocalMongodBinary();
  if (!mongodBin) return false;

  const port = parsed.port || '27017';
  const dbPath = path.resolve(__dirname, '..', 'mongodb-data');
  const logPath = path.join(dbPath, 'mongod.log');
  fs.mkdirSync(dbPath, { recursive: true });

  console.log(`🗄️  Starting persistent local MongoDB server (${path.basename(mongodBin)}) at ${dbPath}...`);

  const child = spawn(
    mongodBin,
    [
      '--dbpath', dbPath,
      '--port', String(port),
      '--bind_ip', '127.0.0.1',
      '--logpath', logPath,
      '--logappend'
    ],
    {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    }
  );
  child.unref();

  for (let attempt = 0; attempt < 25; attempt++) {
    await new Promise((r) => setTimeout(r, 600));
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 1200 });
      console.log(`✅ MongoDB Connected & Persisting to Disk: ${mongoose.connection.host}:${port}/${mongoose.connection.name}`);
      return true;
    } catch (_) {
      // keep waiting until mongod finishes recovery/bind
    }
  }
  return false;
}

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_college_erp';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000,
    });
    isInMemoryMode = false;
    console.log(`✅ MongoDB Connected to: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return;
  } catch (err) {
    console.warn(`⚠️ MongoDB daemon not yet listening at ${uri} (${err.message}).`);
  }

  const startedLocal = await ensureLocalPersistentMongod(uri);
  if (startedLocal && mongoose.connection.readyState === 1) {
    isInMemoryMode = false;
    return;
  }

  console.warn('⚠️ Unable to start local mongod; falling back to Built-in In-Memory Database Engine.');
  isInMemoryMode = true;
};

const disconnectDB = async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  } catch (error) {
    console.error('Error disconnecting DB:', error);
  }
};

module.exports = { connectDB, disconnectDB, isInMemoryMode: () => isInMemoryMode };
