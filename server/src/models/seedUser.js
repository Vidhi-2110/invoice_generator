const bcrypt = require('bcryptjs');
const { getCollection, buildDocument } = require('./User');

// Fixed login for the app while MongoDB is switched off.
// Override with SEED_USER_EMAIL / SEED_USER_PASSWORD in .env if you want different ones.
const SEED_USER = {
  name: 'Admin',
  email: (process.env.SEED_USER_EMAIL || 'admin@futentia.com').toLowerCase(),
  password: process.env.SEED_USER_PASSWORD || 'Admin@123',
  company: 'Futentia Solutions',
};

/** Creates the fixed login user if it does not exist yet. Safe to run on every start. */
const seedDefaultUser = async (client) => {
  const col = getCollection(client);
  const existing = await col.findOne({ email: SEED_USER.email });
  if (existing) return;
  const passwordHash = await bcrypt.hash(SEED_USER.password, 12);
  await col.insertOne(buildDocument({
    name: SEED_USER.name,
    email: SEED_USER.email,
    passwordHash,
    company: SEED_USER.company,
  }));
  console.log(`👤 Default login created: ${SEED_USER.email}`);
};

module.exports = { SEED_USER, seedDefaultUser };
