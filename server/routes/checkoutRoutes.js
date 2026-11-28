const express = require('express');
const {
  previewCheckout,
  initiateCheckout,
  submitProof,
  createAdminWalkin,
  confirmAdminWalkin,
  getMyPayments,
  getMyWalletTransactions,
  getAdminPayments,
  approvePayment,
  rejectPayment,
} = require('../controllers/checkoutController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.post('/preview', verifyToken, previewCheckout);
router.post('/initiate', verifyToken, initiateCheckout);
router.post('/submit-proof/:paymentId', verifyToken, upload.single('screenshot'), submitProof);

router.post('/admin-walkin', verifyToken, authorizeRoles('admin', 'staff'), createAdminWalkin);
router.post(
  '/admin-walkin/:paymentId/confirm',
  verifyToken,
  authorizeRoles('admin', 'staff'),
  confirmAdminWalkin
);

router.get('/my-payments', verifyToken, getMyPayments);
router.get('/my-wallet-transactions', verifyToken, getMyWalletTransactions);

router.get('/admin/payments', verifyToken, authorizeRoles('admin', 'staff'), getAdminPayments);
router.post(
  '/admin/payments/:id/approve',
  verifyToken,
  authorizeRoles('admin', 'staff'),
  approvePayment
);
router.post(
  '/admin/payments/:id/reject',
  verifyToken,
  authorizeRoles('admin', 'staff'),
  rejectPayment
);

module.exports = router;
