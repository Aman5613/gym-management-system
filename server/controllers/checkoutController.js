const mongoose = require('mongoose');
const Package = require('../models/Package');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const Referral = require('../models/Referral');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const CouponUsage = require('../models/CouponUsage');
const SystemSetting = require('../models/SystemSetting');
const { DEFAULT_SETTINGS } = require('../models/SystemSetting');
const { validateCouponForUser } = require('./couponController');
const { uploadPaymentScreenshot } = require('../config/imagekit');
const { buildUpiLink } = require('../utils/upiQr');
const {
  sendPackagePurchaseEmail,
  sendReferralBonusEmail,
  sendPaymentSubmittedEmail,
  sendPaymentRejectedEmail,
} = require('../utils/emailTemplates');

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const UTR_REGEX = /^[A-Z0-9]{8,22}$/;

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const sessionOpts = (session) => (session ? { session } : {});

const runWithOptionalTransaction = async (work) => {
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    const result = await work(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    if (session && session.inTransaction()) {
      await session.abortTransaction().catch(() => {});
    }
    const isStandaloneError =
      error?.message?.includes('Transaction numbers are only allowed on a replica set member') ||
      error?.code === 20;
    if (isStandaloneError) {
      return await work(null);
    }
    throw error;
  } finally {
    if (session) {
      await session.endSession().catch(() => {});
    }
  }
};

const getMergedSettings = async (session = null) => {
  const docs = await SystemSetting.find({}, null, sessionOpts(session));
  const merged = { ...DEFAULT_SETTINGS };
  docs.forEach((doc) => {
    merged[doc.key] = doc.value;
  });
  return merged;
};

const getOrCreateWallet = async (userId, session = null) => {
  let wallet = await Wallet.findOne({ userId }, null, sessionOpts(session));
  if (!wallet) {
    const [created] = await Wallet.create(
      [{ userId, balance: 0, lockedBalance: 0 }],
      sessionOpts(session)
    );
    wallet = created;
  }
  return wallet;
};

const calculateCheckoutPricing = async (
  { userId, packageId, couponCode, useWallet },
  session = null
) => {
  if (!packageId) {
    throw createHttpError(400, 'packageId is required');
  }

  const pkg = await Package.findById(packageId, null, sessionOpts(session));
  if (!pkg || !pkg.isActive) {
    throw createHttpError(404, 'Package not found or inactive');
  }

  const baseAmount = Number(pkg.price);
  let coupon = null;
  let couponDiscount = 0;

  if (couponCode && String(couponCode).trim()) {
    const result = await validateCouponForUser({
      code: String(couponCode).trim(),
      userId,
      orderAmount: baseAmount,
    });
    coupon = result.coupon || null;
    couponDiscount = Number(result.discount ?? result.discountAmount ?? 0);
  }

  const afterCoupon = Math.max(0, Number((baseAmount - couponDiscount).toFixed(2)));
  const wallet = await getOrCreateWallet(userId, session);
  const walletAvailable = Number(wallet.balance || 0);
  const walletUsed = useWallet
    ? Number(Math.min(walletAvailable, afterCoupon).toFixed(2))
    : 0;
  const finalPaid = Math.max(0, Number((afterCoupon - walletUsed).toFixed(2)));

  return {
    pkg,
    baseAmount,
    coupon,
    couponDiscount,
    couponCode: coupon ? coupon.code : null,
    wallet,
    walletAvailable,
    walletUsed,
    finalPaid,
  };
};

const recordCouponUsage = async (
  { couponId, userId, paymentId, discountApplied = 0 },
  session = null
) => {
  if (!couponId) return;
  const opts = sessionOpts(session);
  await Coupon.findByIdAndUpdate(couponId, { $inc: { usedCount: 1 } }, opts);
  await CouponUsage.create(
    [{ couponId, userId, paymentId, discountApplied: Number(discountApplied || 0) }],
    opts
  );
};

