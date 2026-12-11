const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app');

// Each test file gets a fresh, throwaway in-memory MongoDB, so tests never touch real data.
let mongo;

async function startDB() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

async function clearDB() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function stopDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongo.stop();
}

// Registers a user and returns { token, user } for authenticated requests.
async function registerUser(overrides = {}) {
  const body = { name: 'Test User', email: 'test@example.com', password: 'secret123', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user, res };
}

module.exports = { app, request, startDB, clearDB, stopDB, registerUser };
