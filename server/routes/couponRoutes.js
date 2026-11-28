const express = require('express');
const {
  getCoupons,
  createCoupon,
  updateCoupon,
  toggleCoupon,
  deleteCoupon,
  validateCoupon,
} = require('../controllers/couponController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, authorizeRoles('admin'), getCoupons);
router.post('/', verifyToken, authorizeRoles('admin'), createCoupon);
router.put('/:id', verifyToken, authorizeRoles('admin'), updateCoupon);
router.patch('/:id/toggle', verifyToken, authorizeRoles('admin'), toggleCoupon);
router.delete('/:id', verifyToken, authorizeRoles('admin'), deleteCoupon);
router.post('/validate', verifyToken, validateCoupon);

module.exports = router;
