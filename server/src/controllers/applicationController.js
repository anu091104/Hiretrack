const { Application, STATUSES } = require('../models/Application');
const ApiError = require('../utils/ApiError');

const SORT_OPTIONS = {
  updated: { updatedAt: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  deadline: { deadline: 1, createdAt: -1 },
  company: { company: 1 },
};

// Escapes characters like "." or "(" so user search text is treated literally, not as a regex.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// If an application moves to "applied" (or later) without an applied date, stamp today's date.
function withAutoAppliedDate(data, existing) {
  const status = data.status ?? existing?.status;
  const appliedDate = data.appliedDate !== undefined ? data.appliedDate : existing?.appliedDate;
  if (status && status !== 'wishlist' && !appliedDate) {
    return { ...data, appliedDate: new Date() };
  }
  return data;
}

// Every query includes { user: req.user._id }, so users can only ever see or change their own data.
async function findOwned(req) {
  const application = await Application.findOne({ _id: req.validated.params.id, user: req.user._id });
  if (!application) throw ApiError.notFound('Application not found');
  return application;
}

// GET /api/applications?status=&priority=&search=&sort=&page=&limit=
async function listApplications(req, res) {
  const { status, priority, search, sort, page, limit } = req.validated.query;

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: regex }, { role: regex }, { location: regex }];
  }

  // Run the page query and the total count at the same time.
  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// GET /api/applications/:id
async function getApplication(req, res) {
  const application = await findOwned(req);
  res.json({ success: true, data: application });
}

// POST /api/applications
async function createApplication(req, res) {
  const data = withAutoAppliedDate(req.validated.body);
  const application = await Application.create({ ...data, user: req.user._id });
  res.status(201).json({ success: true, data: application });
}

// PATCH /api/applications/:id
async function updateApplication(req, res) {
  const application = await findOwned(req);
  const updates = withAutoAppliedDate(req.validated.body, application);

  application.set(updates);
  await application.save(); // save() runs schema validation again

  res.json({ success: true, data: application });
}

// DELETE /api/applications/:id
async function deleteApplication(req, res) {
  const application = await findOwned(req);
  await application.deleteOne();
  res.json({ success: true, message: 'Application deleted', data: { id: application._id } });
}

// GET /api/applications/stats
async function getStats(req, res) {
  const userId = req.user._id;
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [grouped, upcomingDeadlines, recent] = await Promise.all([
    // Count applications per status in a single database round trip.
    Application.aggregate([{ $match: { user: userId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.find({
      user: userId,
      deadline: { $gte: now, $lte: inSevenDays },
      status: { $nin: ['offer', 'rejected'] },
    })
      .sort({ deadline: 1 })
      .limit(5)
      .select('company role deadline status priority')
      .lean(),
    Application.find({ user: userId }).sort({ updatedAt: -1 }).limit(5).select('company role status updatedAt').lean(),
  ]);

  // Make sure every status appears, even with a count of 0.
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  grouped.forEach(({ _id, count }) => {
    byStatus[_id] = count;
  });

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const submitted = total - byStatus.wishlist; // everything actually sent out
  const responded = byStatus.oa + byStatus.interview + byStatus.offer + byStatus.rejected;

  res.json({
    success: true,
    data: {
      total,
      byStatus,
      active: submitted - byStatus.offer - byStatus.rejected,
      responseRate: submitted ? Math.round((responded / submitted) * 100) : 0,
      upcomingDeadlines,
      recent,
    },
  });
}

module.exports = {
  listApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  getStats,
};
