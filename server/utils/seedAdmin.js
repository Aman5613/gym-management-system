const path = require('path');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { generateUniqueReferralCode, generateUniqueQrToken } = require('./generateCode');

const seedAdmin = async () => {
  try {
    await connectDB();

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME?.trim() || 'Super Admin';
    const adminPhone = process.env.ADMIN_PHONE?.trim() || undefined;

    if (!adminEmail || !adminPassword) {
      console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
      process.exit(1);
    }

    let admin = await User.findOne({ email: adminEmail });

    if (admin) {
      console.log(`Admin already exists: ${admin.email}`);
    } else {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      const [referralCode, qrToken] = await Promise.all([
        generateUniqueReferralCode(),
        generateUniqueQrToken(),
      ]);

      admin = await User.create({
        name: adminName,
        email: adminEmail,
        phone: adminPhone,
        passwordHash,
        role: 'admin',
        referralCode,
        qrToken,
        isProfileComplete: true,
        status: 'active',
      });

      await Wallet.create({ userId: admin._id });
      console.log(`Admin user and wallet created: ${admin.email}`);
    }

    const existingWallet = await Wallet.findOne({ userId: admin._id });
    if (!existingWallet) {
      await Wallet.create({ userId: admin._id });
      console.log(`Wallet created for existing admin: ${admin.email}`);
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Error seeding admin: ${error.message}`);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedAdmin();
