const mongoose = require('mongoose');

// Allowed values live here so the model, validators and tests share one source of truth.
const STATUSES = ['wishlist', 'applied', 'oa', 'interview', 'offer', 'rejected'];
const JOB_TYPES = ['internship', 'full-time', 'part-time', 'contract'];
const WORK_MODES = ['remote', 'onsite', 'hybrid'];
const PRIORITIES = ['low', 'medium', 'high'];

const applicationSchema = new mongoose.Schema(
  {
    // Every application belongs to exactly one user.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'wishlist' },
    jobType: { type: String, enum: JOB_TYPES, default: 'internship' },
    workMode: { type: String, enum: WORK_MODES, default: 'remote' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobUrl: { type: String, trim: true, default: '' },
    stipend: { type: String, trim: true, maxlength: 50, default: '' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    appliedDate: { type: Date, default: null },
    deadline: { type: Date, default: null },
    notes: { type: String, maxlength: 2000, default: '' },
  },
  { timestamps: true },
);

// Compound indexes for the queries the dashboard and list page run most often.
applicationSchema.index({ user: 1, status: 1 });
applicationSchema.index({ user: 1, updatedAt: -1 });

const Application = mongoose.model('Application', applicationSchema);

module.exports = { Application, STATUSES, JOB_TYPES, WORK_MODES, PRIORITIES };
