const moment = require('moment');
const UserSession = require('../models/UserSession');
const Booking = require('../models/Booking');
const { getCentersBySport, getCenterByName, calculatePrice } = require('../config/centers');
const { 
  sendWhatsAppMessage, 
  sendMessageWithList, 
  sendDatePicker, 
  sendTimeSlotPicker,
  sendPaymentLink 
} = require('./whatsappService');
const { createPaymentLink } = require('./paymentService');

/**
 * Handle incoming WhatsApp messages
 * @param {string} contactNumber - The sender's phone number
 * @param {string} message - The message content
 * @param {string} messageId - The WhatsApp message ID
 */
async function handleMessage(contactNumber, message, messageId) {
  try {
    // Get or create user session
    let session = await UserSession.findOne({ contactNumber });
    
    if (!session) {
      session = new UserSession({ contactNumber });
      await session.save();
    }
    
    // Update message count and last activity
    session.messageCount += 1;
    await session.save();
    
    // Check if user wants to start fresh (regardless of current step)
    const greetingWords = ['hi', 'hello', 'hey', 'hii', 'hiii', 'start', 'book', 'booking', 'new', 'fresh'];
    const isGreeting = greetingWords.some(word => 
      message.toLowerCase().includes(word.toLowerCase())
    );
    
    if (isGreeting && session.currentStep !== 'greeting') {
      // Reset session and start fresh
      session.currentStep = 'greeting';
      session.tempData = {};
      await session.save();
      await handleGreeting(session, message);
      return;
    }
    
    // Handle different conversation steps
    switch (session.currentStep) {
      case 'greeting':
        await handleGreeting(session, message);
        break;
      case 'sport_selection':
        await handleSportSelection(session, message);
        break;
      case 'center_selection':
        await handleCenterSelection(session, message);
        break;
      case 'date_selection':
        await handleDateSelection(session, message);
        break;
      case 'time_selection':
        await handleTimeSelection(session, message);
        break;
      case 'player_count':
        await handlePlayerCount(session, message);
        break;
      case 'personal_details':
        await handlePersonalDetails(session, message);
        break;
      case 'payment':
        await handlePayment(session, message);
        break;
      case 'add_ons':
        await handleAddOns(session, message);
        break;
      default:
        await handleDefault(session, message);
    }
  } catch (error) {
    console.error('Error handling message:', error);
    await sendWhatsAppMessage(contactNumber, 'Sorry, something went wrong. Please try again or contact support.');
  }
}

/**
 * Handle greeting and start the conversation
 */
async function handleGreeting(session, message) {
  const greetingMessage = `🏓 *Welcome to Premium Sports Booking!*

🎯 *Your Gateway to Elite Sports Experience*

I'm your personal sports booking assistant! I'll help you reserve the perfect slot for your favorite sport at premium locations.

✨ *What makes us special:*
• 🏆 Premium venues (JW Marriott, Taj West End, ITC Gardenia)
• 🎾 Professional-grade courts
• 💎 Add-on services (Spa, Gym, Sauna)
• 💳 Secure payment with Razorpay

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🏓 *Choose Your Sport:*

1️⃣ *Pickleball* 🏓
   Fast-paced paddle sport perfect for all ages

2️⃣ *Padel* 🎾
   Tennis-like sport with walls for exciting rallies

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Reply with the number (1 or 2) to continue* ⬇️`;

  await sendMessageWithList(session.contactNumber, greetingMessage, [
    { id: '1', title: '🏓 Pickleball', description: 'Fast-paced paddle sport' },
    { id: '2', title: '🎾 Padel', description: 'Tennis-like sport with walls' }
  ]);
  
  session.currentStep = 'sport_selection';
  await session.save();
}

/**
 * Handle sport selection
 */
