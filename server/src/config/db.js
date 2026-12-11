const dns = require('dns');
const mongoose = require('mongoose');

// Some home routers and mobile networks can't answer the special DNS lookup (SRV)
// that "mongodb+srv://" Atlas addresses need. If that lookup fails, we retry once
// using public DNS servers (Google and Cloudflare) for this process only.
const SRV_DNS_ERRORS = ['ECONNREFUSED', 'ETIMEOUT', 'ESERVFAIL', 'EREFUSED'];
const PUBLIC_DNS = ['8.8.8.8', '1.1.1.1'];

function isSrvLookupError(err) {
  return err?.syscall === 'querySrv' || (SRV_DNS_ERRORS.includes(err?.code) && /querySrv/i.test(err?.message));
}

// Opens the MongoDB connection. Called once when the server starts.
async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  const options = { serverSelectionTimeoutMS: 15000 };

  console.log('Connecting to MongoDB...');
  try {
    await mongoose.connect(uri, options);
  } catch (err) {
    if (!uri.startsWith('mongodb+srv://') || !isSrvLookupError(err)) throw err;
    console.warn(`DNS lookup for Atlas failed (${err.code}). Retrying with public DNS ${PUBLIC_DNS.join(', ')}...`);
    dns.setServers(PUBLIC_DNS);
    await mongoose.connect(uri, options);
  }
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

async function disconnectDB() {
  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };