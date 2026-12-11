const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true, // creates a unique index, so two users can't share an email
      lowercase: true,
      trim: true,
    },
    // select: false -> the password hash is never returned by queries unless asked for explicitly
    password: { type: String, required: true, minlength: 8, select: false },
  },
  { timestamps: true },
);

// Hash the password before saving, but only when it was created or changed.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Shape of the user object we send to the client (never includes the password).
userSchema.methods.toPublicJSON = function toPublicJSON() {
  return { id: this._id, name: this.name, email: this.email, createdAt: this.createdAt };
};

module.exports = mongoose.model('User', userSchema);
