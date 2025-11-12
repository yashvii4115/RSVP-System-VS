const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5']
  },
  review: {
    type: String,
    maxlength: [1000, 'Review cannot be more than 1000 characters'],
    trim: true
  },
  likes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    likedAt: {
      type: Date,
      default: Date.now
    }
  }],
  dislikes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    dislikedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isVisible: {
    type: Boolean,
    default: true
  },
  isFlagged: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Compound index to ensure one rating per user per event
ratingSchema.index({ event: 1, user: 1 }, { unique: true });

// Index for better query performance
ratingSchema.index({ event: 1 });
ratingSchema.index({ user: 1 });
ratingSchema.index({ rating: -1 });

// Virtual for like count
ratingSchema.virtual('likeCount').get(function() {
  return this.likes.length;
});

// Virtual for dislike count
ratingSchema.virtual('dislikeCount').get(function() {
  return this.dislikes.length;
});

// Ensure virtuals are included in JSON output
ratingSchema.set('toJSON', { virtuals: true });
ratingSchema.set('toObject', { virtuals: true });

// Middleware to update event's average rating
ratingSchema.post('save', async function() {
  try {
    const Rating = this.constructor;
    const Event = mongoose.model('Event');
    
    // Calculate new average rating for the event
    const ratings = await Rating.find({ event: this.event });
    const totalRatings = ratings.length;
    const averageRating = totalRatings > 0 
      ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / totalRatings 
      : 0;
    
    // Update event with new average rating
    await Event.findByIdAndUpdate(this.event, {
      averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal place
      totalRatings
    });
  } catch (error) {
    console.error('Error updating event rating:', error);
  }
});

// Middleware to update event's average rating when rating is deleted
ratingSchema.post('findOneAndDelete', async function(doc) {
  if (doc) {
    try {
      const Rating = mongoose.model('Rating');
      const Event = mongoose.model('Event');
      
      // Calculate new average rating for the event
      const ratings = await Rating.find({ event: doc.event });
      const totalRatings = ratings.length;
      const averageRating = totalRatings > 0 
        ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / totalRatings 
        : 0;
      
      // Update event with new average rating
      await Event.findByIdAndUpdate(doc.event, {
        averageRating: Math.round(averageRating * 10) / 10,
        totalRatings
      });
    } catch (error) {
      console.error('Error updating event rating after deletion:', error);
    }
  }
});

module.exports = mongoose.model('Rating', ratingSchema);