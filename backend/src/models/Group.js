const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Group name is required'],
    trim: true,
    maxlength: [100, 'Group name cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Group description is required'],
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Technology',
      'Business',
      'Arts & Culture',
      'Sports & Fitness',
      'Health & Wellness',
      'Food & Drink',
      'Music',
      'Education',
      'Social',
      'Networking',
      'Other'
    ]
  },
  location: {
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      trim: true
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true
    }
  },
  image: {
    type: String,
    default: ''
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  moderators: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['member', 'moderator', 'organizer'],
      default: 'member'
    }
  }],
  isPrivate: {
    type: Boolean,
    default: false
  },
  isApprovalRequired: {
    type: Boolean,
    default: false
  },
  rules: {
    type: String,
    maxlength: [2000, 'Rules cannot be more than 2000 characters']
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot be more than 50 characters']
  }],
  socialLinks: {
    website: String,
    facebook: String,
    twitter: String,
    instagram: String,
    linkedin: String
  },
  stats: {
    totalEvents: {
      type: Number,
      default: 0
    },
    upcomingEvents: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Indexes for better query performance
groupSchema.index({ category: 1 });
groupSchema.index({ organizer: 1 });
groupSchema.index({ 'location.city': 1 });
groupSchema.index({ name: 'text', description: 'text' });

// Virtual for member count
groupSchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Virtual for upcoming events count
groupSchema.virtual('upcomingEventsCount').get(function() {
  return this.stats.upcomingEvents;
});

// Ensure virtuals are included in JSON output
groupSchema.set('toJSON', { virtuals: true });
groupSchema.set('toObject', { virtuals: true });

// Middleware to ensure organizer is in members list
groupSchema.pre('save', function(next) {
  if (this.isNew) {
    // Add organizer to members list with organizer role
    this.members.push({
      user: this.organizer,
      role: 'organizer'
    });
  }
  next();
});

module.exports = mongoose.model('Group', groupSchema);