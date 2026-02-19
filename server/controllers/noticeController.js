const Notice = require('../models/Notice');
const Group = require('../models/Group');
const User = require('../models/User');

// @desc    Create a new notice
// @route   POST /api/notices
exports.createNotice = async (req, res) => {
  try {
    const { title, content, groupId, priority, expiresAt, attachments } = req.body;
    const userId = req.user.id;

    console.log('Creating notice for group:', groupId);
    console.log('User ID:', userId);

    // Validate required fields
    if (!title || !content || !groupId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, content, and groupId'
      });
    }

    // Check if group exists
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is a member
    const isMember = group.members.some(m => m.user.toString() === userId);
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group'
      });
    }

    // Check if user has permission to post
    const memberRole = group.members.find(m => m.user.toString() === userId)?.role;
    const canPost = ['admin', 'teacher', 'cr'].includes(memberRole);
    
    if (!canPost) {
      return res.status(403).json({
        success: false,
        message: 'Only admins, teachers, and CRs can post notices'
      });
    }

    // Create and save notice
    const notice = new Notice({
      title,
      content,
      group: groupId,
      createdBy: userId,
      priority: priority || 'medium',
      expiresAt: expiresAt || null,
      attachments: attachments || []
    });

    await notice.save();
    await notice.populate('createdBy', 'name email role');

    console.log('Notice created successfully:', notice._id);

    return res.status(201).json({
      success: true,
      message: 'Notice created successfully',
      notice
    });
  } catch (error) {
    console.error('Create notice error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }
    
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to create notice'
    });
  }
};

// @desc    Get all notices for a group
// @route   GET /api/notices/group/:groupId
exports.getGroupNotices = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;
    const { page = 1, limit = 20, pinned } = req.query;

    console.log('Fetching notices for group:', groupId);

    if (!groupId) {
      return res.status(400).json({
        success: false,
        message: 'Group ID is required'
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    const isMember = group.members.some(m => m.user.toString() === userId);
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group'
      });
    }

    const query = { group: groupId };
    if (pinned === 'true') {
      query.isPinned = true;
    }

    const notices = await Notice.find(query)
      .populate('createdBy', 'name email role')
      .populate('views.user', 'name email')
      .sort('-isPinned -createdAt')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Notice.countDocuments(query);

    return res.status(200).json({
      success: true,
      notices,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Get notices error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch notices'
    });
  }
};

// @desc    Update a notice
// @route   PUT /api/notices/:noticeId
exports.updateNotice = async (req, res) => {
  try {
    const { noticeId } = req.params;
    const { title, content, priority, expiresAt, attachments, isPinned } = req.body;
    const userId = req.user.id;

    if (!noticeId) {
      return res.status(400).json({
        success: false,
        message: 'Notice ID is required'
      });
    }

    const notice = await Notice.findById(noticeId);
    if (!notice) {
      return res.status(404).json({
        success: false,
        message: 'Notice not found'
      });
    }

    const group = await Group.findById(notice.group);
    const isAdmin = group.members.some(
      m => m.user.toString() === userId && ['admin', 'teacher', 'cr'].includes(m.role)
    );

    if (notice.createdBy.toString() !== userId && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this notice'
      });
    }

    if (title) notice.title = title;
    if (content) notice.content = content;
    if (priority) notice.priority = priority;
    if (expiresAt) notice.expiresAt = expiresAt;
    if (attachments) notice.attachments = attachments;
    if (isPinned !== undefined) notice.isPinned = isPinned;

    await notice.save();
    await notice.populate('createdBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Notice updated successfully',
      notice
    });
  } catch (error) {
    console.error('Update notice error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to update notice'
    });
  }
};

// @desc    Delete a notice
// @route   DELETE /api/notices/:noticeId
exports.deleteNotice = async (req, res) => {
  try {
    const { noticeId } = req.params;
    const userId = req.user.id;

    if (!noticeId) {
      return res.status(400).json({
        success: false,
        message: 'Notice ID is required'
      });
    }

    const notice = await Notice.findById(noticeId);
    if (!notice) {
      return res.status(404).json({
        success: false,
        message: 'Notice not found'
      });
    }

    const group = await Group.findById(notice.group);
    const isAdmin = group.members.some(
      m => m.user.toString() === userId && ['admin', 'teacher', 'cr'].includes(m.role)
    );

    if (notice.createdBy.toString() !== userId && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this notice'
      });
    }

    await Notice.findByIdAndDelete(noticeId);

    return res.status(200).json({
      success: true,
      message: 'Notice deleted successfully'
    });
  } catch (error) {
    console.error('Delete notice error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete notice'
    });
  }
};

// @desc    Mark notice as viewed
// @route   POST /api/notices/:noticeId/view
exports.markAsViewed = async (req, res) => {
  try {
    const { noticeId } = req.params;
    const userId = req.user.id;

    if (!noticeId) {
      return res.status(400).json({
        success: false,
        message: 'Notice ID is required'
      });
    }

    const notice = await Notice.findById(noticeId);
    if (!notice) {
      return res.status(404).json({
        success: false,
        message: 'Notice not found'
      });
    }

    const alreadyViewed = notice.views.some(v => v.user?.toString() === userId);
    if (!alreadyViewed) {
      notice.views.push({ user: userId });
      await notice.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Notice marked as viewed'
    });
  } catch (error) {
    console.error('Mark as viewed error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to mark as viewed'
    });
  }
};

// @desc    Get unread notices count for user
// @route   GET /api/notices/unread/count
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).populate('groups.group');
    if (!user || !user.groups || user.groups.length === 0) {
      return res.status(200).json({
        success: true,
        unreadCount: 0
      });
    }

    const groupIds = user.groups.map(g => g.group._id);

    const unreadCount = await Notice.countDocuments({
      group: { $in: groupIds },
      'views.user': { $ne: userId },
      $or: [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: null }
      ]
    });

    return res.status(200).json({
      success: true,
      unreadCount
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to get unread count'
    });
  }
};