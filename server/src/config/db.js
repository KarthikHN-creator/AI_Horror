import mongoose from 'mongoose';
import { env } from './env.js';
export async function connectDb() {
  if (!env.MONGODB_URI) return false;
  await mongoose.connect(env.MONGODB_URI);
  return true;
}
