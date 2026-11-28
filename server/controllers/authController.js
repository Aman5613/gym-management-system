const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Referral = require('../models/Referral');
const { generateUniqueReferralCode, generateUniqueQrToken } = require('../utils/generateCode');
const { sendWelcomeEmail } = require('../utils/emailTemplates');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const sanitizeUser = (user) => {
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  const hasPassword = Boolean(obj.passwordHash);
  delete obj.passwordHash;
  return { ...obj, hasPassword };
};

const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const triggerWelcomeEmail = ({ to, name, referralCode }) => {
  try {
    Promise.resolve(sendWelcomeEmail({ to, name, referralCode })).catch((err) => {
      console.error('Failed to send welcome email:', err.message);
    });
  } catch (err) {
    console.error('Failed to trigger welcome email:', err.message);
  }
};

const ensureWallet = async (userId) => {
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    wallet = await Wallet.create({ userId });
  }
  return wallet;
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, referralCode } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and phone are required',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    let referrer = null;
    if (referralCode && String(referralCode).trim()) {
      const normalizedRefCode = String(referralCode).trim().toUpperCase();
      referrer = await User.findOne({ referralCode: normalizedRefCode });
      if (!referrer) {
        return res.status(400).json({
          success: false,
          message: 'Invalid referral code',
        });
      }
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [newReferralCode, qrToken] = await Promise.all([
      generateUniqueReferralCode(),
      generateUniqueQrToken(),
    ]);

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      passwordHash,
      role: 'member',
      referralCode: newReferralCode,
      referredBy: referrer ? referrer._id : null,
      isProfileComplete: true,
      qrToken,
    });

    const wallet = await Wallet.create({ userId: user._id });

    if (referrer) {
      await Referral.create({
        referrerId: referrer._id,
        referredUserId: user._id,
        rewardAmount: 0,
        status: 'pending',
      });
    }

    triggerWelcomeEmail({
      to: user.email,
      name: user.name,
      referralCode: user.referralCode,
    });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
      wallet: {
        balance: wallet.balance,
        lockedBalance: wallet.lockedBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive. Please contact support.',
      });
    }

    if (!user.passwordHash) {
      return res.status(400).json({
        success: false,
        message:
          'This account uses Google Sign-In. Please log in with Google or set a password in your profile.',
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const wallet = await ensureWallet(user._id);
    const token = signToken(user);

    return res.json({
      success: true,
      token,
      user: sanitizeUser(user),
      wallet: {
        balance: wallet.balance,
        lockedBalance: wallet.lockedBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.googleLogin = async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({
        success: false,
        message: 'Google credential is required',
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(400).json({
        success: false,
        message: 'Unable to verify Google account',
      });
    }

    const googleId = payload.sub;
    const normalizedEmail = String(payload.email).trim().toLowerCase();
    const name = payload.name || normalizedEmail.split('@')[0];

    let user = await User.findOne({ $or: [{ googleId }, { email: normalizedEmail }] });

    if (user) {
      if (user.status !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'Account is inactive. Please contact support.',
        });
      }
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      const [referralCode, qrToken] = await Promise.all([
        generateUniqueReferralCode(),
        generateUniqueQrToken(),
      ]);

      user = await User.create({
        name,
        email: normalizedEmail,
        googleId,
        role: 'member',
        referralCode,
        qrToken,
        isProfileComplete: false,
      });

      await Wallet.create({ userId: user._id });
    }

    const wallet = await ensureWallet(user._id);
    const token = signToken(user);

    return res.json({
      success: true,
      token,
      user: sanitizeUser(user),
      wallet: {
        balance: wallet.balance,
        lockedBalance: wallet.lockedBalance,
      },
    });
  } catch (error) {
    if (error.message && error.message.toLowerCase().includes('token')) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Google token',
      });
    }
    next(error);
  }
};

exports.completeProfile = async (req, res, next) => {
  try {
    const { phone, referralCode } = req.body;

    if (!phone || !String(phone).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isProfileComplete) {
      return res.status(400).json({
        success: false,
        message: 'Profile is already complete',
      });
    }

    if (referralCode && String(referralCode).trim()) {
      if (user.referredBy) {
        return res.status(400).json({
          success: false,
          message: 'Referral has already been applied to this account',
        });
      }

      const normalizedRefCode = String(referralCode).trim().toUpperCase();
      const referrer = await User.findOne({ referralCode: normalizedRefCode });
      if (!referrer) {
        return res.status(400).json({
          success: false,
          message: 'Invalid referral code',
        });
      }

      if (referrer._id.equals(user._id)) {
        return res.status(400).json({
          success: false,
          message: 'You cannot use your own referral code',
        });
      }

      user.referredBy = referrer._id;
      await Referral.create({
        referrerId: referrer._id,
        referredUserId: user._id,
        rewardAmount: 0,
        status: 'pending',
      });
    }

    user.phone = String(phone).trim();
    user.isProfileComplete = true;
    await user.save();

    triggerWelcomeEmail({
      to: user.email,
      name: user.name,
      referralCode: user.referralCode,
    });

    const wallet = await ensureWallet(user._id);

    return res.json({
      success: true,
      user: sanitizeUser(user),
      wallet: {
        balance: wallet.balance,
        lockedBalance: wallet.lockedBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const wallet = await ensureWallet(req.user._id);
    return res.json({
      success: true,
      user: req.user,
      wallet: {
        balance: wallet.balance,
        lockedBalance: wallet.lockedBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ success: false, message: 'Name cannot be empty' });
      }
      user.name = String(name).trim();
    }

    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }

    await user.save();

    return res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const hadPassword = Boolean(user.passwordHash);
    if (hadPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required',
        });
      }

      const isMatch = await bcrypt.compare(String(currentPassword), user.passwordHash);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect',
        });
      }
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();

    return res.json({
      success: true,
      message: hadPassword ? 'Password updated successfully' : 'Password set successfully',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyReferrals = async (req, res, next) => {
  try {
    const [wallet, referralDocs] = await Promise.all([
      ensureWallet(req.user._id),
      Referral.find({ referrerId: req.user._id })
        .populate('referredUserId', 'name email')
        .sort({ createdAt: -1 }),
    ]);

    const referrals = referralDocs.map((doc) => ({
      _id: doc._id,
      name: doc.referredUserId?.name || 'Unknown',
      email: doc.referredUserId?.email || '',
      status: doc.status,
      rewardAmount: doc.rewardAmount,
      createdAt: doc.createdAt,
    }));

    return res.json({
      success: true,
      referralCode: req.user.referralCode,
      wallet: {
        balance: wallet.balance,
        lockedBalance: wallet.lockedBalance,
      },
      referrals,
    });
  } catch (error) {
    next(error);
  }
};
