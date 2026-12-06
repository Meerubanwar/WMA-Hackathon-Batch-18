import mongoose from 'mongoose';
import env from './env.js';

let connectionPromise = null;

/**
 * Connect to MongoDB using MONGO_URI (safe for both local boot and serverless cold starts).
 */
export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongoUri)
      .then((conn) => {
        console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error('[DB] MongoDB connection failed:', error.message);
        console.error('[DB] Ensure MongoDB is running locally or set a valid MONGO_URI in server/.env');
        throw error;
      });
  }
  return connectionPromise;
}

export async function disconnectDB() {
  connectionPromise = null;
  await mongoose.disconnect();
}
