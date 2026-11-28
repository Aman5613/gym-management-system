const Attendance = require('../models/Attendance');
const Coupon = require('../models/Coupon');
const Payment = require('../models/Payment');
const Referral = require('../models/Referral');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const Wallet = require('../models/Wallet');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const getAdminAnalytics = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysFromNow = new Date(startOfToday);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    sevenDaysFromNow.setHours(23, 59, 59, 999);

    const todayDateKey = new Date().toISOString().slice(0, 10);

    const [
      revenueAgg,
      pendingPaymentsCount,
      activeMembersCount,
      expiredSubscriptionsCount,
      trainersCount,
      staffCount,
      referralsCredited,
      referralsPending,
      todayCheckIns,
      expiringSoon,
      topCoupons,
    ] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'success' } },
        { $group: { _id: null, total: { $sum: '$finalPaid' } } },
      ]),
      Payment.countDocuments({ status: 'pending_verification' }),
      Subscription.countDocuments({ status: 'active' }),
      Subscription.countDocuments({ status: 'expired' }),
      User.countDocuments({ role: 'trainer', status: 'active' }),
      User.countDocuments({ role: 'staff', status: 'active' }),
      Referral.countDocuments({ status: 'credited' }),
      Referral.countDocuments({ status: 'pending' }),
      Attendance.countDocuments({ dateKey: todayDateKey }),
      Subscription.find({
        status: 'active',
        endDate: { $gte: startOfToday, $lte: sevenDaysFromNow },
      })
        .populate('userId', 'name email phone')
        .populate('packageId', 'name')
        .sort({ endDate: 1 }),
      Coupon.find().sort({ usedCount: -1 }).limit(5),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;

    return res.json({
      success: true,
      totalRevenue,
      pendingPaymentsCount,
      activeMembersCount,
      expiredSubscriptionsCount,
      trainersCount,
      staffCount,
      referralsCredited,
      referralsPending,
      todayCheckIns,
      expiringSoon,
      topCoupons,
    });
  } catch (error) {
    next(error);
  }
};

const getMemberAnalytics = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const monthPrefix = now.toISOString().slice(0, 7); // YYYY-MM

    const [
      activeSubscription,
      walletDoc,
      referralCount,
      creditedReferrals,
      monthCheckIns,
    ] = await Promise.all([
      Subscription.findOne({ userId, status: 'active' })
        .populate('packageId', 'name durationDays price')
        .sort({ endDate: -1 }),
      Wallet.findOne({ userId }),
      Referral.countDocuments({ referrerId: userId }),
      Referral.countDocuments({ referrerId: userId, status: 'credited' }),
      Attendance.countDocuments({
        userId,
        dateKey: { $regex: `^${monthPrefix}` },
      }),
    ]);

    let daysLeft = 0;
    if (activeSubscription && activeSubscription.endDate) {
      daysLeft = Math.max(
        0,
        Math.ceil((new Date(activeSubscription.endDate) - startOfToday) / MS_PER_DAY)
      );
    }

    return res.json({
      success: true,
      activeSubscription: activeSubscription || null,
      daysLeft,
      wallet: {
        balance: walletDoc ? walletDoc.balance : 0,
        lockedBalance: walletDoc ? walletDoc.lockedBalance : 0,
      },
      referralCount,
      creditedReferrals,
      monthCheckIns,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminAnalytics,
  getMemberAnalytics,
};
