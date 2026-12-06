import mongoose from 'mongoose';
import env from './env.js';

/**
 * Connect to MongoDB using MONGO_URI from environment configuration.
 */
export async function connectDB() {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('[DB] MongoDB connection failed:', error.message);
    console.error('[DB] Ensure MongoDB is running locally or set a valid MONGO_URI in server/.env');
    throw error;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
