const Razorpay = require('razorpay');
const Booking = require('../models/Booking');

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

/**
 * Create a payment link for a booking
 * @param {Object} booking - The booking object
 * @param {number} amount - The amount to be paid
 * @returns {string} Payment link URL
 */
async function createPaymentLink(booking, amount) {
  try {
    const paymentLinkOptions = {
      amount: amount * 100, // Razorpay expects amount in paise
      currency: 'INR',
      description: `Sports Booking - ${booking.sport} at ${booking.center}`,
      customer: {
        name: booking.name,
        contact: booking.contactNumber,
        email: `${booking.contactNumber}@example.com` // You might want to collect email separately
      },
      notify: {
        sms: true,
        email: false
      },
      reminder_enable: true,
      callback_url: `${process.env.BASE_URL || 'http://localhost:3000'}/api/payment/callback`,
      callback_method: 'get'
    };

    const paymentLink = await razorpay.paymentLink.create(paymentLinkOptions);
    
    // Update booking with payment link ID
    booking.paymentLinkId = paymentLink.id;
    await booking.save();
    
    return paymentLink.short_url;
  } catch (error) {
    console.error('Error creating payment link:', error);
    throw error;
  }
}

/**
 * Verify payment and update booking status
 * @param {string} paymentId - Razorpay payment ID
 * @param {string} signature - Razorpay signature
 * @param {Object} orderDetails - Order details from Razorpay
 * @returns {boolean} Payment verification status
 */
async function verifyPayment(paymentId, signature, orderDetails) {
  try {
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderDetails.id}|${paymentId}`)
      .digest('hex');

    if (expectedSignature === signature) {
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error verifying payment:', error);
    return false;
  }
}

/**
 * Handle payment success callback
 * @param {string} paymentId - Razorpay payment ID
 * @param {string} bookingId - Booking ID
 */
async function handlePaymentSuccess(paymentId, bookingId) {
  try {
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
      throw new Error('Booking not found');
    }
    
    // Update booking status
    booking.paymentStatus = 'completed';
    booking.status = 'confirmed';
    booking.transactionId = paymentId;
    await booking.save();
    
    // Send confirmation message
    const { sendWhatsAppMessage } = require('./whatsappService');
    
    const confirmationMessage = `🎉 *Payment Successful!*

📋 *Booking Confirmed:*
• Booking ID: ${booking._id}
• Sport: ${booking.sport}
• Center: ${booking.center}
• Date: ${booking.date.toDateString()}
• Time: ${booking.timeSlot}
• Players: ${booking.numberOfPlayers}
• Transaction ID: ${paymentId}
• Total Amount: ₹${booking.amount}

✅ Your slot has been reserved. Please arrive 15 minutes before your booking time.

Thank you for choosing our sports booking service! 🏓`;

    await sendWhatsAppMessage(booking.contactNumber, confirmationMessage);
    
    return booking;
  } catch (error) {
    console.error('Error handling payment success:', error);
    throw error;
  }
}

/**
 * Handle payment failure
 * @param {string} bookingId - Booking ID
 * @param {string} reason - Failure reason
 */
async function handlePaymentFailure(bookingId, reason) {
  try {
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
      throw new Error('Booking not found');
    }
    
    // Update booking status
    booking.paymentStatus = 'failed';
    booking.status = 'cancelled';
    await booking.save();
    
    // Send failure message
    const { sendWhatsAppMessage } = require('./whatsappService');
    
    const failureMessage = `❌ *Payment Failed*

Your payment could not be processed. Reason: ${reason}

Please try booking again or contact our support team for assistance.

To start a new booking, reply with "book" or "start".`;

    await sendWhatsAppMessage(booking.contactNumber, failureMessage);
    
    return booking;
  } catch (error) {
    console.error('Error handling payment failure:', error);
    throw error;
  }
}

/**
 * Create a Razorpay order (alternative to payment links)
 * @param {Object} booking - The booking object
 * @param {number} amount - The amount to be paid
 * @returns {Object} Razorpay order details
 */
async function createOrder(booking, amount) {
  try {
    const orderOptions = {
      amount: amount * 100, // Amount in paise
      currency: 'INR',
      receipt: `booking_${booking._id}`,
      notes: {
        bookingId: booking._id.toString(),
        sport: booking.sport,
        center: booking.center,
        date: booking.date.toISOString(),
        timeSlot: booking.timeSlot
      }
    };

    const order = await razorpay.orders.create(orderOptions);
    
    // Update booking with order ID
    booking.orderId = order.id;
    await booking.save();
    
    return order;
  } catch (error) {
    console.error('Error creating order:', error);
    throw error;
  }
}

/**
 * Refund a payment
 * @param {string} paymentId - Razorpay payment ID
 * @param {number} amount - Amount to refund (optional, defaults to full amount)
 * @returns {Object} Refund details
 */
async function refundPayment(paymentId, amount = null) {
  try {
    const refundOptions = {
      payment_id: paymentId
    };
    
    if (amount) {
      refundOptions.amount = amount * 100; // Amount in paise
    }
    
    const refund = await razorpay.payments.refund(paymentId, refundOptions);
    
    // Update booking status
    const booking = await Booking.findOne({ transactionId: paymentId });
    if (booking) {
      booking.paymentStatus = 'refunded';
      booking.status = 'cancelled';
      await booking.save();
    }
    
    return refund;
  } catch (error) {
    console.error('Error processing refund:', error);
    throw error;
  }
}

module.exports = {
  createPaymentLink,
  verifyPayment,
  handlePaymentSuccess,
  handlePaymentFailure,
  createOrder,
  refundPayment
};
