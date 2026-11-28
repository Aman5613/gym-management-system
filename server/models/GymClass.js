const mongoose = require('mongoose');

const gymClassSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Class title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trainer is required'],
    },
    scheduleTime: {
      type: Date,
      required: [true, 'Schedule time is required'],
    },
    durationMins: {
      type: Number,
      default: 60,
      min: 1,
    },
    capacity: {
      type: Number,
      default: 20,
      min: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('GymClass', gymClassSchema);
