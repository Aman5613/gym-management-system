const express = require('express');
const {
  getAdminAnalytics,
  getMemberAnalytics,
} = require('../controllers/analyticsController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/admin', verifyToken, authorizeRoles('admin'), getAdminAnalytics);
router.get('/member', verifyToken, getMemberAnalytics);

module.exports = router;
