const nodemailer = require('nodemailer');

const PLACEHOLDER_VALUES = new Set([
  'your_email@gmail.com',
  'your_app_password',
]);

let cachedTransporter = null;

/**
 * Checks whether SMTP credentials are present and not placeholder values.
 */
const isSmtpConfigured = () => {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!user || !pass) {
    return false;
  }

  if (
    PLACEHOLDER_VALUES.has(user) ||
    PLACEHOLDER_VALUES.has(pass) ||
    user.startsWith('your_') ||
    pass.startsWith('your_')
  ) {
    return false;
  }

  return true;
};

/**
 * Lazily creates and caches the Nodemailer transporter.
 */
const getTransporter = () => {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const port = Number(process.env.SMTP_PORT) || 587;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return cachedTransporter;
};

/**
 * Sends an email without throwing on configuration gaps or transport errors.
 */
const sendEmail = async ({ to, subject, html }) => {
  try {
    if (!isSmtpConfigured()) {
      console.info(
        `[Mailer] Dev notice: SMTP_USER or SMTP_PASS is missing or placeholder. Skipping email "${subject}" to ${to || 'unknown'}.`
      );
      return { success: false, skipped: true };
    }

    if (!to) {
      console.warn(`[Mailer] Missing recipient address for email "${subject}". Skipping.`);
      return { success: false, skipped: true };
    }

    const transporter = getTransporter();
    const from = process.env.EMAIL_FROM || process.env.SMTP_USER;

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });

    console.info(`[Mailer] Sent email "${subject}" to ${to}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.warn(`[Mailer] Failed to send email to ${to}: ${error.message}`);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendEmail,
};
