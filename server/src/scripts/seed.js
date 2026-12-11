// Fills the database with a demo user and sample applications.
// Run with: npm run seed   (login: demo@hiretrack.dev / demo1234)
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const { Application } = require('../models/Application');

const day = 24 * 60 * 60 * 1000;
const inDays = (n) => new Date(Date.now() + n * day);

const samples = [
  {
    company: 'Nimbus Labs',
    role: 'Software Developer Intern',
    status: 'interview',
    priority: 'high',
    workMode: 'remote',
    location: 'Remote',
    appliedDate: inDays(-12),
    deadline: inDays(2),
    notes: 'Technical round on MERN stack.',
  },
  {
    company: 'Orbit Analytics',
    role: 'Data Engineer Intern',
    status: 'applied',
    priority: 'high',
    workMode: 'hybrid',
    location: 'Bangalore',
    appliedDate: inDays(-5),
  },
  {
    company: 'Pixelforge',
    role: 'Frontend Intern',
    status: 'oa',
    priority: 'medium',
    workMode: 'remote',
    location: 'Remote',
    appliedDate: inDays(-8),
    deadline: inDays(4),
    notes: 'Online assessment: 2 DSA + 1 React task.',
  },
  {
    company: 'Quanta Pay',
    role: 'Backend Intern',
    status: 'wishlist',
    priority: 'high',
    workMode: 'onsite',
    location: 'Pune',
    deadline: inDays(6),
  },
  {
    company: 'Greenleaf AI',
    role: 'ML Intern',
    status: 'rejected',
    priority: 'medium',
    workMode: 'remote',
    location: 'Remote',
    appliedDate: inDays(-30),
  },
  {
    company: 'Skyline Cloud',
    role: 'DevOps Intern',
    status: 'offer',
    priority: 'high',
    workMode: 'hybrid',
    location: 'Hyderabad',
    appliedDate: inDays(-40),
    stipend: '₹30,000/month',
  },
  {
    company: 'Lumen Health',
    role: 'Full Stack Intern',
    status: 'applied',
    priority: 'low',
    workMode: 'remote',
    location: 'Remote',
    appliedDate: inDays(-2),
  },
  {
    company: 'Vertex Robotics',
    role: 'AI Research Intern',
    status: 'wishlist',
    priority: 'medium',
    workMode: 'onsite',
    location: 'Delhi',
  },
];

async function seed() {
  await connectDB(env.mongoUri);

  await User.deleteOne({ email: 'demo@hiretrack.dev' });
  const user = await User.create({ name: 'Demo User', email: 'demo@hiretrack.dev', password: 'demo1234' });

  await Application.deleteMany({ user: user._id });
  await Application.insertMany(samples.map((s) => ({ ...s, user: user._id })));

  console.log(`Seeded ${samples.length} applications for demo@hiretrack.dev (password: demo1234)`);
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error(err);
  await disconnectDB();
  process.exit(1);
});
