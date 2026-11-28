const express = require('express');
const {
  getDoorQr,
  scanAttendance,
  manualAttendance,
  getMyAttendance,
  getAllAttendance,
} = require('../controllers/attendanceController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/door-qr', verifyToken, authorizeRoles('admin', 'staff'), getDoorQr);
router.post('/scan', verifyToken, scanAttendance);
router.post(
  '/manual',
  verifyToken,
  authorizeRoles('admin', 'staff', 'trainer'),
  manualAttendance
);
router.get('/my', verifyToken, getMyAttendance);
router.get(
  '/',
  verifyToken,
  authorizeRoles('admin', 'staff', 'trainer'),
  getAllAttendance
);

module.exports = router;
