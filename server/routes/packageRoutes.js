const express = require('express');
const {
  getPackages,
  createPackage,
  updatePackage,
  togglePackage,
  deletePackage,
} = require('../controllers/packageController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, getPackages);
router.post('/', verifyToken, authorizeRoles('admin'), createPackage);
router.put('/:id', verifyToken, authorizeRoles('admin'), updatePackage);
router.patch('/:id/toggle', verifyToken, authorizeRoles('admin'), togglePackage);
router.delete('/:id', verifyToken, authorizeRoles('admin'), deletePackage);

module.exports = router;
