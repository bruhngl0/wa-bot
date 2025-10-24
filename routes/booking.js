const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const UserSession = require('../models/UserSession');
const { verifyPayment, handlePaymentSuccess, handlePaymentFailure } = require('../services/paymentService');

// Get all bookings (admin endpoint)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, center, sport, date } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (center) filter.center = center;
    if (sport) filter.sport = sport;
    if (date) filter.date = new Date(date);
    
    const bookings = await Booking.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Booking.countDocuments(filter);
    
    res.json({
      bookings,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// Get booking by ID
router.get('/:id', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    res.json(booking);
  } catch (error) {
    console.error('Error fetching booking:', error);
    res.status(500).json({ error: 'Failed to fetch booking' });
  }
});

// Get bookings by contact number
router.get('/contact/:contactNumber', async (req, res) => {
  try {
    const bookings = await Booking.find({ contactNumber: req.params.contactNumber })
      .sort({ createdAt: -1 });
    
    res.json(bookings);
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// Update booking status
router.patch('/:id/status', async (req, res) => {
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
    
    res.json(booking);
  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ error: 'Failed to update booking status' });
  }
});

// Cancel booking
router.patch('/:id/cancel', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }
    
    booking.status = 'cancelled';
    await booking.save();
    
    // Send cancellation message
    const { sendWhatsAppMessage } = require('../services/whatsappService');
    
    const cancellationMessage = `❌ *Booking Cancelled*

Your booking has been cancelled:

• Booking ID: ${booking._id}
• Sport: ${booking.sport}
• Center: ${booking.center}
• Date: ${booking.date.toDateString()}
• Time: ${booking.timeSlot}

If you made a payment, a refund will be processed within 3-5 business days.

To make a new booking, reply with "book" or "start".`;

    await sendWhatsAppMessage(booking.contactNumber, cancellationMessage);
    
    res.json(booking);
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// Payment callback endpoint
router.post('/payment/callback', async (req, res) => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;
    
    // Find booking by order ID
    const booking = await Booking.findOne({ orderId: razorpay_order_id });
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Verify payment
    const orderDetails = { id: razorpay_order_id };
    const isValidPayment = await verifyPayment(razorpay_payment_id, razorpay_signature, orderDetails);
    
    if (isValidPayment) {
      await handlePaymentSuccess(razorpay_payment_id, booking._id);
      res.json({ success: true, message: 'Payment verified successfully' });
    } else {
      await handlePaymentFailure(booking._id, 'Payment verification failed');
      res.status(400).json({ error: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Payment callback error:', error);
    res.status(500).json({ error: 'Payment callback failed' });
  }
});

// Get booking statistics
router.get('/stats/overview', async (req, res) => {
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
      sportStats,
      centerStats
    });
  } catch (error) {
    console.error('Error fetching booking stats:', error);
    res.status(500).json({ error: 'Failed to fetch booking statistics' });
  }
});

// Get bookings by date range
router.get('/date-range/:startDate/:endDate', async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    const { page = 1, limit = 10 } = req.query;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const bookings = await Booking.find({
      date: {
        $gte: start,
        $lte: end
      }
    })
    .sort({ date: 1, timeSlot: 1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
    
    const total = await Booking.countDocuments({
      date: {
        $gte: start,
        $lte: end
      }
    });
    
    res.json({
      bookings,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching bookings by date range:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

module.exports = router;
