const express = require('express');
const router = express.Router();
const {
  createGroup,
  requestToJoin,
  getJoinRequests,
  reviewJoinRequest,
  getMyGroups,
  addMember,
  removeMember,
  updateMemberRole,
  getGroupMembers
} = require('../controllers/groupController');
const { protect } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Group routes
router.post('/create', createGroup);
router.post('/join-request', requestToJoin);
router.get('/join-requests', getJoinRequests);
router.put('/join-request/:requestId', reviewJoinRequest);
router.get('/my-groups', getMyGroups);

// Member management routes
router.get('/:groupId/members', getGroupMembers);
router.post('/:groupId/members', addMember);
router.delete('/:groupId/members/:userId', removeMember);
router.put('/:groupId/members/:userId/role', updateMemberRole);

module.exports = router;