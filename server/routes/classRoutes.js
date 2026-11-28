const express = require('express');
const {
  getClasses,
  createClass,
  deleteClass,
  bookClass,
  cancelBooking,
} = require('../controllers/classController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, getClasses);
router.post('/', verifyToken, authorizeRoles('admin', 'staff', 'trainer'), createClass);
router.delete('/:id', verifyToken, authorizeRoles('admin'), deleteClass);
router.post('/:id/book', verifyToken, authorizeRoles('member'), bookClass);
router.post('/:id/cancel', verifyToken, authorizeRoles('member'), cancelBooking);

module.exports = router;
