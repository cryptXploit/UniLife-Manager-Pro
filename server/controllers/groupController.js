const Group = require('../models/Group');
const User = require('../models/User');
const JoinRequest = require('../models/JoinRequest');

// Helper function to check if user is admin of the group
const isGroupAdmin = (group, userId) => {
  const member = group.members.find(m => m.user.toString() === userId.toString());
  return member && ['admin', 'teacher', 'cr'].includes(member.role);
};


// @desc    Create a new group - FIXED
// @route   POST /api/groups/create
exports.createGroup = async (req, res) => {
  try {
    const { name, pin, description } = req.body;
    const userId = req.user.id;

    console.log('Creating group for user:', userId); // Debug log

    // Check if group name already exists
    const existingGroup = await Group.findOne({ name });
    if (existingGroup) {
      return res.status(400).json({
        success: false,
        message: 'Group with this name already exists'
      });
    }

    // Create group with creator as admin
    const group = await Group.create({
      name,
      pin,
      description,
      createdBy: userId,
      members: [{
        user: userId,
        role: 'admin',
        joinedAt: Date.now()
      }]
    });

    console.log('Group created:', group._id); // Debug log

    // Update user's groups - FIXED: Make sure we're pushing correctly
    const updatedUser = await User.findByIdAndUpdate(
      userId, 
      {
        $push: {
          groups: {
            group: group._id,
            role: 'admin',
            joinedAt: Date.now()
          }
        }
      },
      { new: true } // Return the updated document
    );

    console.log('User groups after update:', updatedUser.groups); // Debug log

    // Populate the group for response
    const populatedGroup = await Group.findById(group._id)
      .populate('members.user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      group: populatedGroup
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Request to join a group
// @route   POST /api/groups/join-request
exports.requestToJoin = async (req, res) => {
  try {
    const { groupName, pin, requestedRole } = req.body;
    const userId = req.user.id;
    const user = await User.findById(userId);

    const group = await Group.findOne({ name: groupName });
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    if (group.pin !== pin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid group PIN'
      });
    }

    const isMember = group.members.some(m => m.user.toString() === userId);
    if (isMember) {
      return res.status(400).json({
        success: false,
        message: 'You are already a member of this group'
      });
    }

    const existingRequest = await JoinRequest.findOne({
      user: userId,
      group: group._id,
      status: 'pending'
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending request for this group'
      });
    }

    let finalRequestedRole = requestedRole || 'student';
    
    if (user.role === 'student' && finalRequestedRole !== 'student') {
      finalRequestedRole = 'student';
    }

    const joinRequest = await JoinRequest.create({
      user: userId,
      group: group._id,
      groupName: group.name,
      pin,
      requestedRole: finalRequestedRole,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Join request sent successfully. Waiting for admin approval.',
      request: joinRequest
    });
  } catch (error) {
    console.error('Join request error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get pending join requests for group admins - FIXED
// @route   GET /api/groups/join-requests
exports.getJoinRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('Fetching join requests for admin user:', userId);

    // Find all groups where this user is a member with admin/teacher/cr role
    const groups = await Group.find({
      'members': {
        $elemMatch: {
          user: userId,
          role: { $in: ['admin', 'teacher', 'cr'] }
        }
      }
    });

    console.log('Found groups where user is admin:', groups.length);

    if (groups.length === 0) {
      return res.status(200).json({
        success: true,
        requests: []
      });
    }

    // Get all pending requests for these groups
    const requests = await JoinRequest.find({
      group: { $in: groups.map(g => g._id) },
      status: 'pending'
    })
    .populate({
      path: 'user',
      select: 'name email role'
    })
    .populate({
      path: 'group',
      select: 'name'
    })
    .sort('-requestedAt');

    console.log('Found pending requests:', requests.length);

    res.status(200).json({
      success: true,
      requests
    });
  } catch (error) {
    console.error('Get join requests error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Approve or reject join request
// @route   PUT /api/groups/join-request/:requestId
exports.reviewJoinRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status, assignRole } = req.body;
    const adminId = req.user.id;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const joinRequest = await JoinRequest.findById(requestId)
      .populate('group')
      .populate('user');

    if (!joinRequest) {
      return res.status(404).json({
        success: false,
        message: 'Join request not found'
      });
    }

    const isAdmin = joinRequest.group.members.some(
      m => m.user.toString() === adminId && ['admin', 'teacher', 'cr'].includes(m.role)
    );

    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to review this request'
      });
    }

    joinRequest.status = status;
    joinRequest.reviewedBy = adminId;
    joinRequest.reviewedAt = Date.now();
    await joinRequest.save();

    if (status === 'approved') {
      const roleToAssign = assignRole || joinRequest.requestedRole || 'student';
      
      await Group.findByIdAndUpdate(joinRequest.group._id, {
        $push: {
          members: {
            user: joinRequest.user._id,
            role: roleToAssign,
            joinedAt: Date.now()
          }
        }
      });

      await User.findByIdAndUpdate(joinRequest.user._id, {
        $push: {
          groups: {
            group: joinRequest.group._id,
            role: roleToAssign,
            joinedAt: Date.now()
          }
        }
      });
    }

    res.status(200).json({
      success: true,
      message: `Join request ${status} successfully`
    });
  } catch (error) {
    console.error('Review join request error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user's groups - FIXED
// @route   GET /api/groups/my-groups
exports.getMyGroups = async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('Fetching groups for user:', userId); // Debug log

    // First, check if user exists and has groups
    const user = await User.findById(userId)
      .populate({
        path: 'groups.group',
        select: 'name description members createdBy',
        populate: {
          path: 'members.user',
          select: 'name email'
        }
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('User groups found:', user.groups?.length || 0); // Debug log

    // If no groups, return empty array
    if (!user.groups || user.groups.length === 0) {
      return res.status(200).json({
        success: true,
        groups: []
      });
    }

    // Filter out any null groups (in case of database inconsistency)
    const validGroups = user.groups.filter(item => item.group !== null);

    res.status(200).json({
      success: true,
      groups: validGroups
    });
  } catch (error) {
    console.error('Get my groups error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Add member directly to group
// @route   POST /api/groups/:groupId/members
exports.addMember = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId, role } = req.body;
    const adminId = req.user.id;

    console.log('Adding member - GroupId:', groupId, 'UserEmail:', userId); // Debug log

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    const adminMember = group.members.find(m => m.user.toString() === adminId);
    if (!adminMember || !['admin', 'teacher', 'cr'].includes(adminMember.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to add members'
      });
    }

    // Find user by email
    const user = await User.findOne({ email: userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this email'
      });
    }

    const isMember = group.members.some(m => m.user.toString() === user._id.toString());
    if (isMember) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this group'
      });
    }

    // Add user to group
    group.members.push({
      user: user._id,
      role: role || 'student',
      joinedAt: Date.now()
    });
    await group.save();

    // Add group to user's groups
    await User.findByIdAndUpdate(user._id, {
      $push: {
        groups: {
          group: groupId,
          role: role || 'student',
          joinedAt: Date.now()
        }
      }
    });

    // Get updated group with populated members
    const updatedGroup = await Group.findById(groupId)
      .populate('members.user', 'name email');

    res.status(200).json({
      success: true,
      message: 'Member added successfully',
      group: updatedGroup
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Remove member from group
// @route   DELETE /api/groups/:groupId/members/:userId
exports.removeMember = async (req, res) => {
  try {
    const { groupId, userId } = req.params;
    const adminId = req.user.id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    const adminMember = group.members.find(m => m.user.toString() === adminId);
    if (!adminMember || !['admin', 'teacher', 'cr'].includes(adminMember.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to remove members'
      });
    }

    if (userId === adminId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot remove yourself from the group'
      });
    }

    const memberToRemove = group.members.find(m => m.user.toString() === userId);
    if (!memberToRemove) {
      return res.status(404).json({
        success: false,
        message: 'Member not found in group'
      });
    }

    group.members = group.members.filter(m => m.user.toString() !== userId);
    await group.save();

    await User.findByIdAndUpdate(userId, {
      $pull: {
        groups: { group: groupId }
      }
    });

    res.status(200).json({
      success: true,
      message: 'Member removed successfully'
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update member role
// @route   PUT /api/groups/:groupId/members/:userId/role
exports.updateMemberRole = async (req, res) => {
  try {
    const { groupId, userId } = req.params;
    const { role } = req.body;
    const adminId = req.user.id;

    if (!['student', 'teacher', 'cr', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role'
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    const adminMember = group.members.find(m => m.user.toString() === adminId);
    if (!adminMember || !['admin', 'teacher', 'cr'].includes(adminMember.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update roles'
      });
    }

    const memberIndex = group.members.findIndex(m => m.user.toString() === userId);
    if (memberIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Member not found in group'
      });
    }

    group.members[memberIndex].role = role;
    await group.save();

    await User.updateOne(
      { 
        _id: userId,
        'groups.group': groupId
      },
      {
        $set: { 'groups.$.role': role }
      }
    );

    res.status(200).json({
      success: true,
      message: 'Member role updated successfully'
    });
  } catch (error) {
    console.error('Update member role error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// @desc    Get all members of a group - FIXED
// @route   GET /api/groups/:groupId/members
exports.getGroupMembers = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    console.log('Fetching members for group:', groupId); // Debug log

    const group = await Group.findById(groupId)
      .populate('members.user', 'name email role');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is a member
    const isMember = group.members.some(m => m.user._id.toString() === userId);
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group'
      });
    }

    const currentUser = group.members.find(m => m.user._id.toString() === userId);
    const isCurrentUserAdmin = ['admin', 'teacher', 'cr'].includes(currentUser.role);

    // Separate members by role
    const members = {
      admins: group.members.filter(m => ['admin', 'teacher', 'cr'].includes(m.role)),
      students: group.members.filter(m => m.role === 'student'),
      all: group.members,
      currentUserRole: currentUser.role,
      isCurrentUserAdmin,
      totalMembers: group.members.length
    };

    console.log('Members found:', members.totalMembers); // Debug log

    res.status(200).json({
      success: true,
      members
    });
  } catch (error) {
    console.error('Get group members error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};