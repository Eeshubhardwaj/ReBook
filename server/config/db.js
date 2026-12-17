const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const DEFAULT_D_MEMORY_ROOT = 'D:\\ReBookTemp\\MongoMemoryServer';

let memoryServer = null;
let memoryRunPath = null;
let connectPromise = null;
let listenersAttached = false;

/**
 * Strip embedded userinfo credentials from any MongoDB URI text before logging.
 */
const sanitizeDbText = (text) =>
  String(text || '').replace(/(mongodb(?:\+srv)?:\/\/)([^/@\s]+)@/gi, '$1***:***@');

/**
 * Determine the root directory for ephemeral MongoMemoryServer storage.
 * Prefers explicit MONGOMS_INSTANCE_DIR, otherwise D:\ReBookTemp\MongoMemoryServer when D:\ exists.
 */
const resolveMemoryBaseDir = () => {
  if (process.env.MONGOMS_INSTANCE_DIR && process.env.MONGOMS_INSTANCE_DIR.trim()) {
    return path.resolve(process.env.MONGOMS_INSTANCE_DIR.trim());
  }
  if (fs.existsSync('D:\\')) {
    return DEFAULT_D_MEMORY_ROOT;
  }
  return null;
};

/**
 * Build MongoMemoryServer options using isolated per-run storage on D: (when available)
 * and optional MONGOMS_DOWNLOAD_DIR for binary caching.
 */
const buildMemoryServerConfig = () => {
  const baseDir = resolveMemoryBaseDir();
  const options = {};
  let runDir = null;

  if (baseDir) {
    runDir = path.join(baseDir, `run-${process.pid}-${Date.now()}`);
    fs.mkdirSync(runDir, { recursive: true });
    options.instance = { dbPath: runDir };
  }

  if (process.env.MONGOMS_DOWNLOAD_DIR && process.env.MONGOMS_DOWNLOAD_DIR.trim()) {
    const downloadDir = path.resolve(process.env.MONGOMS_DOWNLOAD_DIR.trim());
    fs.mkdirSync(downloadDir, { recursive: true });
    options.binary = { downloadDir };
  }

  return { options, runDir };
};

const cleanupRunDir = (dirPath) => {
  if (!dirPath) return;
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
  } catch (err) {
    console.warn(`Warning: unable to remove temporary MongoDB folder (${err.message})`);
  }
};

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB runtime error: ${sanitizeDbText(err.message)}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB connection lost (disconnected).');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB connection restored (reconnected).');
  });
};

const stopMemoryServerIfRunning = async () => {
  const activeServer = memoryServer;
  const activeRunPath = memoryRunPath;
  memoryServer = null;
  memoryRunPath = null;

  if (activeServer) {
    await activeServer.stop();
  }
  if (activeRunPath) {
    cleanupRunDir(activeRunPath);
  }
};

/**
 * Connect to MongoDB.
 * - USE_MEMORY_DB=true starts an ephemeral MongoMemoryServer (using D:\ReBookTemp\MongoMemoryServer when D:\ exists).
 * - Otherwise requires MONGO_URI and connects persistently without silent in-memory fallback.
 */
const connectDB = async () => {
  // Reuse active connection or share in-flight connection promise to prevent duplicate connections.
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }
  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = (async () => {
    attachConnectionListeners();

    const useMemory = process.env.USE_MEMORY_DB === 'true';
    const rawTimeout = Number(process.env.MONGO_CONNECT_TIMEOUT_MS);
    const serverSelectionTimeoutMS =
      Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : 10000;

    let uri;

    try {
      if (useMemory) {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const { options, runDir } = buildMemoryServerConfig();
        memoryRunPath = runDir;
        memoryServer = await MongoMemoryServer.create(options);
        uri = memoryServer.getUri();
        console.log('Database Mode: Temporary in-memory MongoDB (USE_MEMORY_DB=true)');
        if (runDir) {
          console.log(`MongoMemoryServer storage directory: ${runDir}`);
        }
      } else {
        uri = typeof process.env.MONGO_URI === 'string' ? process.env.MONGO_URI.trim() : '';
        if (!uri) {
          throw new Error(
            'MONGO_URI environment variable is required when USE_MEMORY_DB is not "true".'
          );
        }
        if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
          throw new Error('MONGO_URI must start with mongodb:// or mongodb+srv://.');
        }
        console.log('Database Mode: Persistent MongoDB');
      }

      const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS });
      const dbName = conn.connection.name || 'default';
      const host = conn.connection.host || 'unknown-host';
      console.log(`MongoDB Connected: host=${host}, database=${dbName}`);
      return conn;
    } catch (error) {
      await stopMemoryServerIfRunning();
      console.error(`MongoDB connection error: ${sanitizeDbText(error.message)}`);
      throw error;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
};

const disconnectDB = async () => {
  connectPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  await stopMemoryServerIfRunning();
};

module.exports = {
  connectDB,
  disconnectDB,
  resolveMemoryBaseDir,
  buildMemoryServerConfig,
  sanitizeDbText,
};
