const { z } = require('zod');
const mongoose = require('mongoose');
const { STATUSES, JOB_TYPES, WORK_MODES, PRIORITIES } = require('../models/Application');

// ---------- Reusable pieces ----------

// Accepts a date string, or "" / null meaning "no date".
const optionalDate = z.preprocess(
  (value) => (value === '' || value === undefined ? null : value),
  z.coerce.date({ message: 'Must be a valid date' }).nullable(),
);

// Accepts "" or a full http(s) URL.
const optionalUrl = z
  .string()
  .trim()
  .refine((value) => value === '' || /^https?:\/\/\S+\.\S+/.test(value), {
    message: 'Must be a valid URL starting with http:// or https://',
  });

const objectId = z.string().refine((value) => mongoose.isValidObjectId(value), {
  message: 'Invalid id',
});

// ---------- Auth ----------

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

// ---------- Applications ----------

const applicationFields = {
  company: z.string().trim().min(1, 'Company is required').max(100),
  role: z.string().trim().min(1, 'Role is required').max(100),
  status: z.enum(STATUSES),
  jobType: z.enum(JOB_TYPES),
  workMode: z.enum(WORK_MODES),
  location: z.string().trim().max(100),
  jobUrl: optionalUrl,
  stipend: z.string().trim().max(50),
  priority: z.enum(PRIORITIES),
  appliedDate: optionalDate,
  deadline: optionalDate,
  notes: z.string().max(2000, 'Notes can be at most 2000 characters'),
};

// Create: company + role required, everything else optional (model defaults fill the gaps).
const createApplicationSchema = z.object(applicationFields).partial().required({ company: true, role: true }).strict(); // reject unknown fields such as "user" so nobody can assign records to another user

// Update: any subset of fields, but at least one.
const updateApplicationSchema = z
  .object(applicationFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' });

const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'deadline', 'company', 'updated']).default('updated'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const idParamSchema = z.object({ id: objectId });

module.exports = {
  registerSchema,
  loginSchema,
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
  idParamSchema,
};
