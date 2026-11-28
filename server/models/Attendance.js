const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      trim: true,
    },
    checkInTime: {
      type: Date,
      default: Date.now,
    },
    method: {
      type: String,
      enum: ['qr_static', 'qr_rotating', 'manual'],
      required: true,
    },
    isExpiredOverride: {
      type: Boolean,
      default: false,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    distanceMeters: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
