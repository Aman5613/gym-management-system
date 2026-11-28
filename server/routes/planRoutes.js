const express = require('express');
const {
  getMyPlans,
  getTrainerPlans,
  createPlan,
  deletePlan,
} = require('../controllers/planController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/my', verifyToken, getMyPlans);
router.get('/trainer', verifyToken, authorizeRoles('trainer', 'admin'), getTrainerPlans);
router.post('/', verifyToken, authorizeRoles('trainer', 'admin'), createPlan);
router.delete('/:id', verifyToken, authorizeRoles('trainer', 'admin'), deletePlan);

module.exports = router;
