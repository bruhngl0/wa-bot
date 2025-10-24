const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const UserSession = require('../models/UserSession');
const nocodbService = require('../services/nocodbService');

// Middleware to check admin authentication (you can implement your own auth logic)
const requireAuth = (req, res, next) => {
  // Simple API key authentication - replace with your preferred method
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

// Apply auth middleware to all admin routes
router.use(requireAuth);

// Get dashboard overview
router.get('/dashboard', async (req, res) => {
  try {
    const stats = await Booking.aggregate([
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalRevenue: { $sum: '$amount' },
          confirmedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] }
          },
          pendingBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          cancelledBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          }
        }
      }
    ]);

    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    const todayStats = await Booking.aggregate([
      {
        $match: {
          date: { $gte: startOfDay, $lte: endOfDay }
        }
      },
      {
        $group: {
          _id: null,
          todayBookings: { $sum: 1 },
          todayRevenue: { $sum: '$amount' }
        }
      }
    ]);

    const sportStats = await Booking.aggregate([
      {
        $group: {
          _id: '$sport',
          count: { $sum: 1 },
          revenue: { $sum: '$amount' }
        }
      }
    ]);

    const centerStats = await Booking.aggregate([
      {
        $group: {
          _id: '$center',
          count: { $sum: 1 },
          revenue: { $sum: '$amount' }
        }
      }
    ]);

    res.json({
      overview: stats[0] || {
        totalBookings: 0,
        totalRevenue: 0,
        confirmedBookings: 0,
        pendingBookings: 0,
        cancelledBookings: 0
      },
      today: todayStats[0] || {
        todayBookings: 0,
        todayRevenue: 0
      },
      sportStats,
      centerStats
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Get recent bookings
router.get('/bookings/recent', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const bookings = await Booking.find()
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .select('name contactNumber sport center date timeSlot status amount createdAt');
    
    res.json(bookings);
  } catch (error) {
    console.error('Error fetching recent bookings:', error);
    res.status(500).json({ error: 'Failed to fetch recent bookings' });
  }
});

// Get bookings by date range
router.get('/bookings/date-range', async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 20 } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const bookings = await Booking.find({
      date: { $gte: start, $lte: end }
    })
    .sort({ date: 1, timeSlot: 1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
    
    const total = await Booking.countDocuments({
      date: { $gte: start, $lte: end }
    });
    
    res.json({
      bookings,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Error fetching bookings by date range:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// Update booking status
router.patch('/bookings/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Sync to NocoDB
    await nocodbService.syncBooking(booking);
    
    res.json(booking);
  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ error: 'Failed to update booking status' });
  }
});

// Cancel booking
router.patch('/bookings/:id/cancel', async (req, res) => {
  try {
    const { reason } = req.body;
    
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }
    
    booking.status = 'cancelled';
    booking.cancellationReason = reason;
    await booking.save();
    
    // Sync to NocoDB
    await nocodbService.syncBooking(booking);
    
    // Send cancellation message to user
    const { sendWhatsAppMessage } = require('../services/whatsappService');
    
    const cancellationMessage = `❌ *Booking Cancelled*

Your booking has been cancelled by admin.

• Booking ID: ${booking._id}
• Sport: ${booking.sport}
• Center: ${booking.center}
• Date: ${booking.date.toDateString()}
• Time: ${booking.timeSlot}
• Reason: ${reason || 'No reason provided'}

If you made a payment, a refund will be processed within 3-5 business days.

To make a new booking, reply with "book" or "start".`;

    await sendWhatsAppMessage(booking.contactNumber, cancellationMessage);
    
    res.json(booking);
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// Get active user sessions
router.get('/sessions/active', async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    
    const sessions = await UserSession.find()
      .sort({ lastActivity: -1 })
      .limit(parseInt(limit))
      .select('contactNumber currentStep lastActivity messageCount createdAt');
    
    res.json(sessions);
  } catch (error) {
    console.error('Error fetching active sessions:', error);
    res.status(500).json({ error: 'Failed to fetch active sessions' });
  }
});

// Clear user session
router.delete('/sessions/:contactNumber', async (req, res) => {
  try {
    const { contactNumber } = req.params;
    
    const session = await UserSession.findOneAndDelete({ contactNumber });
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    res.json({ message: 'Session cleared successfully' });
  } catch (error) {
    console.error('Error clearing session:', error);
    res.status(500).json({ error: 'Failed to clear session' });
  }
});

// Send broadcast message
router.post('/broadcast', async (req, res) => {
  try {
    const { message, contactNumbers } = req.body;
    
    if (!message || !contactNumbers || !Array.isArray(contactNumbers)) {
      return res.status(400).json({ error: 'Message and contact numbers array are required' });
    }
    
    const { sendWhatsAppMessage } = require('../services/whatsappService');
    
    const results = [];
    
    for (const contactNumber of contactNumbers) {
      try {
        await sendWhatsAppMessage(contactNumber, message);
        results.push({ contactNumber, status: 'success' });
      } catch (error) {
        results.push({ contactNumber, status: 'failed', error: error.message });
      }
    }
    
    res.json({ results });
  } catch (error) {
    console.error('Error sending broadcast:', error);
    res.status(500).json({ error: 'Failed to send broadcast' });
  }
});

// Get NocoDB statistics
router.get('/nocodb/stats', async (req, res) => {
  try {
    const stats = await nocodbService.getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching NocoDB stats:', error);
    res.status(500).json({ error: 'Failed to fetch NocoDB statistics' });
  }
});

// Sync all bookings to NocoDB
router.post('/nocodb/sync', async (req, res) => {
  try {
    const bookings = await Booking.find();
    
    const results = [];
    
    for (const booking of bookings) {
      try {
        await nocodbService.syncBooking(booking);
        results.push({ bookingId: booking._id, status: 'success' });
      } catch (error) {
        results.push({ bookingId: booking._id, status: 'failed', error: error.message });
      }
    }
    
    res.json({ 
      message: 'Sync completed',
      results,
      total: bookings.length,
      successful: results.filter(r => r.status === 'success').length,
      failed: results.filter(r => r.status === 'failed').length
    });
  } catch (error) {
    console.error('Error syncing to NocoDB:', error);
    res.status(500).json({ error: 'Failed to sync to NocoDB' });
  }
});

module.exports = router;
