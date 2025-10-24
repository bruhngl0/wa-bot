const express = require('express');
const twilio = require('twilio');
const router = express.Router();

const UserSession = require('../models/UserSession');
const Booking = require('../models/Booking');
const { getCentersBySport, getCenterByName, calculatePrice } = require('../config/centers');
const { handleMessage } = require('../services/messageHandler');
const { sendWhatsAppMessage } = require('../services/whatsappService');

// Twilio webhook verification
router.get('/', (req, res) => {
  const twilioSignature = req.headers['x-twilio-signature'];
  const url = req.protocol + '://' + req.get('host') + req.originalUrl;
  
  if (twilio.validateRequest(process.env.TWILIO_AUTH_TOKEN, twilioSignature, url, req.body)) {
    res.status(200).send('OK');
  } else {
    res.status(403).send('Forbidden');
  }
});

// Handle incoming WhatsApp messages
router.post('/', async (req, res) => {
  try {
    // Skip signature verification for testing
    // const twilioSignature = req.headers['x-twilio-signature'];
    // const url = req.protocol + '://' + req.get('host') + req.originalUrl;
    // if (!twilio.validateRequest(process.env.TWILIO_AUTH_TOKEN, twilioSignature, url, req.body)) {
    //   return res.status(403).send('Forbidden');
    // }
    
    const { Body, From, MessageSid } = req.body;
    
    // Extract phone number (remove whatsapp: prefix and ensure + prefix)
    let contactNumber = From.replace('whatsapp:', '');
    if (!contactNumber.startsWith('+')) {
      contactNumber = '+' + contactNumber;
    }
    const message = Body.trim();
    
    console.log(`Received message from ${contactNumber}: ${message}`);
    
    // Handle the message
    await handleMessage(contactNumber, message, MessageSid);
    
    res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Error processing message');
  }
});

// Handle payment confirmation
router.post('/payment-confirmation', async (req, res) => {
  try {
    const { contactNumber, transactionId, paymentStatus } = req.body;
    
    if (paymentStatus === 'completed') {
      // Find the user session
      const session = await UserSession.findOne({ contactNumber });
      
      if (session && session.bookingId) {
        // Update booking with transaction ID
        await Booking.findByIdAndUpdate(session.bookingId, {
          transactionId,
          paymentStatus: 'completed',
          status: 'confirmed'
        });
        
        // Send confirmation message
        const booking = await Booking.findById(session.bookingId);
        await sendConfirmationMessage(contactNumber, booking);
        
        // Update session to completed
        session.currentStep = 'completed';
        await session.save();
      }
    }
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({ error: 'Failed to process payment confirmation' });
  }
});

// Send confirmation message
async function sendConfirmationMessage(contactNumber, booking) {
  const dateStr = booking.date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  const addOnsText = booking.addOnServices.length > 0 ? 
    booking.addOnServices.map(a => `• ${a.service} (₹${a.price})`).join('\n') : 
    '• No add-ons selected';
  
  const message = `🎉 *BOOKING CONFIRMED!* 🎉

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ *Your premium sports experience is confirmed!*

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋 *Booking Details:*

🏓 *Sport:* ${booking.sport}
🏢 *Venue:* ${booking.center}
📍 *Location:* ${booking.location}
📅 *Date:* ${dateStr}
⏰ *Time:* ${booking.timeSlot}
👥 *Players:* ${booking.numberOfPlayers}
💰 *Total Paid:* ₹${booking.amount}

💎 *Add-on Services:*
${addOnsText}

🔑 *Transaction ID:* ${booking.transactionId}
📝 *Booking ID:* ${booking._id}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📌 *Important Instructions:*

• ⏰ Please arrive 15 minutes before your booking time
• 🏓 Bring appropriate sports attire and equipment
• 📱 Keep this confirmation message for reference
• 🚗 Parking facilities available at all venues

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎯 *Thank you for choosing Premium Sports Booking!*

We look forward to providing you with an exceptional sports experience! 🏆

*Need help? Contact our support team anytime.*`;

  await sendWhatsAppMessage(contactNumber, message);
}

module.exports = router;
