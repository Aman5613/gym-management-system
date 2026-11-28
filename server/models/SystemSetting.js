const mongoose = require('mongoose');

const DEFAULT_SETTINGS = {
  referralRewardAmount: 100,
  adminUpiId: '',
  adminUpiName: 'Gym Management',
  gymLat: 0,
  gymLng: 0,
  geoRadiusMeters: 100,
  qrMode: 'static',
  gymName: 'GymPro Fitness',
  gymTagline: 'Train Smarter. Feel Stronger. Every Day.',
  gymAbout:
    'A modern fitness club offering strength training, cardio zones, group classes, certified personal trainers, and smart QR check-in.',
  gymAddress: '123 Fitness Avenue, City Center',
  gymTimings: 'Mon–Sat: 5:30 AM – 10:00 PM | Sun: 7:00 AM – 2:00 PM',
  gymPhone: '+91 99999 99999',
  gymEmail: 'contact@gympro.com',
  gymFacilities:
    'Strength & Free Weights, Cardio Zone, Group Classes, Personal Training, Locker & Shower, Free Parking',
  gymGallery: '',
};

const systemSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Setting key is required'],
      unique: true,
      trim: true,
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Setting value is required'],
    },
  },
  { timestamps: true }
);

const SystemSetting = mongoose.model('SystemSetting', systemSettingSchema);
SystemSetting.DEFAULT_SETTINGS = DEFAULT_SETTINGS;

module.exports = SystemSetting;