async function handleSportSelection(session, message) {
  const choice = parseInt(message.trim());
  
  if (choice === 1) {
    session.tempData.sport = 'Pickleball';
  } else if (choice === 2) {
    session.tempData.sport = 'Padel';
  } else {
    await sendWhatsAppMessage(session.contactNumber, 'Please select a valid option (1 or 2).');
    return;
  }
  
  // Get available centers for the selected sport
  const centers = getCentersBySport(session.tempData.sport);
  
  const centerMessage = `🎉 *Excellent Choice!*

You've selected *${session.tempData.sport}* 🏓

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🏢 *Select Your Premium Venue:*

${centers.map((center, index) => 
  `${index + 1}️⃣ *${center.name}*\n   📍 ${center.location}\n   💰 Starting from ₹${center.pricing[session.tempData.sport].basePrice}\n`
).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Reply with the number (1-${centers.length}) to select your venue* ⬇️`;

  const centerOptions = centers.map((center, index) => ({
    id: (index + 1).toString(),
    title: center.name,
    description: `📍 ${center.location} • ₹${center.pricing[session.tempData.sport].basePrice}+`
  }));
  
  await sendMessageWithList(session.contactNumber, centerMessage, centerOptions);
  
  session.currentStep = 'center_selection';
  await session.save();
}

/**
 * Handle center selection
 */
async function handleCenterSelection(session, message) {
  const choice = parseInt(message.trim());
  const centers = getCentersBySport(session.tempData.sport);
  
  if (choice < 1 || choice > centers.length) {
    await sendWhatsAppMessage(session.contactNumber, 'Please select a valid center option.');
    return;
  }
  
  const selectedCenter = centers[choice - 1];
  session.tempData.center = selectedCenter.name;
  session.tempData.location = selectedCenter.location;
  
  // Generate available dates (next 7 days)
  const availableDates = generateAvailableDates();
  
  const dateMessage = `🎯 *Perfect Choice!*

You've selected *${selectedCenter.name}* 🏢
📍 ${selectedCenter.location}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📅 *Choose Your Preferred Date:*

${availableDates.map((date, index) => {
  const dateStr = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });
  return `${index + 1}️⃣ *${dateStr}*`;
}).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Reply with the number (1-${availableDates.length}) to select your date* ⬇️`;

  await sendDatePicker(session.contactNumber, dateMessage, availableDates);
  
  session.currentStep = 'date_selection';
  await session.save();
}

/**
 * Handle date selection
 */
async function handleDateSelection(session, message) {
  const choice = parseInt(message.trim());
  const availableDates = generateAvailableDates();
  
  if (choice < 1 || choice > availableDates.length) {
    await sendWhatsAppMessage(session.contactNumber, 'Please select a valid date option.');
    return;
  }
  
  const selectedDate = availableDates[choice - 1];
  session.tempData.date = selectedDate;
  
  // Get available time slots for the selected center
  const center = getCenterByName(session.tempData.center);
  const timeSlots = center.timeSlots;
  
  const dateStr = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  const timeMessage = `📅 *Date Confirmed!*

You've selected *${dateStr}* ✅

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⏰ *Available Time Slots:*

${timeSlots.map((slot, index) => 
  `${index + 1}️⃣ *${slot}*`
).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Reply with the number (1-${timeSlots.length}) to select your time* ⬇️`;

  await sendTimeSlotPicker(session.contactNumber, timeMessage, timeSlots);
  
  session.currentStep = 'time_selection';
  await session.save();
}

/**
 * Handle time slot selection
 */
async function handleTimeSelection(session, message) {
  const choice = parseInt(message.trim());
  const center = getCenterByName(session.tempData.center);
  
  if (choice < 1 || choice > center.timeSlots.length) {
    await sendWhatsAppMessage(session.contactNumber, 'Please select a valid time slot option.');
    return;
  }
  
  const selectedTimeSlot = center.timeSlots[choice - 1];
  session.tempData.timeSlot = selectedTimeSlot;
  
  const playerMessage = `⏰ *Time Slot Confirmed!*

You've selected *${selectedTimeSlot}* ✅

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

👥 *How many players will be playing?*

*Please enter a number between 1-10:*

1️⃣ Solo player
2️⃣ 2 players (doubles)
3️⃣ 3 players
4️⃣ 4 players (full court)
5️⃣ 5+ players (group booking)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Type the number of players (1-10)* ⬇️`;

  await sendWhatsAppMessage(session.contactNumber, playerMessage);
  
  session.currentStep = 'player_count';
  await session.save();
}

