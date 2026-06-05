import mongoose from 'mongoose'

const MONGODB_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/sramo_db'

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI)
    console.log('[MongoDB] Connected to Atlas —', mongoose.connection.db?.databaseName)
  } catch (err) {
    console.error('[MongoDB] Connection failed:', err)
    process.exit(1)
  }
}

export default mongoose
