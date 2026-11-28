const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Subscription = require('../models/Subscription');
const SystemSetting = require('../models/SystemSetting');
const User = require('../models/User');
const { calculateDistanceMeters } = require('../utils/geoDistance');

const { DEFAULT_SETTINGS } = SystemSetting;

const getJwtSecret = () => process.env.JWT_SECRET || 'secret';

const getTodayDateKey = () => new Date().toISOString().slice(0, 10);

const getStaticDoorToken = () =>
  'GYM_DOOR_STATIC_' +
  crypto
    .createHmac('sha256', getJwtSecret())
    .update('static-door-qr')
    .digest('hex')
    .slice(0, 16);

const getSettings = async (keys) => {
  const docs = await SystemSetting.find({ key: { $in: keys } });
  const result = {};
  keys.forEach((key) => {
    result[key] = DEFAULT_SETTINGS[key];
  });
  docs.forEach((doc) => {
    result[doc.key] = doc.value;
  });
  return result;
};

exports.getDoorQr = async (req, res, next) => {
  try {
    const { qrMode } = await getSettings(['qrMode']);
    const mode = qrMode === 'rotating' ? 'rotating' : 'static';

    if (mode === 'static') {
      return res.json({
        success: true,
        qrMode: 'static',
        qrToken: getStaticDoorToken(),
      });
    }

    const qrToken = jwt.sign({ type: 'door_qr' }, getJwtSecret(), {
      expiresIn: '60s',
    });

    return res.json({
      success: true,
      qrMode: 'rotating',
      qrToken,
      refreshSeconds: 45,
    });
  } catch (error) {
    next(error);
  }
};

exports.scanAttendance = async (req, res, next) => {
  try {
    const { qrToken, lat, lng } = req.body;

    if (!qrToken || typeof qrToken !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'qrToken is required.',
      });
    }

    const { qrMode, gymLat, gymLng, geoRadiusMeters } = await getSettings([
      'qrMode',
      'gymLat',
      'gymLng',
      'geoRadiusMeters',
    ]);

    const mode = qrMode === 'rotating' ? 'rotating' : 'static';
    let method;

    if (mode === 'static') {
      if (qrToken.trim() !== getStaticDoorToken()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid door QR code.',
        });
      }
      method = 'qr_static';
    } else {
      try {
        const decoded = jwt.verify(qrToken.trim(), getJwtSecret());
        if (!decoded || decoded.type !== 'door_qr') {
          return res.status(400).json({
            success: false,
            message: 'Invalid door QR code.',
          });
        }
      } catch (err) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired door QR code.',
        });
      }
      method = 'qr_rotating';
    }

    const parsedGymLat = Number(gymLat);
    const parsedGymLng = Number(gymLng);
    const allowedRadius = Number(geoRadiusMeters) || DEFAULT_SETTINGS.geoRadiusMeters;

    if (parsedGymLat === 0 && parsedGymLng === 0) {
      return res.status(400).json({
        success: false,
        message: 'Gym location is not configured by Admin.',
      });
    }

    const hasCoords =
      lat !== undefined &&
      lat !== null &&
      lat !== '' &&
      lng !== undefined &&
      lng !== null &&
      lng !== '';
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (!hasCoords || !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid latitude and longitude are required.',
      });
    }

    const distance = calculateDistanceMeters(
      parsedLat,
      parsedLng,
      parsedGymLat,
      parsedGymLng
    );

    if (distance > allowedRadius) {
      return res.status(403).json({
        success: false,
        message: `Outside gym geofence (${Math.round(distance)}m away, allowed ${allowedRadius}m).`,
      });
    }

    if (req.user.role === 'member') {
      const activeSub = await Subscription.findOne({
        userId: req.user._id,
        status: 'active',
        endDate: { $gte: new Date() },
      });

      if (!activeSub) {
        return res.status(403).json({
          success: false,
          message:
            'Your subscription has expired. Please renew or ask Staff/Trainer to mark attendance.',
        });
      }
    }

    const dateKey = getTodayDateKey();
    const existing = await Attendance.findOne({
      userId: req.user._id,
      dateKey,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Attendance already marked for today.',
      });
    }

    const attendance = await Attendance.create({
      userId: req.user._id,
      dateKey,
      method,
      distanceMeters: Math.round(distance),
    });

    return res.status(201).json({
      success: true,
      message: 'Attendance marked successfully',
      attendance,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Attendance already marked for today.',
      });
    }
    next(error);
  }
};

exports.manualAttendance = async (req, res, next) => {
  try {
    const { userId } = req.body;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required.',
      });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    let isExpiredOverride = false;
    let warning = null;

    if (targetUser.role === 'member') {
      const activeSub = await Subscription.findOne({
        userId: targetUser._id,
        status: 'active',
        endDate: { $gte: new Date() },
      });

      if (!activeSub) {
        isExpiredOverride = true;
        warning =
          'Member subscription is expired or inactive. Attendance marked via override.';
      }
    }

    const dateKey = getTodayDateKey();
    const existing = await Attendance.findOne({
      userId: targetUser._id,
      dateKey,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Attendance already marked for today.',
      });
    }

    const attendance = await Attendance.create({
      userId: targetUser._id,
      dateKey,
      method: 'manual',
      isExpiredOverride,
      markedBy: req.user._id,
    });

    const response = {
      success: true,
      message: 'Attendance marked manually',
      attendance,
    };

    if (warning) {
      response.warning = warning;
    }

    return res.status(201).json(response);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Attendance already marked for today.',
      });
    }
    next(error);
  }
};

exports.getMyAttendance = async (req, res, next) => {
  try {
    const attendance = await Attendance.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    return res.json({
      success: true,
      attendance,
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllAttendance = async (req, res, next) => {
  try {
    const attendance = await Attendance.find()
      .populate('userId', 'name email role')
      .populate('markedBy', 'name')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      attendance,
    });
  } catch (error) {
    next(error);
  }
};
