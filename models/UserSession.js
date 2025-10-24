const mongoose = require('mongoose');

const userSessionSchema = new mongoose.Schema({
  contactNumber: {
    type: String,
    required: true,
    unique: true
  },
  
  // Current conversation state
  currentStep: {
    type: String,
    enum: [
      'greeting',
      'sport_selection',
      'center_selection',
      'date_selection',
      'time_selection',
      'player_count',
      'personal_details',
      'payment',
      'confirmation',
      'add_ons',
      'completed'
    ],
    default: 'greeting'
  },
  
  // Temporary data being collected
  tempData: {
    sport: String,
    center: String,
    location: String,
    date: Date,
    timeSlot: String,
    numberOfPlayers: Number,
    name: String,
    age: Number,
    gender: String,
    addOnServices: [{
      service: String,
      price: Number
    }]
  },
  
  // Session metadata
  lastActivity: {
    type: Date,
    default: Date.now
  },
  messageCount: {
    type: Number,
    default: 0
  },
  
  // Booking reference (if booking is created)
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  }
}, {
  timestamps: true
});

// Update lastActivity on save
userSessionSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

// Index for efficient queries
userSessionSchema.index({ contactNumber: 1 });
userSessionSchema.index({ lastActivity: 1 });

// Auto-cleanup old sessions (older than 24 hours)
userSessionSchema.index({ lastActivity: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('UserSession', userSessionSchema);
