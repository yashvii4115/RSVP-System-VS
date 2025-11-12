const mongoose = require('mongoose');

const rsvpSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  status: {
    type: String,
    enum: ['attending', 'maybe', 'not_attending'],
    required: true,
    default: 'attending'
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters'],
    default: ''
  },
  guests: {
    type: Number,
    default: 0,
    min: [0, 'Number of guests cannot be negative'],
    max: [10, 'Cannot bring more than 10 guests']
  },
  specialRequests: {
    type: String,
    maxlength: [300, 'Special requests cannot be more than 300 characters'],
    default: ''
  },
  checkInTime: {
    type: Date
  },
  isCheckedIn: {
    type: Boolean,
    default: false
  },
  reminderSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Compound index to ensure one RSVP per user per event
rsvpSchema.index({ user: 1, event: 1 }, { unique: true });

// Additional indexes for queries
rsvpSchema.index({ event: 1, status: 1 });
rsvpSchema.index({ user: 1, status: 1 });
rsvpSchema.index({ createdAt: -1 });

// Virtual for total attendees (including guests)
rsvpSchema.virtual('totalAttendees').get(function() {
  return 1 + this.guests;
});

// Middleware to update event attendees when RSVP changes
rsvpSchema.post('save', async function() {
  const Event = mongoose.model('Event');
  const event = await Event.findById(this.event);
  
  if (event) {
    // Remove existing attendee entry
    event.attendees = event.attendees.filter(
      attendee => attendee.user.toString() !== this.user.toString()
    );
    
    // Add new attendee entry if status is not cancelled
    if (this.status !== 'not_attending') {
      // Map RSVP status to Event attendees status
      const statusMapping = {
        'attending': 'joined',
        'maybe': 'maybe',
        'not_attending': 'cancelled'
      };
      
      const mappedStatus = statusMapping[this.status] || 'joined';
      
      event.attendees.push({
        user: this.user,
        joinedAt: this.createdAt,
        status: mappedStatus
      });
    }
    
    try {
      await event.save();
    } catch (err) {
      // Log and continue — we don't want event save failures to break RSVP creation
      console.error('Failed to update event attendees after RSVP:', err.message);
    }
  }
});

// Middleware to update event attendees when RSVP is deleted
rsvpSchema.post('findOneAndDelete', async function(doc) {
  if (doc) {
    const Event = mongoose.model('Event');
    const event = await Event.findById(doc.event);
    
    if (event) {
      event.attendees = event.attendees.filter(
        attendee => attendee.user.toString() !== doc.user.toString()
      );
      await event.save();
    }
  }
});

// Static method to get RSVP statistics for an event
rsvpSchema.statics.getEventStats = async function(eventId) {
  const stats = await this.aggregate([
    { $match: { event: mongoose.Types.ObjectId(eventId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalGuests: { $sum: '$guests' }
      }
    }
  ]);
  
  const result = {
    attending: { count: 0, totalGuests: 0 },
    maybe: { count: 0, totalGuests: 0 },
    not_attending: { count: 0, totalGuests: 0 }
  };
  
  stats.forEach(stat => {
    result[stat._id] = {
      count: stat.count,
      totalGuests: stat.totalGuests
    };
  });
  
  return result;
};

// Static method to get user's RSVPs
rsvpSchema.statics.getUserRSVPs = async function(userId, status = null) {
  const query = { user: userId };
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('event', 'title date time location category')
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model('RSVP', rsvpSchema);