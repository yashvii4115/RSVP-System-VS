const express = require('express');
const router = express.Router();
const {
  getGroups,
  getGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  joinGroup,
  leaveGroup,
  getMyGroups
} = require('../controllers/groupController');
const { auth } = require('../middleware/auth');

// Public routes
router.get('/', getGroups);
router.get('/:id', getGroup);

// Protected routes
router.use(auth); // Apply auth middleware to all routes below

router.post('/', createGroup);
router.get('/my/groups', getMyGroups);
router.put('/:id', updateGroup);
router.delete('/:id', deleteGroup);
router.post('/:id/join', joinGroup);
router.post('/:id/leave', leaveGroup);

module.exports = router;