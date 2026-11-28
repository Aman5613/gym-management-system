const Coupon = require('../models/Coupon');
const CouponUsage = require('../models/CouponUsage');
const Package = require('../models/Package');

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const validateCouponForUser = async ({ code, userId, orderAmount }) => {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) {
    throw createHttpError(400, 'Coupon code is required');
  }

  const coupon = await Coupon.findOne({ code: normalizedCode });
  if (!coupon || !coupon.isActive) {
    throw createHttpError(404, 'Invalid or inactive coupon code');
  }

  const now = new Date();
  if (now < new Date(coupon.validFrom)) {
    throw createHttpError(400, 'This coupon is not active yet');
  }
  if (now > new Date(coupon.validUntil)) {
    throw createHttpError(400, 'This coupon has expired');
  }

  if (coupon.usedCount >= coupon.maxUses) {
    throw createHttpError(400, 'Coupon usage limit has been reached');
  }

  if (userId) {
    const userUsageCount = await CouponUsage.countDocuments({
      couponId: coupon._id,
      userId,
    });
    if (userUsageCount >= coupon.perUserLimit) {
      throw createHttpError(400, 'You have already reached the usage limit for this coupon');
    }
  }

  const amount = Number(orderAmount);
  if (!Number.isFinite(amount) || amount < 0) {
    throw createHttpError(400, 'Invalid order amount');
  }

  if (amount < coupon.minOrderAmount) {
    throw createHttpError(
      400,
      `Minimum order amount of ₹${coupon.minOrderAmount} is required to use this coupon`
    );
  }

  let rawDiscount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    rawDiscount = (amount * coupon.discountValue) / 100;
    if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
      rawDiscount = Math.min(rawDiscount, Number(coupon.maxDiscount));
    }
  } else {
    rawDiscount = coupon.discountValue;
  }

  const roundedDiscount = Math.round(rawDiscount * 100) / 100;
  const discountAmount = Math.min(amount, Math.max(0, roundedDiscount));
  const finalAfterCoupon = Math.max(0, Math.round((amount - discountAmount) * 100) / 100);

  return {
    coupon,
    couponId: coupon._id,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountAmount,
    finalAfterCoupon,
  };
};

exports.validateCouponForUser = validateCouponForUser;

exports.getCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return res.json({ success: true, coupons });
  } catch (error) {
    next(error);
  }
};

exports.createCoupon = async (req, res, next) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      validFrom,
      validUntil,
      maxUses,
      perUserLimit,
      isActive,
    } = req.body;

    if (!code || !discountType || discountValue === undefined || !validFrom || !validUntil) {
      return res.status(400).json({
        success: false,
        message: 'Code, discountType, discountValue, validFrom, and validUntil are required',
      });
    }

    const fromDate = new Date(validFrom);
    const untilDate = new Date(validUntil);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(untilDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Valid from and valid until must be valid dates',
      });
    }
    if (untilDate <= fromDate) {
      return res.status(400).json({
        success: false,
        message: 'Valid until date must be after valid from date',
      });
    }

    if (discountType === 'PERCENTAGE' && Number(discountValue) > 100) {
      return res.status(400).json({
        success: false,
        message: 'Percentage discount cannot exceed 100',
      });
    }

    const coupon = await Coupon.create({
      code: String(code).trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      maxDiscount:
        discountType === 'PERCENTAGE' && maxDiscount !== undefined && maxDiscount !== null && maxDiscount !== ''
          ? Number(maxDiscount)
          : null,
      minOrderAmount: minOrderAmount !== undefined ? Number(minOrderAmount) : 0,
      validFrom: fromDate,
      validUntil: untilDate,
      maxUses: maxUses !== undefined ? Number(maxUses) : 100,
      perUserLimit: perUserLimit !== undefined ? Number(perUserLimit) : 1,
      ...(isActive !== undefined && { isActive: Boolean(isActive) }),
    });

    return res.status(201).json({
      success: true,
      message: 'Coupon created successfully',
      coupon,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A coupon with this code already exists',
      });
    }
    next(error);
  }
};

exports.updateCoupon = async (req, res, next) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      validFrom,
      validUntil,
      maxUses,
      perUserLimit,
      isActive,
    } = req.body;

    const existing = await Coupon.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found',
      });
    }

    const nextType = discountType !== undefined ? discountType : existing.discountType;
    const nextValue = discountValue !== undefined ? Number(discountValue) : existing.discountValue;
    if (nextType === 'PERCENTAGE' && nextValue > 100) {
      return res.status(400).json({
        success: false,
        message: 'Percentage discount cannot exceed 100',
      });
    }

    const nextFrom = validFrom !== undefined ? new Date(validFrom) : existing.validFrom;
    const nextUntil = validUntil !== undefined ? new Date(validUntil) : existing.validUntil;
    if (Number.isNaN(nextFrom.getTime()) || Number.isNaN(nextUntil.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Valid from and valid until must be valid dates',
      });
    }
    if (nextUntil <= nextFrom) {
      return res.status(400).json({
        success: false,
        message: 'Valid until date must be after valid from date',
      });
    }

    const updates = {};
    if (code !== undefined) updates.code = String(code).trim().toUpperCase();
    if (discountType !== undefined) updates.discountType = discountType;
    if (discountValue !== undefined) updates.discountValue = Number(discountValue);
    if (maxDiscount !== undefined) {
      updates.maxDiscount =
        nextType === 'PERCENTAGE' && maxDiscount !== null && maxDiscount !== ''
          ? Number(maxDiscount)
          : null;
    } else if (discountType === 'FLAT') {
      updates.maxDiscount = null;
    }
    if (minOrderAmount !== undefined) updates.minOrderAmount = Number(minOrderAmount);
    if (validFrom !== undefined) updates.validFrom = nextFrom;
    if (validUntil !== undefined) updates.validUntil = nextUntil;
    if (maxUses !== undefined) updates.maxUses = Number(maxUses);
    if (perUserLimit !== undefined) updates.perUserLimit = Number(perUserLimit);
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const coupon = await Coupon.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    return res.json({
      success: true,
      message: 'Coupon updated successfully',
      coupon,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A coupon with this code already exists',
      });
    }
    next(error);
  }
};

exports.toggleCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found',
      });
    }

    coupon.isActive = !coupon.isActive;
    await coupon.save();

    return res.json({
      success: true,
      message: `Coupon ${coupon.isActive ? 'activated' : 'deactivated'} successfully`,
      coupon,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found',
      });
    }

    return res.json({
      success: true,
      message: 'Coupon deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

exports.validateCoupon = async (req, res, next) => {
  try {
    const { code, packageId } = req.body;
    if (!code || !packageId) {
      return res.status(400).json({
        success: false,
        message: 'Coupon code and packageId are required',
      });
    }

    const pkg = await Package.findById(packageId);
    if (!pkg || !pkg.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Active package not found',
      });
    }

    const result = await validateCouponForUser({
      code,
      userId: req.user._id,
      orderAmount: pkg.price,
    });

    return res.json({
      success: true,
      couponId: result.couponId,
      code: result.code,
      discountType: result.discountType,
      discountValue: result.discountValue,
      discountAmount: result.discountAmount,
      finalAfterCoupon: result.finalAfterCoupon,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};