/**
 * Handle player count input
 */
async function handlePlayerCount(session, message) {
  const playerCount = parseInt(message.trim());
  
  if (isNaN(playerCount) || playerCount < 1 || playerCount > 10) {
    await sendWhatsAppMessage(session.contactNumber, 'Please enter a valid number of players (1-10).');
    return;
  }
  
  session.tempData.numberOfPlayers = playerCount;
  
  const playerText = playerCount === 1 ? 'Solo player' : 
                    playerCount === 2 ? '2 players (doubles)' :
                    playerCount === 4 ? '4 players (full court)' :
                    `${playerCount} players`;
  
  const personalMessage = `👥 *Player Count Confirmed!*

You've selected *${playerText}* ✅

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📝 *Personal Information Required*

To complete your booking, I need your details:

*Please provide your full name:*

*Example: John Smith*

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Type your full name* ⬇️`;

  await sendWhatsAppMessage(session.contactNumber, personalMessage);
  
  session.currentStep = 'personal_details';
  await session.save();
}

/**
 * Handle personal details collection
 */
async function handlePersonalDetails(session, message) {
  // This is a simplified version - in a real implementation, you'd collect name, age, gender separately
  session.tempData.name = message.trim();
  
  // Calculate total price
  const totalPrice = calculatePrice(
    session.tempData.center,
    session.tempData.sport,
    session.tempData.numberOfPlayers
  );
  
  // Create booking record
  const booking = new Booking({
    name: session.tempData.name,
    contactNumber: session.contactNumber,
    sport: session.tempData.sport,
    center: session.tempData.center,
    location: session.tempData.location,
    date: session.tempData.date,
    timeSlot: session.tempData.timeSlot,
    numberOfPlayers: session.tempData.numberOfPlayers,
    amount: totalPrice,
    status: 'pending'
  });
  
  await booking.save();
  
  // Update session with booking ID
  session.bookingId = booking._id;
  session.currentStep = 'payment';
  await session.save();
  
  // Create payment link
  const paymentLink = await createPaymentLink(booking, totalPrice);
  
  const dateStr = session.tempData.date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  const paymentMessage = `📋 *Booking Summary*

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🏓 *Sport:* ${session.tempData.sport}
🏢 *Venue:* ${session.tempData.center}
📍 *Location:* ${session.tempData.location}
📅 *Date:* ${dateStr}
⏰ *Time:* ${session.tempData.timeSlot}
👥 *Players:* ${session.tempData.numberOfPlayers}
💰 *Base Price:* ₹${totalPrice}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💎 *Premium Add-on Services*

Enhance your experience with our premium services:

1️⃣ *Spa Treatment* 🧖‍♀️
   ₹2,000 - Relaxing spa session

2️⃣ *Gym Access* 💪
   ₹500 - Full gym facility access

3️⃣ *Sauna Session* 🧖‍♂️
   ₹800 - Premium sauna experience

4️⃣ *No Add-ons* ⏭️
   Proceed directly to payment

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Reply with the number (1-4) to select add-ons* ⬇️`;

  await sendMessageWithList(session.contactNumber, paymentMessage, [
    { id: '1', title: '🧖‍♀️ Spa Treatment', description: '₹2,000 - Relaxing spa session' },
    { id: '2', title: '💪 Gym Access', description: '₹500 - Full gym facility access' },
    { id: '3', title: '🧖‍♂️ Sauna Session', description: '₹800 - Premium sauna experience' },
    { id: '4', title: '⏭️ No Add-ons', description: 'Proceed directly to payment' }
  ]);
  
  session.currentStep = 'add_ons';
  await session.save();
}

