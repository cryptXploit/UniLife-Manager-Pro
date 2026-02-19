const express = require('express');
const router = express.Router();
const noticeController = require('../controllers/noticeController');
const { protect } = require('../middleware/authMiddleware');

// Apply authentication middleware to all routes
router.use(protect);

// Define routes - make sure each route has the correct controller method
router.post('/', (req, res) => {
  console.log('POST /api/notices - Creating notice');
  noticeController.createNotice(req, res);
});

router.get('/unread/count', (req, res) => {
  console.log('GET /api/notices/unread/count - Getting unread count');
  noticeController.getUnreadCount(req, res);
});

router.get('/group/:groupId', (req, res) => {
  console.log('GET /api/notices/group/:groupId - Getting group notices');
  noticeController.getGroupNotices(req, res);
});

router.put('/:noticeId', (req, res) => {
  console.log('PUT /api/notices/:noticeId - Updating notice');
  noticeController.updateNotice(req, res);
});

router.delete('/:noticeId', (req, res) => {
  console.log('DELETE /api/notices/:noticeId - Deleting notice');
  noticeController.deleteNotice(req, res);
});

router.post('/:noticeId/view', (req, res) => {
  console.log('POST /api/notices/:noticeId/view - Marking as viewed');
  noticeController.markAsViewed(req, res);
});

module.exports = router;