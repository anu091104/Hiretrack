const { app, request, startDB, clearDB, stopDB, registerUser } = require('./helpers');
const { Application } = require('../src/models/Application');

beforeAll(startDB);
afterEach(clearDB);
afterAll(stopDB);

let token;
const auth = () => ({ Authorization: `Bearer ${token}` });
const create = (body) => request(app).post('/api/applications').set(auth()).send(body);

beforeEach(async () => {
  ({ token } = await registerUser());
});

describe('Create', () => {
  it('creates an application with defaults', async () => {
    const res = await create({ company: 'Acme', role: 'SDE Intern' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      company: 'Acme',
      role: 'SDE Intern',
      status: 'wishlist',
      priority: 'medium',
    });
    expect(await Application.countDocuments()).toBe(1); // really saved in MongoDB
  });

  it('stamps appliedDate automatically when created as "applied"', async () => {
    const res = await create({ company: 'Acme', role: 'SDE Intern', status: 'applied' });
    expect(res.body.data.appliedDate).toBeTruthy();
  });

  it('validates required fields, enums and URLs', async () => {
    const res = await create({ role: '', status: 'hired', jobUrl: 'not a url' });

    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role', 'status', 'jobUrl']));
  });

  it('rejects unknown fields such as "user" (no assigning records to someone else)', async () => {
    const res = await create({ company: 'Acme', role: 'Dev', user: '507f1f77bcf86cd799439011' });
    expect(res.status).toBe(400);
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/applications').send({ company: 'Acme', role: 'Dev' });
    expect(res.status).toBe(401);
  });
});

describe('List, filter, search, paginate', () => {
  beforeEach(async () => {
    await create({ company: 'Acme', role: 'Frontend Intern', status: 'applied', priority: 'high' });
    await create({ company: 'Globex', role: 'Backend Intern', status: 'interview' });
    await create({ company: 'Initech', role: 'Data Intern', status: 'applied' });
  });

  it('lists all applications for the user', async () => {
    const res = await request(app).get('/api/applications').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.pagination.total).toBe(3);
  });

  it('filters by status and priority', async () => {
    const byStatus = await request(app).get('/api/applications?status=applied').set(auth());
    const byPriority = await request(app).get('/api/applications?priority=high').set(auth());
    expect(byStatus.body.data).toHaveLength(2);
    expect(byPriority.body.data).toHaveLength(1);
  });

  it('searches company and role, case-insensitively, treating regex characters literally', async () => {
    const res = await request(app).get('/api/applications?search=backend').set(auth());
    expect(res.body.data.map((a) => a.company)).toEqual(['Globex']);

    const weird = await request(app).get('/api/applications?search=.*').set(auth());
    expect(weird.status).toBe(200);
    expect(weird.body.data).toHaveLength(0);
  });

  it('paginates and sorts', async () => {
    const res = await request(app).get('/api/applications?limit=2&page=2&sort=company').set(auth());
    expect(res.body.data.map((a) => a.company)).toEqual(['Initech']);
    expect(res.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('rejects invalid query parameters', async () => {
    const res = await request(app).get('/api/applications?status=unknown&limit=500').set(auth());
    expect(res.status).toBe(400);
  });
});

describe('Read, update, delete', () => {
  let id;
  beforeEach(async () => {
    id = (await create({ company: 'Acme', role: 'SDE Intern' })).body.data._id;
  });

  it('gets one application by id', async () => {
    const res = await request(app).get(`/api/applications/${id}`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.data.company).toBe('Acme');
  });

  it('returns 400 for a malformed id and 404 for a missing one', async () => {
    const bad = await request(app).get('/api/applications/123').set(auth());
    const missing = await request(app).get('/api/applications/507f1f77bcf86cd799439011').set(auth());
    expect(bad.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('updates fields and stamps appliedDate when status moves past wishlist', async () => {
    const res = await request(app)
      .patch(`/api/applications/${id}`)
      .set(auth())
      .send({ status: 'interview', notes: 'Round 1 on Monday' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'interview', notes: 'Round 1 on Monday' });
    expect(res.body.data.appliedDate).toBeTruthy();

    const inDb = await Application.findById(id);
    expect(inDb.status).toBe('interview');
  });

  it('rejects an empty update', async () => {
    const res = await request(app).patch(`/api/applications/${id}`).set(auth()).send({});
    expect(res.status).toBe(400);
  });

  it('deletes an application', async () => {
    const res = await request(app).delete(`/api/applications/${id}`).set(auth());
    expect(res.status).toBe(200);
    expect(await Application.findById(id)).toBeNull();
  });

  it("does not let another user read, edit or delete someone else's application", async () => {
    const other = await registerUser({ email: 'other@example.com' });
    const otherAuth = { Authorization: `Bearer ${other.token}` };

    const read = await request(app).get(`/api/applications/${id}`).set(otherAuth);
    const edit = await request(app).patch(`/api/applications/${id}`).set(otherAuth).send({ company: 'Hacked' });
    const del = await request(app).delete(`/api/applications/${id}`).set(otherAuth);

    expect([read.status, edit.status, del.status]).toEqual([404, 404, 404]);
    expect((await Application.findById(id)).company).toBe('Acme');
  });
});

describe('GET /api/applications/stats', () => {
  it('returns counts per status, response rate and upcoming deadlines', async () => {
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    await create({ company: 'A', role: 'R', status: 'wishlist', deadline: soon });
    await create({ company: 'B', role: 'R', status: 'applied' });
    await create({ company: 'C', role: 'R', status: 'interview' });
    await create({ company: 'D', role: 'R', status: 'rejected', deadline: soon });

    const res = await request(app).get('/api/applications/stats').set(auth());

    expect(res.status).toBe(200);
    const { data } = res.body;
    expect(data.total).toBe(4);
    expect(data.byStatus).toMatchObject({ wishlist: 1, applied: 1, interview: 1, rejected: 1, offer: 0, oa: 0 });
    expect(data.responseRate).toBe(67); // 2 responses (interview, rejected) out of 3 submitted
    expect(data.active).toBe(2); // applied + interview
    expect(data.upcomingDeadlines.map((a) => a.company)).toEqual(['A']); // rejected ones are excluded
  });

  it('counts every deadline due this week, even though the list stops at 5', async () => {
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    for (let i = 1; i <= 7; i += 1) {
      await create({ company: `Open ${i}`, role: 'R', deadline: soon });
    }
    await create({ company: 'Closed', role: 'R', status: 'rejected', deadline: soon });

    const res = await request(app).get('/api/applications/stats').set(auth());

    expect(res.body.data.dueThisWeek).toBe(7); // the rejected one is excluded
    expect(res.body.data.upcomingDeadlines).toHaveLength(5);
  });

  it('includes deadlines due today but not yesterday', async () => {
    // Same "YYYY-MM-DD" format the form sends, which is stored as midnight UTC.
    const utcDate = (time) => new Date(time).toISOString().slice(0, 10);
    const now = Date.now();
    await create({ company: 'Today', role: 'R', deadline: utcDate(now) });
    await create({ company: 'Yesterday', role: 'R', deadline: utcDate(now - 24 * 60 * 60 * 1000) });

    const res = await request(app).get('/api/applications/stats').set(auth());

    expect(res.body.data.upcomingDeadlines.map((a) => a.company)).toEqual(['Today']);
    expect(res.body.data.dueThisWeek).toBe(1);
  });

  it('returns zeros for a new user', async () => {
    const res = await request(app).get('/api/applications/stats').set(auth());
    expect(res.body.data).toMatchObject({ total: 0, responseRate: 0, active: 0 });
  });
});
