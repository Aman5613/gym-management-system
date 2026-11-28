const SystemSetting = require('../models/SystemSetting');

const { DEFAULT_SETTINGS } = SystemSetting;
const ALLOWED_KEYS = Object.keys(DEFAULT_SETTINGS);

const buildMergedSettings = async () => {
  const docs = await SystemSetting.find({ key: { $in: ALLOWED_KEYS } });
  const merged = { ...DEFAULT_SETTINGS };
  docs.forEach((doc) => {
    merged[doc.key] = doc.value;
  });
  return merged;
};

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await buildMergedSettings();
    return res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const updates = {};

    for (const key of ALLOWED_KEYS) {
      if (req.body[key] === undefined) continue;

      const rawValue = req.body[key];

      if (key === 'referralRewardAmount') {
        const num = Number(rawValue);
        if (!Number.isFinite(num) || num < 0) {
          return res.status(400).json({
            success: false,
            message: 'referralRewardAmount must be a non-negative number',
          });
        }
        updates[key] = num;
      } else if (key === 'geoRadiusMeters') {
        const num = Number(rawValue);
        if (!Number.isFinite(num) || num < 1) {
          return res.status(400).json({
            success: false,
            message: 'geoRadiusMeters must be at least 1',
          });
        }
        updates[key] = num;
      } else if (key === 'gymLat' || key === 'gymLng') {
        const num = Number(rawValue);
        if (!Number.isFinite(num)) {
          return res.status(400).json({
            success: false,
            message: `${key} must be a valid number`,
          });
        }
        updates[key] = num;
      } else if (key === 'qrMode') {
        const mode = String(rawValue).trim();
        if (mode !== 'static' && mode !== 'rotating') {
          return res.status(400).json({
            success: false,
            message: "qrMode must be 'static' or 'rotating'",
          });
        }
        updates[key] = mode;
      } else {
        updates[key] = String(rawValue).trim();
      }
    }

    const entries = Object.entries(updates);
    if (entries.length > 0) {
      await Promise.all(
        entries.map(([key, value]) =>
          SystemSetting.findOneAndUpdate(
            { key },
            { $set: { value } },
            { upsert: true, new: true }
          )
        )
      );
    }

    const settings = await buildMergedSettings();
    return res.json({
      success: true,
      message: 'Settings updated successfully',
      settings,
    });
  } catch (error) {
    next(error);
  }
};