const createOrExtendSubscription = async ({ userId, pkg, paymentId }, session = null) => {
  const opts = sessionOpts(session);
  const now = new Date();
  const existingSub = await Subscription.findOne(
    { userId, status: 'active', endDate: { $gt: now } },
    null,
    opts
  ).sort({ endDate: -1 });

  const durationMs = Number(pkg.durationDays) * MS_PER_DAY;

  if (existingSub) {
    existingSub.endDate = new Date(existingSub.endDate.getTime() + durationMs);
    existingSub.packageId = pkg._id;
    existingSub.paymentId = paymentId;
    await existingSub.save(opts);
    return existingSub;
  }

  const startDate = now;
  const endDate = new Date(startDate.getTime() + durationMs);
  const [subscription] = await Subscription.create(
    [
      {
        userId,
        packageId: pkg._id,
        startDate,
        endDate,
        status: 'active',
        paymentId,
      },
    ],
    opts
  );
  return subscription;
};

const processPendingReferralBonus = async (
  { userId, paymentId, settings },
  session = null
) => {
  const opts = sessionOpts(session);
  const referral = await Referral.findOne(
    { referredUserId: userId, status: 'pending' },
    null,
    opts
  );
  if (!referral) return null;

  const rewardAmount = Number(
    settings.referralRewardAmount ?? DEFAULT_SETTINGS.referralRewardAmount
  );

  if (rewardAmount > 0) {
    const referrerWallet = await getOrCreateWallet(referral.referrerId, session);
    referrerWallet.balance = Number((referrerWallet.balance + rewardAmount).toFixed(2));
    await referrerWallet.save(opts);

    await WalletTransaction.create(
      [
        {
          walletId: referrerWallet._id,
          userId: referral.referrerId,
          type: 'CREDIT',
          source: 'REFERRAL_BONUS',
          amount: rewardAmount,
          referenceId: paymentId,
          description: 'Referral bonus credited on referred member first purchase',
        },
      ],
      opts
    );
  }

  referral.rewardAmount = rewardAmount;
  referral.status = 'credited';
  referral.creditedAt = new Date();
  await referral.save(opts);

  return {
    referrerId: referral.referrerId,
    referredUserId: userId,
    bonusAmount: rewardAmount,
  };
};

const dispatchCompletionEmails = ({
  userId,
  pkg,
  payment,
  subscription,
  referralInfo,
}) => {
  if (!userId || !pkg || !subscription) return;

  Promise.resolve()
    .then(async () => {
      const member = await User.findById(userId).select('name email');
      if (member && member.email) {
        await sendPackagePurchaseEmail({
          to: member.email,
          name: member.name,
          packageName: pkg.name,
          amountPaid: payment.finalPaid,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
        });
      }

      if (referralInfo && referralInfo.bonusAmount > 0) {
        const referrer = await User.findById(referralInfo.referrerId).select('name email');
        if (referrer && referrer.email) {
          await sendReferralBonusEmail({
            to: referrer.email,
            name: referrer.name,
            referredName: member ? member.name : 'Your friend',
            bonusAmount: referralInfo.bonusAmount,
          });
        }
      }
    })
    .catch((err) => {
      console.error('Non-blocking checkout email error:', err.message);
    });
};

const createPendingUpiPayment = async (
  { userId, packageId, couponCode, useWallet, paymentMode },
  session
) => {
  const opts = sessionOpts(session);
  const pricing = await calculateCheckoutPricing(
    { userId, packageId, couponCode, useWallet },
    session
  );
  const settings = await getMergedSettings(session);

  if (pricing.finalPaid > 0 && (!settings.adminUpiId || !String(settings.adminUpiId).trim())) {
    throw createHttpError(400, 'Admin UPI ID is not configured. Please contact support.');
  }

  if (pricing.walletUsed > 0) {
    if (pricing.wallet.balance < pricing.walletUsed) {
      throw createHttpError(400, 'Insufficient wallet balance');
    }
    pricing.wallet.balance = Number(
      (pricing.wallet.balance - pricing.walletUsed).toFixed(2)
    );
    pricing.wallet.lockedBalance = Number(
      (pricing.wallet.lockedBalance + pricing.walletUsed).toFixed(2)
    );
    await pricing.wallet.save(opts);
  }

  const [payment] = await Payment.create(
    [
      {
        userId,
        packageId: pricing.pkg._id,
        baseAmount: pricing.baseAmount,
        couponId: pricing.coupon ? pricing.coupon._id : null,
        couponDiscount: pricing.couponDiscount,
        walletUsed: pricing.walletUsed,
        finalPaid: pricing.finalPaid,
        paymentMode,
        status: 'awaiting_proof',
      },
    ],
    opts
  );

  if (pricing.finalPaid > 0) {
    payment.upiLink = buildUpiLink({
      upiId: settings.adminUpiId,
      payeeName: settings.adminUpiName || DEFAULT_SETTINGS.adminUpiName,
      amount: pricing.finalPaid,
      transactionNote: `Gym ${pricing.pkg.name} ${payment._id.toString().slice(-6)}`,
    });
    await payment.save(opts);
  }

  return { payment, pricing, settings };
};

