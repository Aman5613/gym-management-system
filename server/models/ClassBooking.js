const mongoose = require('mongoose');

const classBookingSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GymClass',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['booked', 'waitlist', 'cancelled'],
      default: 'booked',
    },
  },
  {
    timestamps: true,
  }
);

classBookingSchema.index({ classId: 1, userId: 1 });
classBookingSchema.index({ classId: 1, status: 1, createdAt: 1 });

module.exports = mongoose.model('ClassBooking', classBookingSchema);
