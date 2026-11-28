const GymClass = require('../models/GymClass');
const Package = require('../models/Package');
const SystemSetting = require('../models/SystemSetting');
const User = require('../models/User');

const PUBLIC_SETTING_KEYS = [
  'gymName',
  'gymTagline',
  'gymAbout',
  'gymAddress',
  'gymTimings',
  'gymPhone',
  'gymEmail',
  'gymFacilities',
  'gymGallery',
  'gymLat',
  'gymLng',
  'referralRewardAmount',
];

exports.getPublicHome = async (req, res, next) => {
  try {
    const [settingDocs, packages, classes, trainers] = await Promise.all([
      SystemSetting.find({ key: { $in: PUBLIC_SETTING_KEYS } }).lean(),
      Package.find({ isActive: true }).sort({ price: 1, createdAt: -1 }).lean(),
      GymClass.find({ isActive: true })
        .populate('trainerId', 'name')
        .sort({ scheduleTime: 1 })
        .limit(8)
        .lean(),
      User.find({ role: 'trainer', status: 'active' })
        .select('name')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const gym = {};
    PUBLIC_SETTING_KEYS.forEach((key) => {
      gym[key] = SystemSetting.DEFAULT_SETTINGS[key];
    });
    settingDocs.forEach((doc) => {
      gym[doc.key] = doc.value;
    });

    return res.json({
      success: true,
      gym,
      packages,
      classes,
      trainers,
    });
  } catch (error) {
    next(error);
  }
};
