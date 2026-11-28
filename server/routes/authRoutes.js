const express = require('express');
const {
  register,
  login,
  googleLogin,
  completeProfile,
  getMe,
  updateProfile,
  updatePassword,
  getMyReferrals,
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleLogin);
router.post('/complete-profile', verifyToken, completeProfile);
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, updateProfile);
router.put('/password', verifyToken, updatePassword);
router.get('/referrals', verifyToken, getMyReferrals);

module.exports = router;
