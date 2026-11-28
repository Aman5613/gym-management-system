const mongoose = require('mongoose');
const PlanAssignment = require('../models/PlanAssignment');
const User = require('../models/User');

exports.getMyPlans = async (req, res, next) => {
  try {
    const plans = await PlanAssignment.find({ memberId: req.user._id })
      .populate('trainerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, plans });
  } catch (error) {
    next(error);
  }
};

exports.getTrainerPlans = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { trainerId: req.user._id };

    const plans = await PlanAssignment.find(filter)
      .populate('memberId', 'name email')
      .populate('trainerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, plans });
  } catch (error) {
    next(error);
  }
};

exports.createPlan = async (req, res, next) => {
  try {
    const { memberId, type, title, details } = req.body;

    if (!memberId || !type || !title || !details) {
      return res.status(400).json({
        success: false,
        message: 'memberId, type, title, and details are required',
      });
    }

    if (!['workout', 'diet'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type must be workout or diet',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid memberId',
      });
    }

    const member = await User.findById(memberId).select('_id role');
    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Member not found',
      });
    }

    const plan = await PlanAssignment.create({
      memberId,
      trainerId: req.user._id,
      type,
      title: String(title).trim(),
      details: String(details).trim(),
    });

    const populated = await PlanAssignment.findById(plan._id)
      .populate('memberId', 'name email')
      .populate('trainerId', 'name')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Plan assigned successfully',
      plan: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.deletePlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID' });
    }

    const plan = await PlanAssignment.findById(id);
    if (!plan) {
      return res.status(404).json({ success: false, message: 'Plan not found' });
    }

    if (req.user.role !== 'admin' && String(plan.trainerId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete plans you created',
      });
    }

    await plan.deleteOne();

    return res.json({
      success: true,
      message: 'Plan deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
