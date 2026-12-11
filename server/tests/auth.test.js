const { app, request, startDB, clearDB, stopDB, registerUser } = require('./helpers');
const User = require('../src/models/User');

beforeAll(startDB);
afterEach(clearDB);
afterAll(stopDB);

describe('POST /api/auth/register', () => {
  it('creates a user, returns a token, and stores a hashed password', async () => {
    const { res } = await registerUser({ email: 'Anu@Example.com' });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Test User', email: 'anu@example.com' });
    expect(res.body.user.password).toBeUndefined();

    const saved = await User.findOne({ email: 'anu@example.com' }).select('+password');
    expect(saved.password).not.toBe('secret123'); // hashed, not plain text
  });

  it('rejects a duplicate email with 409', async () => {
    await registerUser();
    const { res } = await registerUser();
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects weak passwords and bad emails with field errors', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => registerUser());

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('returns the same 401 message for a wrong password and an unknown email', async () => {
    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'nope1234' });
    const noUser = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'nope1234' });

    expect(wrongPass.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPass.body.message).toBe(noUser.body.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user with a valid token', async () => {
    const { token } = await registerUser();
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('test@example.com');
  });

  it('rejects missing and invalid tokens', async () => {
    const missing = await request(app).get('/api/auth/me');
    const invalid = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
  });
});

describe('General error handling', () => {
  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not valid JSON/);
  });

  it('reports health status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'connected' });
  });
});
