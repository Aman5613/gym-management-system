const mongoose = require('mongoose');
const GymClass = require('../models/GymClass');
const ClassBooking = require('../models/ClassBooking');
const User = require('../models/User');

exports.getClasses = async (req, res, next) => {
  try {
    const classes = await GymClass.find()
      .populate('trainerId', 'name')
      .sort({ scheduleTime: -1 })
      .lean();

    const classIds = classes.map((c) => c._id);
    const activeBookings = await ClassBooking.find({
      classId: { $in: classIds },
      status: { $in: ['booked', 'waitlist'] },
    }).lean();

    const statsByClass = new Map();
    const userStatusByClass = new Map();
    const currentUserId = String(req.user._id);

    for (const booking of activeBookings) {
      const cId = String(booking.classId);
      if (!statsByClass.has(cId)) {
        statsByClass.set(cId, { bookedCount: 0, waitlistCount: 0 });
      }
      const stats = statsByClass.get(cId);
      if (booking.status === 'booked') {
        stats.bookedCount += 1;
      } else if (booking.status === 'waitlist') {
        stats.waitlistCount += 1;
      }

      if (String(booking.userId) === currentUserId) {
        userStatusByClass.set(cId, booking.status);
      }
    }

    const enrichedClasses = classes.map((c) => {
      const cId = String(c._id);
      const stats = statsByClass.get(cId) || { bookedCount: 0, waitlistCount: 0 };
      return {
        ...c,
        bookedCount: stats.bookedCount,
        waitlistCount: stats.waitlistCount,
        myBookingStatus: userStatusByClass.get(cId) || null,
      };
    });

    return res.json({ success: true, classes: enrichedClasses });
  } catch (error) {
    next(error);
  }
};

exports.createClass = async (req, res, next) => {
  try {
    const { title, description, trainerId, scheduleTime, durationMins, capacity, isActive } =
      req.body;

    const resolvedTrainerId =
      req.user.role === 'trainer' ? req.user._id : trainerId || req.user._id;

    if (!title || !scheduleTime || !resolvedTrainerId) {
      return res.status(400).json({
        success: false,
        message: 'Title, scheduleTime, and trainerId are required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(resolvedTrainerId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid trainerId',
      });
    }

    const trainer = await User.findById(resolvedTrainerId).select('_id role');
    if (!trainer) {
      return res.status(404).json({
        success: false,
        message: 'Trainer not found',
      });
    }

    const parsedDate = new Date(scheduleTime);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid scheduleTime',
      });
    }

    const gymClass = await GymClass.create({
      title: String(title).trim(),
      description: description !== undefined ? String(description).trim() : '',
      trainerId: resolvedTrainerId,
      scheduleTime: parsedDate,
      ...(durationMins !== undefined && { durationMins: Number(durationMins) }),
      ...(capacity !== undefined && { capacity: Number(capacity) }),
      ...(isActive !== undefined && { isActive: Boolean(isActive) }),
    });

    const populated = await GymClass.findById(gymClass._id).populate('trainerId', 'name').lean();

    return res.status(201).json({
      success: true,
      message: 'Class created successfully',
      gymClass: {
        ...populated,
        bookedCount: 0,
        waitlistCount: 0,
        myBookingStatus: null,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteClass = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid class ID' });
    }

    const gymClass = await GymClass.findByIdAndDelete(id);
    if (!gymClass) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    await ClassBooking.deleteMany({ classId: id });

    return res.json({
      success: true,
      message: 'Class deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

exports.bookClass = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid class ID' });
    }

    const gymClass = await GymClass.findById(id);
    if (!gymClass || !gymClass.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Class not found or inactive',
      });
    }

    const existingActive = await ClassBooking.findOne({
      classId: id,
      userId: req.user._id,
      status: { $in: ['booked', 'waitlist'] },
    });

    if (existingActive) {
      return res.status(400).json({
        success: false,
        message: `You are already ${existingActive.status} for this class`,
      });
    }

    const bookedCount = await ClassBooking.countDocuments({
      classId: id,
      status: 'booked',
    });

    const status = bookedCount < gymClass.capacity ? 'booked' : 'waitlist';

    const booking = await ClassBooking.create({
      classId: id,
      userId: req.user._id,
      status,
    });

    return res.status(201).json({
      success: true,
      message:
        status === 'booked'
          ? 'Class booked successfully'
          : 'Class is full; you have been added to the waitlist',
      booking,
      status,
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid class ID' });
    }

    const booking = await ClassBooking.findOne({
      classId: id,
      userId: req.user._id,
      status: { $in: ['booked', 'waitlist'] },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Active booking not found for this class',
      });
    }

    const previousStatus = booking.status;
    booking.status = 'cancelled';
    await booking.save();

    let promotedBooking = null;
    if (previousStatus === 'booked') {
      promotedBooking = await ClassBooking.findOneAndUpdate(
        { classId: id, status: 'waitlist' },
        { $set: { status: 'booked' } },
        { sort: { createdAt: 1 }, new: true }
      );
    }

    return res.json({
      success: true,
      message: 'Booking cancelled successfully',
      promotedUserId: promotedBooking ? promotedBooking.userId : null,
    });
  } catch (error) {
    next(error);
  }
};
