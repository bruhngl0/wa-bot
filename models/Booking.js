const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  // User Information
  name: {
    type: String,
    required: true,
    trim: true
  },
  contactNumber: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number,
    min: 1,
    max: 120
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other', 'Prefer not to say']
  },
  
  // Booking Details
  sport: {
    type: String,
    required: true,
    enum: ['Pickleball', 'Padel']
  },
  center: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: Date,
    required: true
  },
  timeSlot: {
    type: String,
    required: true,
    trim: true
  },
  numberOfPlayers: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  },
  
  // Payment Information
  transactionId: {
    type: String,
    unique: true,
    sparse: true // Allows null values but ensures uniqueness when present
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  amount: {
    type: Number,
    required: true
  },
  
  // Booking Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending'
  },
  
  // Additional Services
  addOnServices: [{
    service: {
      type: String,
      enum: ['Spa', 'Gym', 'Sauna']
    },
    price: Number
  }],
  
  // Metadata
  whatsappMessageId: String,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  
  // Follow-up tracking
  followUpSent: {
    type: Boolean,
    default: false
  },
  followUpDate: Date
});

// Update the updatedAt field before saving
bookingSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Index for efficient queries
bookingSchema.index({ contactNumber: 1, date: 1 });
bookingSchema.index({ date: 1, timeSlot: 1, center: 1 });
bookingSchema.index({ transactionId: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
