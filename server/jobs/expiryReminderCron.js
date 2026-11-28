const cron = require('node-cron');
const Subscription = require('../models/Subscription');
const { sendExpiryReminderEmail } = require('../utils/emailTemplates');

const REMINDER_DAYS = [7, 3, 1, 0];
const MS_PER_DAY = 1000 * 60 * 60 * 24;

let cronTask = null;

const runExpiryReminderJob = async () => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysFromNow = new Date(startOfToday);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    sevenDaysFromNow.setHours(23, 59, 59, 999);

    // Mark past-due active subscriptions as expired
    const expiredResult = await Subscription.updateMany(
      { status: 'active', endDate: { $lt: startOfToday } },
      { $set: { status: 'expired' } }
    );

    // Find active subscriptions expiring within the next 7 days
    const expiringSubs = await Subscription.find({
      status: 'active',
      endDate: { $gte: startOfToday, $lte: sevenDaysFromNow },
    })
      .populate('userId', 'name email')
      .populate('packageId', 'name');

    let remindersDispatched = 0;

    for (const sub of expiringSubs) {
      if (!sub.userId || !sub.userId.email || !sub.packageId) {
        continue;
      }

      const rawDaysLeft = Math.ceil((new Date(sub.endDate) - startOfToday) / MS_PER_DAY);
      const daysLeft = Math.max(0, rawDaysLeft);

      if (REMINDER_DAYS.includes(daysLeft) && !sub.remindersSent.includes(daysLeft)) {
        try {
          await sendExpiryReminderEmail({
            to: sub.userId.email,
            name: sub.userId.name,
            packageName: sub.packageId.name,
            endDate: sub.endDate,
            daysLeft,
          });

          sub.remindersSent.push(daysLeft);
          await sub.save();
          remindersDispatched += 1;
        } catch (emailErr) {
          console.error(
            `[ExpiryReminderCron] Failed to send reminder for subscription ${sub._id}:`,
            emailErr.message
          );
        }
      }
    }

    return {
      expiredCount: expiredResult.modifiedCount || 0,
      checkedCount: expiringSubs.length,
      remindersDispatched,
    };
  } catch (error) {
    console.error('[ExpiryReminderCron] Job execution failed:', error.message);
    throw error;
  }
};

const startExpiryReminderCron = () => {
  if (!cronTask) {
    cronTask = cron.schedule('0 9 * * *', runExpiryReminderJob);
  }
  return cronTask;
};

module.exports = {
  startExpiryReminderCron,
  runExpiryReminderJob,
};
