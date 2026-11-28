const cron = require('node-cron');
const Subscription = require('../models/Subscription');
const { sendExpiryReminderEmail } = require('../utils/emailTemplates');
const { getISTStartOfToday } = require('../utils/istTime');

const REMINDER_DAYS = [7, 3, 1, 0];
const MS_PER_DAY = 1000 * 60 * 60 * 24;

let cronTask = null;

const runExpiryReminderJob = async () => {
  try {
    const startOfToday = getISTStartOfToday();

    const sevenDaysFromNow = new Date(startOfToday.getTime() + 8 * MS_PER_DAY - 1);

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

      const endDayStart = getISTStartOfToday(new Date(sub.endDate));
      const daysLeft = Math.max(0, Math.round((endDayStart - startOfToday) / MS_PER_DAY));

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
    cronTask = cron.schedule('0 9 * * *', runExpiryReminderJob, {
      timezone: 'Asia/Kolkata',
    });
    // Run once on startup/wake so reminders aren't missed if server was asleep at 9 AM
    runExpiryReminderJob().catch(() => {});
  }
  return cronTask;
};

module.exports = {
  startExpiryReminderCron,
  runExpiryReminderJob,
};