const finalizeApprovedPayment = async ({
  paymentId,
  adminUserId,
  allowedStatuses,
  requiredPaymentMode = null,
}) => {
  const outcome = await runWithOptionalTransaction(async (session) => {
    const opts = sessionOpts(session);
    const payment = await Payment.findById(paymentId, null, opts);
    if (!payment) {
      throw createHttpError(404, 'Payment not found');
    }

    if (requiredPaymentMode && payment.paymentMode !== requiredPaymentMode) {
      throw createHttpError(400, `Payment must be of mode ${requiredPaymentMode}`);
    }

    if (!allowedStatuses.includes(payment.status)) {
      throw createHttpError(
        400,
        `Payment cannot be approved from status '${payment.status}'`
      );
    }

    const pkg = await Package.findById(payment.packageId, null, opts);
    if (!pkg) {
      throw createHttpError(404, 'Associated package not found');
    }

    if (payment.walletUsed > 0) {
      const wallet = await getOrCreateWallet(payment.userId, session);
      if (wallet.lockedBalance < payment.walletUsed) {
        throw createHttpError(400, 'Insufficient locked wallet balance for this payment');
      }
      wallet.lockedBalance = Number((wallet.lockedBalance - payment.walletUsed).toFixed(2));
      await wallet.save(opts);

      await WalletTransaction.create(
        [
          {
            walletId: wallet._id,
            userId: payment.userId,
            type: 'DEBIT',
            source: 'PACKAGE_PURCHASE',
            amount: payment.walletUsed,
            referenceId: payment._id,
            description: `Wallet used for ${pkg.name}`,
          },
        ],
        opts
      );
    }

    await recordCouponUsage(
      {
        couponId: payment.couponId,
        userId: payment.userId,
        paymentId: payment._id,
        discountApplied: payment.couponDiscount,
      },
      session
    );

    const subscription = await createOrExtendSubscription(
      { userId: payment.userId, pkg, paymentId: payment._id },
      session
    );

    const settings = await getMergedSettings(session);
    const referralInfo = await processPendingReferralBonus(
      { userId: payment.userId, paymentId: payment._id, settings },
      session
    );

    payment.status = 'success';
    payment.verifiedBy = adminUserId;
    await payment.save(opts);

    return { payment, pkg, subscription, referralInfo };
  });

  dispatchCompletionEmails({
    userId: outcome.payment.userId,
    pkg: outcome.pkg,
    payment: outcome.payment,
    subscription: outcome.subscription,
    referralInfo: outcome.referralInfo,
  });

  return outcome;
};

exports.previewCheckout = async (req, res, next) => {
  try {
    const { packageId, couponCode, useWallet } = req.body;
    const pricing = await calculateCheckoutPricing({
      userId: req.user._id,
      packageId,
      couponCode,
      useWallet: Boolean(useWallet),
    });

    return res.json({
      success: true,
      baseAmount: pricing.baseAmount,
      couponDiscount: pricing.couponDiscount,
      couponCode: pricing.couponCode,
      walletAvailable: pricing.walletAvailable,
      walletUsed: pricing.walletUsed,
      finalPaid: pricing.finalPaid,
    });
  } catch (error) {
    next(error);
  }
};

