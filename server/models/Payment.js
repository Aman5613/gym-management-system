const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
    },
    baseAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    couponId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coupon',
      default: null,
    },
    couponDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    walletUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    finalPaid: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMode: {
      type: String,
      enum: ['user_online', 'admin_walkin', 'wallet_only'],
      required: true,
    },
    utrNumber: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      unique: true,
      default: undefined,
    },
    screenshotUrl: {
      type: String,
      default: '',
    },
    upiLink: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['awaiting_proof', 'pending_verification', 'success', 'rejected'],
      default: 'awaiting_proof',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
