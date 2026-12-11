import mongoose from 'mongoose';

let memoryServer = null;

export async function connectDB() {
  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const uri = process.env.MONGO_URI || (isProduction ? '' : 'mongodb://127.0.0.1:27017/gsha_directory');
  // Never fall back to an in-memory database in production/serverless: it is not
  // shared between instances and its binary cannot be downloaded at runtime.
  const mode = process.env.USE_IN_MEMORY_DB || (isProduction ? 'false' : 'auto');

  if (!uri) {
    throw new Error('MONGO_URI is required in production. Set it in your Vercel project environment variables.');
  }

  // Reuse the existing connection across serverless invocations.
  if (mongoose.connection.readyState === 1) {
    return { inMemory: false };
  }

  if (mode === 'true') {
    return startMemoryDB();
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: isProduction ? 10000 : 2500 });
    console.log(`[DB] Connected to MongoDB: ${uri}`);
    return { inMemory: false };
  } catch (err) {
    if (mode === 'auto' && !isProduction) {
      console.warn(`[DB] Local MongoDB not reachable (${err.message}). Starting in-memory MongoDB for dev...`);
      return startMemoryDB();
    }
    throw err;
  }
}

async function startMemoryDB() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log(`[DB] Connected to in-memory MongoDB: ${memUri}`);
  return { inMemory: true };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
}