exports.initiateCheckout = async (req, res, next) => {
  try {
    const { packageId, couponCode, useWallet } = req.body;
    const userId = req.user._id;

    const outcome = await runWithOptionalTransaction(async (session) => {
      const opts = sessionOpts(session);
      const pricing = await calculateCheckoutPricing(
        { userId, packageId, couponCode, useWallet: Boolean(useWallet) },
        session
      );

      if (pricing.finalPaid === 0) {
        if (pricing.walletUsed > 0) {
          if (pricing.wallet.balance < pricing.walletUsed) {
            throw createHttpError(400, 'Insufficient wallet balance');
          }
          pricing.wallet.balance = Number(
            (pricing.wallet.balance - pricing.walletUsed).toFixed(2)
          );
          await pricing.wallet.save(opts);
        }

        const [payment] = await Payment.create(
          [
            {
              userId,
              packageId: pricing.pkg._id,
              baseAmount: pricing.baseAmount,
              couponId: pricing.coupon ? pricing.coupon._id : null,
              couponDiscount: pricing.couponDiscount,
              walletUsed: pricing.walletUsed,
              finalPaid: 0,
              paymentMode: 'wallet_only',
              status: 'success',
            },
          ],
          opts
        );

        if (pricing.walletUsed > 0) {
          await WalletTransaction.create(
            [
              {
                walletId: pricing.wallet._id,
                userId,
                type: 'DEBIT',
                source: 'PACKAGE_PURCHASE',
                amount: pricing.walletUsed,
                referenceId: payment._id,
                description: `Wallet used for ${pricing.pkg.name}`,
              },
            ],
            opts
          );
        }

        await recordCouponUsage(
          {
            couponId: pricing.coupon ? pricing.coupon._id : null,
            userId,
            paymentId: payment._id,
            discountApplied: pricing.couponDiscount,
          },
          session
        );

        const subscription = await createOrExtendSubscription(
          { userId, pkg: pricing.pkg, paymentId: payment._id },
          session
        );

        const settings = await getMergedSettings(session);
        const referralInfo = await processPendingReferralBonus(
          { userId, paymentId: payment._id, settings },
          session
        );

        return {
          completed: true,
          payment,
          pkg: pricing.pkg,
          subscription,
          referralInfo,
        };
      }

      const { payment } = await createPendingUpiPayment(
        {
          userId,
          packageId,
          couponCode,
          useWallet: Boolean(useWallet),
          paymentMode: 'user_online',
        },
        session
      );

      return { completed: false, payment };
    });

    if (outcome.completed) {
      dispatchCompletionEmails({
        userId,
        pkg: outcome.pkg,
        payment: outcome.payment,
        subscription: outcome.subscription,
        referralInfo: outcome.referralInfo,
      });

      return res.status(201).json({
        success: true,
        message: 'Membership activated successfully',
        payment: outcome.payment,
        subscription: outcome.subscription,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Checkout initiated. Complete UPI payment and submit proof.',
      payment: outcome.payment,
    });
  } catch (error) {
    next(error);
  }
};

exports.submitProof = async (req, res, next) => {
  try {
    const rawUtr = req.body.utrNumber ? String(req.body.utrNumber).trim().toUpperCase() : '';
    if (!UTR_REGEX.test(rawUtr)) {
      return res.status(400).json({
        success: false,
        message: 'Valid UTR number (8-22 alphanumeric characters) is required',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Payment screenshot is required',
      });
    }

    const payment = await Payment.findOne({
      _id: req.params.paymentId,
      userId: req.user._id,
    });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (payment.status !== 'awaiting_proof') {
      return res.status(400).json({
        success: false,
        message: 'Payment is not awaiting proof submission',
      });
    }

    const existingUtr = await Payment.findOne({
      utrNumber: rawUtr,
      _id: { $ne: payment._id },
    });
    if (existingUtr) {
      return res.status(409).json({
        success: false,
        message: 'This UTR number has already been submitted',
      });
    }

    const { url } = await uploadPaymentScreenshot(
      req.file.buffer,
      `payment-${payment._id}-${Date.now()}`
    );

    payment.utrNumber = rawUtr;
    payment.screenshotUrl = url;
    payment.status = 'pending_verification';
    await payment.save();

    Promise.resolve().then(async () => {
      try {
        const [member, pkg] = await Promise.all([
          User.findById(payment.userId).select('name email'),
          Package.findById(payment.packageId).select('name'),
        ]);
        if (member && member.email) {
          await sendPaymentSubmittedEmail({
            to: member.email,
            name: member.name,
            packageName: pkg?.name,
            amountPaid: payment.finalPaid,
            utrNumber: payment.utrNumber,
          });
        }
      } catch (err) {
        console.error('Non-blocking payment submitted email error:', err.message);
      }
    });

    return res.json({
      success: true,
      message: 'Payment proof submitted for verification',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

exports.createAdminWalkin = async (req, res, next) => {
  try {
    const { userId, packageId, couponCode, useWallet } = req.body;
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required',
      });
    }

    const member = await User.findById(userId);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Member not found',
      });
    }

    const { payment } = await runWithOptionalTransaction((session) =>
      createPendingUpiPayment(
        {
          userId,
          packageId,
          couponCode,
          useWallet: Boolean(useWallet),
          paymentMode: 'admin_walkin',
        },
        session
      )
    );

    return res.status(201).json({
      success: true,
      message: 'Walk-in payment created',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

exports.confirmAdminWalkin = async (req, res, next) => {
  try {
    const { payment, subscription } = await finalizeApprovedPayment({
      paymentId: req.params.paymentId,
      adminUserId: req.user._id,
      allowedStatuses: ['awaiting_proof', 'pending_verification'],
      requiredPaymentMode: 'admin_walkin',
    });

    return res.json({
      success: true,
      message: 'Walk-in payment confirmed and membership activated',
      payment,
      subscription,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ userId: req.user._id })
      .populate('packageId', 'name durationDays price')
      .populate('couponId', 'code')
      .sort({ createdAt: -1 });

    return res.json({ success: true, payments });
  } catch (error) {
    next(error);
  }
};

exports.getMyWalletTransactions = async (req, res, next) => {
  try {
    const wallet = await getOrCreateWallet(req.user._id);
    const transactions = await WalletTransaction.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    return res.json({
      success: true,
      wallet,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

exports.getAdminPayments = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const payments = await Payment.find(filter)
      .populate('userId', 'name email phone')
      .populate('packageId', 'name durationDays price')
      .populate('couponId', 'code')
      .populate('verifiedBy', 'name')
      .sort({ createdAt: -1 });

    return res.json({ success: true, payments });
  } catch (error) {
    next(error);
  }
};

exports.approvePayment = async (req, res, next) => {
  try {
    const { payment, subscription } = await finalizeApprovedPayment({
      paymentId: req.params.id,
      adminUserId: req.user._id,
      allowedStatuses: ['pending_verification'],
    });

    return res.json({
      success: true,
      message: 'Payment approved and membership activated',
      payment,
      subscription,
    });
  } catch (error) {
    next(error);
  }
};

exports.rejectPayment = async (req, res, next) => {
  try {
    const reason = req.body.reason ? String(req.body.reason).trim() : '';

    const payment = await runWithOptionalTransaction(async (session) => {
      const opts = sessionOpts(session);
      const doc = await Payment.findById(req.params.id, null, opts);
      if (!doc) {
        throw createHttpError(404, 'Payment not found');
      }

      if (!['pending_verification', 'awaiting_proof'].includes(doc.status)) {
        throw createHttpError(
          400,
          `Payment cannot be rejected from status '${doc.status}'`
        );
      }

      if (doc.walletUsed > 0) {
        const wallet = await getOrCreateWallet(doc.userId, session);
        const refundAmount = Math.min(doc.walletUsed, wallet.lockedBalance);
        wallet.lockedBalance = Number((wallet.lockedBalance - refundAmount).toFixed(2));
        wallet.balance = Number((wallet.balance + doc.walletUsed).toFixed(2));
        await wallet.save(opts);

        await WalletTransaction.create(
          [
            {
              walletId: wallet._id,
              userId: doc.userId,
              type: 'CREDIT',
              source: 'WALLET_HOLD_REFUND',
              amount: doc.walletUsed,
              referenceId: doc._id,
              description: reason
                ? `Wallet hold refunded: ${reason}`
                : 'Wallet hold refunded on payment rejection',
            },
          ],
          opts
        );
      }

      doc.status = 'rejected';
      doc.rejectionReason = reason;
      doc.verifiedBy = req.user._id;
      await doc.save(opts);
      return doc;
    });

    Promise.resolve().then(async () => {
      try {
        const [member, pkg] = await Promise.all([
          User.findById(payment.userId).select('name email'),
          Package.findById(payment.packageId).select('name'),
        ]);
        if (member && member.email) {
          await sendPaymentRejectedEmail({
            to: member.email,
            name: member.name,
            packageName: pkg?.name,
            reason,
          });
        }
      } catch (err) {
        console.error('Non-blocking payment rejected email error:', err.message);
      }
    });

    return res.json({
      success: true,
      message: 'Payment rejected',
      payment,
    });
  } catch (error) {
    next(error);
  }
};
