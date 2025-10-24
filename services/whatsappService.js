const twilio = require('twilio');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

/**
 * Send a WhatsApp message to a contact
 * @param {string} contactNumber - The recipient's phone number
 * @param {string} message - The message to send
 * @param {string} mediaUrl - Optional media URL to include
 */
async function sendWhatsAppMessage(contactNumber, message, mediaUrl = null) {
  try {
    const messageOptions = {
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `whatsapp:${contactNumber}`,
      body: message
    };

    if (mediaUrl) {
      messageOptions.mediaUrl = [mediaUrl];
    }

    const result = await client.messages.create(messageOptions);
    console.log(`Message sent successfully: ${result.sid}`);
    return result;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    throw error;
  }
}

/**
 * Send a message with quick reply buttons
 * @param {string} contactNumber - The recipient's phone number
 * @param {string} message - The message text
 * @param {Array} buttons - Array of button objects with {id, title}
 */
async function sendMessageWithButtons(contactNumber, message, buttons) {
  try {
    // WhatsApp doesn't support interactive buttons in the same way as other platforms
    // We'll send the message with numbered options instead
    let messageWithOptions = message + '\n\n';
    
    buttons.forEach((button, index) => {
      messageWithOptions += `${index + 1}. ${button.title}\n`;
    });
    
    messageWithOptions += '\nPlease reply with the number of your choice.';
    
    return await sendWhatsAppMessage(contactNumber, messageWithOptions);
  } catch (error) {
    console.error('Error sending message with buttons:', error);
    throw error;
  }
}

/**
 * Send a message with a list of options
 * @param {string} contactNumber - The recipient's phone number
 * @param {string} message - The message text
 * @param {Array} options - Array of option objects with {id, title, description}
 */
async function sendMessageWithList(contactNumber, message, options) {
  try {
    let messageWithOptions = message + '\n\n';
    
    options.forEach((option, index) => {
      messageWithOptions += `${index + 1}. *${option.title}*\n`;
      if (option.description) {
        messageWithOptions += `   ${option.description}\n`;
      }
      messageWithOptions += '\n';
    });
    
    messageWithOptions += 'Please reply with the number of your choice.';
    
    return await sendWhatsAppMessage(contactNumber, messageWithOptions);
  } catch (error) {
    console.error('Error sending message with list:', error);
    throw error;
  }
}

/**
 * Send a calendar-like date picker message
 * @param {string} contactNumber - The recipient's phone number
 * @param {string} message - The message text
 * @param {Array} availableDates - Array of available dates
 */
async function sendDatePicker(contactNumber, message, availableDates) {
  try {
    let messageWithDates = message + '\n\n*Available Dates:*\n\n';
    
    availableDates.forEach((date, index) => {
      const dateStr = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      messageWithDates += `${index + 1}. ${dateStr}\n`;
    });
    
    messageWithDates += '\nPlease reply with the number of your preferred date.';
    
    return await sendWhatsAppMessage(contactNumber, messageWithDates);
  } catch (error) {
    console.error('Error sending date picker:', error);
    throw error;
  }
}

/**
 * Send a time slot picker message
 * @param {string} contactNumber - The recipient's phone number
 * @param {string} message - The message text
 * @param {Array} timeSlots - Array of available time slots
 */
async function sendTimeSlotPicker(contactNumber, message, timeSlots) {
  try {
    let messageWithSlots = message + '\n\n*Available Time Slots:*\n\n';
    
    timeSlots.forEach((slot, index) => {
      messageWithSlots += `${index + 1}. ${slot}\n`;
    });
    
    messageWithSlots += '\nPlease reply with the number of your preferred time slot.';
    
    return await sendWhatsAppMessage(contactNumber, messageWithSlots);
  } catch (error) {
    console.error('Error sending time slot picker:', error);
    throw error;
  }
}

/**
 * Send a payment link message
 * @param {string} contactNumber - The recipient's phone number
 * @param {string} message - The message text
 * @param {string} paymentLink - The Razorpay payment link
 */
async function sendPaymentLink(contactNumber, message, paymentLink) {
  try {
    const paymentMessage = `${message}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💳 *SECURE PAYMENT LINK*

🔗 ${paymentLink}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📱 *Payment Instructions:*

1️⃣ Click the payment link above
2️⃣ Complete payment using UPI/Card/Net Banking
3️⃣ Reply "Done" after successful payment
4️⃣ Receive instant booking confirmation

🔒 *100% Secure with Razorpay*

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Reply "Done" after payment to confirm your booking* ⬇️`;
    
    return await sendWhatsAppMessage(contactNumber, paymentMessage);
  } catch (error) {
    console.error('Error sending payment link:', error);
    throw error;
  }
}

module.exports = {
  sendWhatsAppMessage,
  sendMessageWithButtons,
  sendMessageWithList,
  sendDatePicker,
  sendTimeSlotPicker,
  sendPaymentLink
};
