const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Subscription = require('../models/Subscription');
const { generateUniqueReferralCode, generateUniqueQrToken } = require('../utils/generateCode');
const { sendWelcomeEmail } = require('../utils/emailTemplates');

const ALLOWED_ROLES = ['member', 'trainer', 'staff'];
const FILTER_ROLES = ['admin', 'staff', 'trainer', 'member'];

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeUser = (user) => {
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.passwordHash;
  return obj;
};

const attachSubscriptions = async (users) => {
  const memberIds = users
    .filter((u) => u.role === 'member')
    .map((u) => u._id);

  if (memberIds.length === 0) {
    return users.map((u) => ({
      ...sanitizeUser(u),
      subscriptionStatus: 'none',
      subscriptionEndDate: null,
      activePackageName: null,
    }));
  }

  const subscriptions = await Subscription.find({ userId: { $in: memberIds } })
    .populate('packageId', 'name')
    .sort({ createdAt: -1 })
    .lean();

  const latestByUser = new Map();
  for (const sub of subscriptions) {
    const key = String(sub.userId);
    if (!latestByUser.has(key)) {
      latestByUser.set(key, sub);
    }
  }

  return users.map((u) => {
    const clean = sanitizeUser(u);
    if (clean.role !== 'member') {
      return {
        ...clean,
        subscriptionStatus: 'none',
        subscriptionEndDate: null,
        activePackageName: null,
      };
    }

    const latestSub = latestByUser.get(String(clean._id));
    if (!latestSub) {
      return {
        ...clean,
        subscriptionStatus: 'none',
        subscriptionEndDate: null,
        activePackageName: null,
      };
    }

    const effectiveStatus =
      latestSub.status === 'active' && new Date(latestSub.endDate) < new Date()
        ? 'expired'
        : latestSub.status;

    return {
      ...clean,
      subscriptionStatus: effectiveStatus,
      subscriptionEndDate: latestSub.endDate,
      activePackageName: latestSub.packageId?.name || null,
    };
  });
};

exports.getUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const query = {};

    if (role && FILTER_ROLES.includes(String(role).toLowerCase())) {
      query.role = String(role).toLowerCase();
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const users = await User.find(query)
      .select('-passwordHash')
      .populate('assignedTrainer', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const enrichedUsers = await attachSubscriptions(users);

    return res.json({
      success: true,
      users: enrichedUsers,
    });
  } catch (error) {
    next(error);
  }
};

exports.getTrainers = async (req, res, next) => {
  try {
    const trainers = await User.find({ role: 'trainer', status: 'active' })
      .select('_id name email')
      .sort({ name: 1 })
      .lean();

    return res.json({
      success: true,
      trainers: trainers.map((t) => ({
        _id: t._id,
        id: String(t._id),
        name: t.name,
        email: t.email,
      })),
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyMembers = async (req, res, next) => {
  try {
    const members = await User.find({
      role: 'member',
      assignedTrainer: req.user._id,
    })
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();

    const enrichedMembers = await attachSubscriptions(members);

    return res.json({
      success: true,
      members: enrichedMembers,
    });
  } catch (error) {
    next(error);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, phone, password, role = 'member', assignedTrainer } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const targetRole = String(role).toLowerCase();
    if (!ALLOWED_ROLES.includes(targetRole)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be member, trainer, or staff',
      });
    }

    if (req.user.role === 'staff' && targetRole !== 'member') {
      return res.status(403).json({
        success: false,
        message: 'Staff can only onboard members',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    let trainerId = null;
    if (targetRole === 'member' && assignedTrainer) {
      if (!mongoose.Types.ObjectId.isValid(assignedTrainer)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid trainer ID',
        });
      }
      const trainer = await User.findOne({
        _id: assignedTrainer,
        role: 'trainer',
        status: 'active',
      });
      if (!trainer) {
        return res.status(404).json({
          success: false,
          message: 'Active trainer not found',
        });
      }
      trainerId = trainer._id;
    }

    const [passwordHash, referralCode, qrToken] = await Promise.all([
      bcrypt.hash(String(password), 10),
      generateUniqueReferralCode(),
      generateUniqueQrToken(),
    ]);

    const createdUser = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : undefined,
      passwordHash,
      role: targetRole,
      referralCode,
      qrToken,
      assignedTrainer: trainerId,
      isProfileComplete: true,
    });

    await Wallet.create({ userId: createdUser._id });

    sendWelcomeEmail({
      to: createdUser.email,
      name: createdUser.name,
      referralCode: createdUser.referralCode,
    }).catch((err) => {
      console.error('Non-blocking welcome email error:', err.message);
    });

    const populated = await User.findById(createdUser._id)
      .select('-passwordHash')
      .populate('assignedTrainer', 'name email')
      .lean();

    return res.status(201).json({
      success: true,
      user: {
        ...populated,
        subscriptionStatus: 'none',
        subscriptionEndDate: null,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user._id.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account',
      });
    }

    user.status = user.status === 'active' ? 'inactive' : 'active';
    await user.save();

    return res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.assignTrainer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const trainerInput = req.body.trainerId ?? req.body.assignedTrainer ?? null;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid member ID' });
    }

    const member = await User.findById(id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    if (member.role !== 'member') {
      return res.status(400).json({
        success: false,
        message: 'Trainers can only be assigned to members',
      });
    }

    if (!trainerInput) {
      member.assignedTrainer = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(trainerInput)) {
        return res.status(400).json({ success: false, message: 'Invalid trainer ID' });
      }
      const trainer = await User.findOne({
        _id: trainerInput,
        role: 'trainer',
        status: 'active',
      });
      if (!trainer) {
        return res.status(404).json({
          success: false,
          message: 'Active trainer not found',
        });
      }
      member.assignedTrainer = trainer._id;
    }

    await member.save();

    const updated = await User.findById(member._id)
      .select('-passwordHash')
      .populate('assignedTrainer', 'name email')
      .lean();

    return res.json({
      success: true,
      user: updated,
    });
  } catch (error) {
    next(error);
  }
};
