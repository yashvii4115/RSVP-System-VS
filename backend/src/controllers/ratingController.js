const Rating = require('../models/Rating');
const Event = require('../models/Event');

// @desc    Get ratings for an event
// @route   GET /api/ratings/events/:eventId
// @access  Public
const getEventRatings = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    console.log('Getting ratings for event:', eventId);

    // Validate ObjectId
    if (!eventId || !eventId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get ratings - simplified query first
    const ratings = await Rating.find({ 
      event: eventId
    })
      .populate('user', 'name')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const total = await Rating.countDocuments({ 
      event: eventId
    });

    // Get rating distribution
    const distribution = await Rating.aggregate([
      { $match: { event: mongoose.Types.ObjectId(eventId), isVisible: true } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: -1 } }
    ]);

    res.status(200).json({
      success: true,
      ratings,
      distribution,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRatings: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Get event ratings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching ratings'
    });
  }
};

// @desc    Create or update rating
// @route   POST /api/ratings/events/:eventId
// @access  Private
const createOrUpdateRating = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { rating, review } = req.body;

    // Validation
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if user is trying to rate their own event
    if (event.createdBy.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot rate your own event'
      });
    }

    // Check if event has ended (only allow rating after event)
    if (new Date() < event.date) {
      return res.status(400).json({
        success: false,
        message: 'You can only rate events after they have occurred'
      });
    }

    // Find existing rating or create new one
    let existingRating = await Rating.findOne({
      event: eventId,
      user: req.user._id
    });

    if (existingRating) {
      // Update existing rating
      existingRating.rating = rating;
      if (review) existingRating.review = review;
      await existingRating.save();
      await existingRating.populate('user', 'name profilePic');

      res.status(200).json({
        success: true,
        message: 'Rating updated successfully',
        rating: existingRating
      });
    } else {
      // Create new rating
      const newRating = await Rating.create({
        event: eventId,
        user: req.user._id,
        rating,
        review
      });

      await newRating.populate('user', 'name profilePic');

      res.status(201).json({
        success: true,
        message: 'Rating created successfully',
        rating: newRating
      });
    }

  } catch (error) {
    console.error('Create rating error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating rating'
    });
  }
};

// @desc    Delete rating
// @route   DELETE /api/ratings/:ratingId
// @access  Private
const deleteRating = async (req, res) => {
  try {
    const { ratingId } = req.params;

    const rating = await Rating.findById(ratingId);

    if (!rating) {
      return res.status(404).json({
        success: false,
        message: 'Rating not found'
      });
    }

    // Check if user owns the rating
    if (rating.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this rating'
      });
    }

    await Rating.findByIdAndDelete(ratingId);

    res.status(200).json({
      success: true,
      message: 'Rating deleted successfully'
    });

  } catch (error) {
    console.error('Delete rating error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting rating'
    });
  }
};

// @desc    Like/Unlike rating
// @route   POST /api/ratings/:ratingId/like
// @access  Private
const toggleLike = async (req, res) => {
  try {
    const { ratingId } = req.params;

    const rating = await Rating.findById(ratingId);

    if (!rating) {
      return res.status(404).json({
        success: false,
        message: 'Rating not found'
      });
    }

    // Check if user already liked this rating
    const existingLike = rating.likes.find(
      like => like.user.toString() === req.user._id.toString()
    );

    // Check if user already disliked this rating
    const existingDislike = rating.dislikes.find(
      dislike => dislike.user.toString() === req.user._id.toString()
    );

    if (existingLike) {
      // Remove like
      rating.likes = rating.likes.filter(
        like => like.user.toString() !== req.user._id.toString()
      );
    } else {
      // Add like and remove dislike if exists
      if (existingDislike) {
        rating.dislikes = rating.dislikes.filter(
          dislike => dislike.user.toString() !== req.user._id.toString()
        );
      }
      rating.likes.push({ user: req.user._id });
    }

    await rating.save();

    res.status(200).json({
      success: true,
      message: existingLike ? 'Like removed' : 'Rating liked',
      likeCount: rating.likes.length,
      dislikeCount: rating.dislikes.length
    });

  } catch (error) {
    console.error('Toggle like error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating like'
    });
  }
};

// @desc    Dislike/Remove dislike rating
// @route   POST /api/ratings/:ratingId/dislike
// @access  Private
const toggleDislike = async (req, res) => {
  try {
    const { ratingId } = req.params;

    const rating = await Rating.findById(ratingId);

    if (!rating) {
      return res.status(404).json({
        success: false,
        message: 'Rating not found'
      });
    }

    // Check if user already disliked this rating
    const existingDislike = rating.dislikes.find(
      dislike => dislike.user.toString() === req.user._id.toString()
    );

    // Check if user already liked this rating
    const existingLike = rating.likes.find(
      like => like.user.toString() === req.user._id.toString()
    );

    if (existingDislike) {
      // Remove dislike
      rating.dislikes = rating.dislikes.filter(
        dislike => dislike.user.toString() !== req.user._id.toString()
      );
    } else {
      // Add dislike and remove like if exists
      if (existingLike) {
        rating.likes = rating.likes.filter(
          like => like.user.toString() !== req.user._id.toString()
        );
      }
      rating.dislikes.push({ user: req.user._id });
    }

    await rating.save();

    res.status(200).json({
      success: true,
      message: existingDislike ? 'Dislike removed' : 'Rating disliked',
      likeCount: rating.likes.length,
      dislikeCount: rating.dislikes.length
    });

  } catch (error) {
    console.error('Toggle dislike error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating dislike'
    });
  }
};

// @desc    Get user's rating for an event
// @route   GET /api/ratings/events/:eventId/my
// @access  Private
const getUserEventRating = async (req, res) => {
  try {
    const { eventId } = req.params;

    const rating = await Rating.findOne({
      event: eventId,
      user: req.user._id
    }).populate('user', 'name profilePic');

    if (!rating) {
      return res.status(404).json({
        success: false,
        message: 'No rating found for this event'
      });
    }

    res.status(200).json({
      success: true,
      rating
    });

  } catch (error) {
    console.error('Get user event rating error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching rating'
    });
  }
};

module.exports = {
  getEventRatings,
  createOrUpdateRating,
  deleteRating,
  toggleLike,
  toggleDislike,
  getUserEventRating
};