const Group = require('../models/Group');
const Event = require('../models/Event');
const User = require('../models/User');

// @desc    Get all groups
// @route   GET /api/groups
// @access  Public
const getGroups = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      location,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    const query = { isPrivate: false };

    // Add filters
    if (category) {
      query.category = category;
    }

    if (location) {
      query.$or = [
        { 'location.city': { $regex: location, $options: 'i' } },
        { 'location.country': { $regex: location, $options: 'i' } }
      ];
    }

    if (search) {
      query.$text = { $search: search };
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query
    const groups = await Group.find(query)
      .populate('organizer', 'name profilePic')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const total = await Group.countDocuments(query);

    res.status(200).json({
      success: true,
      groups,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalGroups: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching groups'
    });
  }
};

// @desc    Get single group
// @route   GET /api/groups/:id
// @access  Public
const getGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('organizer', 'name profilePic email')
      .populate('moderators', 'name profilePic')
      .populate('members.user', 'name profilePic');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if group is private and user is not a member
    if (group.isPrivate && req.user) {
      const isMember = group.members.some(
        member => member.user._id.toString() === req.user._id.toString()
      );
      
      if (!isMember && group.organizer._id.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'This is a private group'
        });
      }
    }

    // Get user's membership status if authenticated
    let userMembership = null;
    if (req.user) {
      const membership = group.members.find(
        member => member.user._id.toString() === req.user._id.toString()
      );
      userMembership = membership ? membership.role : null;
    }

    // Get recent events for this group
    const recentEvents = await Event.find({ group: group._id })
      .sort({ date: -1 })
      .limit(5)
      .populate('createdBy', 'name');

    res.status(200).json({
      success: true,
      group,
      userMembership,
      recentEvents
    });

  } catch (error) {
    console.error('Get group error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while fetching group'
    });
  }
};

// @desc    Create group
// @route   POST /api/groups
// @access  Private
const createGroup = async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      location,
      image,
      isPrivate = false,
      isApprovalRequired = false,
      rules,
      tags = []
    } = req.body;

    // Validation
    if (!name || !description || !category || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    // Create group
    const group = await Group.create({
      name,
      description,
      category,
      location,
      image,
      isPrivate,
      isApprovalRequired,
      rules,
      tags,
      organizer: req.user._id
    });

    await group.populate('organizer', 'name profilePic email');

    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      group
    });

  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating group'
    });
  }
};

// @desc    Update group
// @route   PUT /api/groups/:id
// @access  Private (Organizer or Moderator)
const updateGroup = async (req, res) => {
  try {
    let group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check permissions
    const isModerator = group.moderators.includes(req.user._id);
    const isOrganizer = group.organizer.toString() === req.user._id.toString();
    
    if (!isOrganizer && !isModerator) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this group'
      });
    }

    // Update group
    group = await Group.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('organizer', 'name profilePic email');

    res.status(200).json({
      success: true,
      message: 'Group updated successfully',
      group
    });

  } catch (error) {
    console.error('Update group error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating group'
    });
  }
};

// @desc    Delete group
// @route   DELETE /api/groups/:id
// @access  Private (Organizer only)
const deleteGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check ownership
    if (group.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this group'
      });
    }

    // Delete group and update related events
    await Event.updateMany(
      { group: group._id },
      { $unset: { group: 1 } }
    );
    
    await Group.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Group deleted successfully'
    });

  } catch (error) {
    console.error('Delete group error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting group'
    });
  }
};

// @desc    Join group
// @route   POST /api/groups/:id/join
// @access  Private
const joinGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is already a member
    const existingMember = group.members.find(
      member => member.user.toString() === req.user._id.toString()
    );

    if (existingMember) {
      return res.status(400).json({
        success: false,
        message: 'You are already a member of this group'
      });
    }

    // Add user to group
    group.members.push({
      user: req.user._id,
      role: 'member'
    });

    await group.save();

    res.status(200).json({
      success: true,
      message: 'Successfully joined the group'
    });

  } catch (error) {
    console.error('Join group error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while joining group'
    });
  }
};

// @desc    Leave group
// @route   POST /api/groups/:id/leave
// @access  Private
const leaveGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is the organizer
    if (group.organizer.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Group organizers cannot leave their own group'
      });
    }

    // Remove user from group
    group.members = group.members.filter(
      member => member.user.toString() !== req.user._id.toString()
    );

    await group.save();

    res.status(200).json({
      success: true,
      message: 'Successfully left the group'
    });

  } catch (error) {
    console.error('Leave group error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while leaving group'
    });
  }
};

// @desc    Get user's groups
// @route   GET /api/groups/my
// @access  Private
const getMyGroups = async (req, res) => {
  try {
    const { page = 1, limit = 10, role } = req.query;

    let query;
    if (role === 'organizer') {
      query = { organizer: req.user._id };
    } else {
      query = { 'members.user': req.user._id };
    }

    const skip = (page - 1) * limit;

    const groups = await Group.find(query)
      .populate('organizer', 'name profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Group.countDocuments(query);

    res.status(200).json({
      success: true,
      groups,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalGroups: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Get my groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching your groups'
    });
  }
};

module.exports = {
  getGroups,
  getGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  joinGroup,
  leaveGroup,
  getMyGroups
};