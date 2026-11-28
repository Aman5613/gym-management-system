/**
 * Payment Gateway Service (Razorpay-ready Stub)
 *
 * Replace the stub implementations below with the official `razorpay` SDK
 * (`npm install razorpay`) and Node's `crypto` HMAC-SHA256 verification
 * when switching from manual UPI proof verification to automated gateway checkout.
 */

// Example SDK initialization when enabled:
// const Razorpay = require('razorpay');
// const crypto = require('crypto');
// const razorpayClient = new Razorpay({
//   key_id: process.env.RAZORPAY_KEY_ID,
//   key_secret: process.env.RAZORPAY_KEY_SECRET,
// });

/**
 * Creates a payment order in Razorpay.
 *
 * @param {Object} params
 * @param {number} params.amount - Amount in major currency units (e.g. INR rupees). Convert to paise (amount * 100) for Razorpay SDK.
 * @param {string} [params.currency='INR'] - ISO 4217 currency code.
 * @param {string} params.receipt - Internal receipt or payment reference ID.
 * @returns {Promise<Object>} Order payload matching Razorpay Orders API shape.
 */
const createRazorpayOrder = async ({ amount, currency = 'INR', receipt }) => {
  // TODO: Plug in `razorpayClient.orders.create({ amount: Math.round(amount * 100), currency, receipt })`
  return {
    stub: true,
    id: `order_stub_${Date.now()}`,
    entity: 'order',
    amount: Math.round(Number(amount || 0) * 100),
    currency,
    receipt: receipt || `rcpt_${Date.now()}`,
    status: 'created',
    created_at: Math.floor(Date.now() / 1000),
  };
};

/**
 * Verifies the Razorpay checkout payment signature.
 *
 * @param {Object} params
 * @param {string} params.orderId - Razorpay order ID (`razorpay_order_id`).
 * @param {string} params.paymentId - Razorpay payment ID (`razorpay_payment_id`).
 * @param {string} params.signature - Razorpay signature (`razorpay_signature`).
 * @returns {Promise<{ valid: boolean, stub: boolean }>} Verification result.
 */
const verifyRazorpaySignature = async ({ orderId, paymentId, signature }) => {
  // TODO: Plug in HMAC-SHA256 verification using `process.env.RAZORPAY_KEY_SECRET`:
  // const expectedSignature = crypto
  //   .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
  //   .update(`${orderId}|${paymentId}`)
  //   .digest('hex');
  // return { valid: expectedSignature === signature, stub: false };

  const hasInputs = Boolean(orderId && paymentId && signature);
  return {
    stub: true,
    valid: hasInputs,
  };
};

module.exports = {
  createRazorpayOrder,
  verifyRazorpaySignature,
};
