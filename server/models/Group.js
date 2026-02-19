const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a group name'],
    trim: true,
    unique: true,
    maxlength: [50, 'Group name cannot be more than 50 characters']
  },
  pin: {
    type: String,
    required: [true, 'Please provide a group PIN'],
    minlength: 4,
    maxlength: 10
  },
  description: {
    type: String,
    maxlength: 200
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['student', 'teacher', 'cr', 'admin'], // Added 'admin' for creator
      default: 'student'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Remove the separate admins array since we'll use role-based permissions
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure group name is unique and pin is not empty
groupSchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('Group', groupSchema);