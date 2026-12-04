// ─────────────────────────────────────────────────────────────────────────────
// MongoDB is DISABLED. Data is kept in a local JSON file (server/data/db.json)
// through config/fileDb.js, which mimics the MongoDB calls the app uses.
//
// To go back to MongoDB:
//   1. Uncomment the MongoDB block below (and MONGO_URI in .env).
//   2. In connectDB(), return the MongoDB client instead of the file client.
//   3. In the controllers/utils, switch each `ObjectId` import back to
//      `require('mongodb')` (the original lines are kept as comments).
// ─────────────────────────────────────────────────────────────────────────────

// const { MongoClient, ServerApiVersion } = require('mongodb');
//
// const MONGO_URI = process.env.MONGO_URI;
//
// /**
//  * Connects to MongoDB Atlas and returns the client.
//  * TLS flags are embedded in the URI for Node.js v24 / OpenSSL 3 compatibility.
//  * @returns {Promise<MongoClient|null>}
//  */
// async function connectDB() {
//   if (!MONGO_URI) {
//     console.error('❌ MONGO_URI is not defined in .env file');
//     return null;
//   }
//
//   const client = new MongoClient(MONGO_URI, {
//     serverApi: {
//       version: ServerApiVersion.v1,
//       strict: true,
//       deprecationErrors: true,
//     },
//     serverSelectionTimeoutMS: 10000,
//   });
//
//   try {
//     await client.connect();
//     await client.db().admin().ping();
//     console.log('✅ MongoDB connected successfully!');
//     return client;
//   } catch (err) {
//     console.error('❌ MongoDB connection failed:', err.message);
//     return null;
//   }
// }

const { createFileClient } = require('./fileDb');

/**
 * Opens the local JSON-file database and returns a MongoClient-shaped object.
 * @returns {Promise<object>}
 */
async function connectDB() {
  const client = createFileClient();
  console.log(`✅ Local file database ready (MongoDB disabled): ${client.file}`);
  return client;
}

module.exports = { connectDB };
