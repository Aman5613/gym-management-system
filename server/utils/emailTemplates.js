const { sendEmail } = require('../config/mailer.js');

const escapeHtml = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const formatDate = (value) => {
  if (!value) return 'N/A';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatAmount = (amount) => {
  if (amount === null || amount === undefined) return 'N/A';
  const num = Number(amount);
  if (Number.isNaN(num)) return escapeHtml(amount);
  return `₹${num.toLocaleString('en-IN')}`;
};

const wrapEmailLayout = (heading, bodyHtml) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e4e4e7;">
          <tr>
            <td style="background-color:#18181b;padding:20px 24px;">
              <h1 style="margin:0;font-size:20px;line-height:1.3;color:#ffffff;">${escapeHtml(heading)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;font-size:15px;line-height:1.6;color:#27272a;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background-color:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;">
              Gym Management System &bull; Automated notification
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();

/**
 * Sends a welcome email with the member's referral code.
 */
const sendWelcomeEmail = async ({ to, name, referralCode }) => {
  const safeName = escapeHtml(name || 'Member');
  const safeCode = escapeHtml(referralCode || '');

  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 16px;">Welcome to the gym! Your account is ready.</p>
    ${
      safeCode
        ? `<p style="margin:0 0 16px;">Share your referral code with friends to earn rewards when they join:</p>
           <div style="display:inline-block;padding:10px 16px;background-color:#f4f4f5;border:1px dashed #a1a1aa;border-radius:6px;font-size:16px;font-weight:bold;letter-spacing:1px;color:#18181b;">
             ${safeCode}
           </div>`
        : ''
    }
    <p style="margin:16px 0 0;">See you at your next workout!</p>
  `;

  return sendEmail({
    to,
    subject: 'Welcome to Our Gym!',
    html: wrapEmailLayout('Welcome Aboard', body),
  });
};

/**
 * Sends a confirmation email when a membership package is purchased.
 */
const sendPackagePurchaseEmail = async ({
  to,
  name,
  packageName,
  amountPaid,
  startDate,
  endDate,
}) => {
  const safeName = escapeHtml(name || 'Member');
  const safePackage = escapeHtml(packageName || 'Membership Package');

  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 16px;">Thank you for your purchase. Here are your membership details:</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="border-collapse:collapse;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:6px;">
      <tr>
        <td style="border-bottom:1px solid #e4e4e7;color:#52525b;">Package</td>
        <td style="border-bottom:1px solid #e4e4e7;font-weight:bold;text-align:right;">${safePackage}</td>
      </tr>
      <tr>
        <td style="border-bottom:1px solid #e4e4e7;color:#52525b;">Amount Paid</td>
        <td style="border-bottom:1px solid #e4e4e7;font-weight:bold;text-align:right;">${formatAmount(amountPaid)}</td>
      </tr>
      <tr>
        <td style="border-bottom:1px solid #e4e4e7;color:#52525b;">Start Date</td>
        <td style="border-bottom:1px solid #e4e4e7;font-weight:bold;text-align:right;">${formatDate(startDate)}</td>
      </tr>
      <tr>
        <td style="color:#52525b;">End Date</td>
        <td style="font-weight:bold;text-align:right;">${formatDate(endDate)}</td>
      </tr>
    </table>
    <p style="margin:16px 0 0;">Enjoy your training!</p>
  `;

  return sendEmail({
    to,
    subject: `Package Confirmed: ${packageName || 'Membership'}`,
    html: wrapEmailLayout('Membership Confirmed', body),
  });
};

/**
 * Sends a notification when a member earns a referral bonus.
 */
const sendReferralBonusEmail = async ({ to, name, referredName, bonusAmount }) => {
  const safeName = escapeHtml(name || 'Member');
  const safeReferred = escapeHtml(referredName || 'a friend');

  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 16px;">Great news! <strong>${safeReferred}</strong> joined using your referral code.</p>
    <p style="margin:0 0 16px;">You have earned a referral bonus of <strong>${formatAmount(bonusAmount)}</strong>.</p>
    <p style="margin:0;">Keep sharing your code to earn more rewards!</p>
  `;

  return sendEmail({
    to,
    subject: 'You Earned a Referral Bonus!',
    html: wrapEmailLayout('Referral Bonus Credited', body),
  });
};

/**
 * Sends a reminder when a membership package is about to expire.
 */
const sendExpiryReminderEmail = async ({
  to,
  name,
  packageName,
  endDate,
  daysLeft,
}) => {
  const safeName = escapeHtml(name || 'Member');
  const safePackage = escapeHtml(packageName || 'Membership');
  const days = Number(daysLeft);
  const daysText =
    Number.isFinite(days) && days === 1 ? '1 day' : `${escapeHtml(daysLeft)} days`;

  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 16px;">Your <strong>${safePackage}</strong> membership is expiring in <strong>${daysText}</strong> (on ${formatDate(endDate)}).</p>
    <p style="margin:0;">Renew your package soon to keep your workouts uninterrupted.</p>
  `;

  return sendEmail({
    to,
    subject: `Membership Expiring in ${Number.isFinite(days) && days === 1 ? '1 Day' : `${daysLeft} Days`}`,
    html: wrapEmailLayout('Membership Expiry Reminder', body),
  });
};

/**
 * Sends a confirmation email when a member submits payment proof for verification.
 */
const sendPaymentSubmittedEmail = async ({
  to,
  name,
  packageName,
  amountPaid,
  utrNumber,
}) => {
  const safeName = escapeHtml(name || 'Member');
  const safePackage = escapeHtml(packageName || 'Membership Package');
  const safeUtr = escapeHtml(utrNumber || 'N/A');

  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 16px;">We have received your payment proof and it is currently under verification.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="border-collapse:collapse;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:6px;">
      <tr>
        <td style="border-bottom:1px solid #e4e4e7;color:#52525b;">Package</td>
        <td style="border-bottom:1px solid #e4e4e7;font-weight:bold;text-align:right;">${safePackage}</td>
      </tr>
      <tr>
        <td style="border-bottom:1px solid #e4e4e7;color:#52525b;">Amount Paid</td>
        <td style="border-bottom:1px solid #e4e4e7;font-weight:bold;text-align:right;">${formatAmount(amountPaid)}</td>
      </tr>
      <tr>
        <td style="color:#52525b;">UTR Number</td>
        <td style="font-weight:bold;text-align:right;">${safeUtr}</td>
      </tr>
    </table>
    <p style="margin:16px 0 0;">You will receive another email once our team verifies your payment.</p>
  `;

  return sendEmail({
    to,
    subject: `Payment Proof Received: ${packageName || 'Membership'}`,
    html: wrapEmailLayout('Payment Under Verification', body),
  });
};

/**
 * Sends a notification email when a submitted payment is rejected.
 */
const sendPaymentRejectedEmail = async ({
  to,
  name,
  packageName,
  reason,
}) => {
  const safeName = escapeHtml(name || 'Member');
  const safePackage = escapeHtml(packageName || 'Membership Package');
  const safeReason = escapeHtml(reason || '');

  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 16px;">Unfortunately, your payment for <strong>${safePackage}</strong> could not be verified and was rejected.</p>
    ${
      safeReason
        ? `<p style="margin:0 0 16px;"><strong>Reason:</strong> ${safeReason}</p>`
        : ''
    }
    <p style="margin:0;">Please submit valid payment details again or contact our support team for assistance.</p>
  `;

  return sendEmail({
    to,
    subject: `Payment Rejected: ${packageName || 'Membership'}`,
    html: wrapEmailLayout('Payment Verification Failed', body),
  });
};

module.exports = {
  sendWelcomeEmail,
  sendPackagePurchaseEmail,
  sendReferralBonusEmail,
  sendExpiryReminderEmail,
  sendPaymentSubmittedEmail,
  sendPaymentRejectedEmail,
};
