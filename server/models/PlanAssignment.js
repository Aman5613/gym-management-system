const mongoose = require('mongoose');

const planAssignmentSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Member is required'],
      index: true,
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trainer is required'],
    },
    type: {
      type: String,
      enum: ['workout', 'diet'],
      required: [true, 'Plan type is required'],
    },
    title: {
      type: String,
      required: [true, 'Plan title is required'],
      trim: true,
    },
    details: {
      type: String,
      required: [true, 'Plan details are required'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('PlanAssignment', planAssignmentSchema);
