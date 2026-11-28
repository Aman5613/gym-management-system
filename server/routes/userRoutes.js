const express = require('express');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const {
  getUsers,
  getTrainers,
  getMyMembers,
  createUser,
  toggleUserStatus,
  assignTrainer,
} = require('../controllers/userController');

const router = express.Router();

router.use(verifyToken);

router.get('/', authorizeRoles('admin', 'staff'), getUsers);
router.get('/trainers', authorizeRoles('admin', 'staff'), getTrainers);
router.get('/my-members', authorizeRoles('trainer'), getMyMembers);
router.post('/', authorizeRoles('admin', 'staff'), createUser);
router.patch('/:id/status', authorizeRoles('admin'), toggleUserStatus);
router.patch('/:id/assign-trainer', authorizeRoles('admin', 'staff'), assignTrainer);

module.exports = router;