/**
 * Handle add-on services selection
 */
async function handleAddOns(session, message) {
  const choice = parseInt(message.trim());
  const booking = await Booking.findById(session.bookingId);
  
  if (choice >= 1 && choice <= 3) {
    const addOns = [
      { service: 'Spa', price: 2000 },
      { service: 'Gym', price: 500 },
      { service: 'Sauna', price: 800 }
    ];
    
    const selectedAddOn = addOns[choice - 1];
    booking.addOnServices.push(selectedAddOn);
    booking.amount += selectedAddOn.price;
    await booking.save();
    
    await sendWhatsAppMessage(session.contactNumber, `Added ${selectedAddOn.service} (₹${selectedAddOn.price}) to your booking.`);
  }
  
  // Create payment link
  const paymentLink = await createPaymentLink(booking, booking.amount);
  
  const dateStr = booking.date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  const addOnsText = booking.addOnServices.length > 0 ? 
    booking.addOnServices.map(a => `• ${a.service} (₹${a.price})`).join('\n') : 
    '• No add-ons selected';
  
  const finalMessage = `💳 *Final Booking Summary*

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🏓 *Sport:* ${booking.sport}
🏢 *Venue:* ${booking.center}
📍 *Location:* ${booking.location}
📅 *Date:* ${dateStr}
⏰ *Time:* ${booking.timeSlot}
👥 *Players:* ${booking.numberOfPlayers}

💎 *Add-on Services:*
${addOnsText}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💰 *Total Amount: ₹${booking.amount}*

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔒 *Secure Payment with Razorpay*

Complete your payment to confirm the booking.`;

  await sendPaymentLink(session.contactNumber, finalMessage, paymentLink);
  
  session.currentStep = 'payment';
  await session.save();
}

/**
 * Handle payment confirmation
 */
async function handlePayment(session, message) {
  if (message.toLowerCase().includes('done') || message.toLowerCase().includes('paid')) {
    // In a real implementation, you would verify the payment status
    const booking = await Booking.findById(session.bookingId);
    
    const confirmationMessage = `🎉 *Booking Confirmed!*

📋 *Booking Details:*
• Booking ID: ${booking._id}
• Sport: ${booking.sport}
• Center: ${booking.center}
• Date: ${booking.date.toDateString()}
• Time: ${booking.timeSlot}
• Players: ${booking.numberOfPlayers}
• Total Amount: ₹${booking.amount}

✅ Your slot has been reserved. Please arrive 15 minutes before your booking time.

Thank you for choosing our sports booking service! 🏓`;

    await sendWhatsAppMessage(session.contactNumber, confirmationMessage);
    
    session.currentStep = 'completed';
    await session.save();
  } else {
    await sendWhatsAppMessage(session.contactNumber, 'Please complete the payment and reply with "Done" to confirm your booking.');
  }
}

/**
 * Handle default/unexpected messages
 */
async function handleDefault(session, message) {
  // Check if it's a greeting message
  const greetingWords = ['hi', 'hello', 'hey', 'hii', 'hiii', 'start', 'book', 'booking'];
  const isGreeting = greetingWords.some(word => 
    message.toLowerCase().includes(word.toLowerCase())
  );
  
  if (isGreeting) {
    // Reset session and start fresh
    session.currentStep = 'greeting';
    session.tempData = {};
    await session.save();
    
    // Start the greeting flow
    await handleGreeting(session, message);
    return;
  }
  
  const defaultMessage = `I'm not sure how to help with that. 

To start a new booking, please reply with "book" or "start".

For support, please contact our customer service.`;

  await sendWhatsAppMessage(session.contactNumber, defaultMessage);
}

/**
 * Generate available dates (next 7 days)
 */
function generateAvailableDates() {
  const dates = [];
  const today = moment();
  
  for (let i = 1; i <= 7; i++) {
    dates.push(today.clone().add(i, 'days').toDate());
  }
  
  return dates;
}

module.exports = {
  handleMessage
};
