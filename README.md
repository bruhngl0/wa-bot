# WhatsApp Sports Booking Bot

A comprehensive WhatsApp bot for booking sports activities (Pickleball & Padel) with integrated payment processing and admin dashboard.

## Features

- 🏓 **Sports Selection**: Choose between Pickleball and Padel
- 🏢 **Center Selection**: Multiple premium locations (JW Marriott, Taj West End, ITC Gardenia)
- 📅 **Date & Time Booking**: Calendar integration with available time slots
- 👥 **Player Management**: Support for 1-10 players per booking
- 💳 **Payment Integration**: Razorpay payment processing with UPI support
- 🎯 **Add-on Services**: Spa, Gym, and Sauna options
- 📊 **Admin Dashboard**: NocoDB integration for booking management
- 🔄 **Real-time Updates**: WhatsApp notifications for booking status

## Tech Stack

- **Backend**: Node.js with Express
- **Database**: MongoDB Atlas
- **WhatsApp API**: Twilio WhatsApp Business API
- **Payment**: Razorpay
- **Admin Panel**: NocoDB
- **Hosting**: Render/Railway (free tier)

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd wa-bot
npm install
```

### 2. Environment Setup

Copy the environment template and fill in your credentials:

```bash
cp env.example .env
```

Update `.env` with your actual credentials:

```env
# WhatsApp Business API (Twilio)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=whatsapp:+14155238886

# MongoDB Atlas
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/wa-bot

# Razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Server Configuration
PORT=3000
NODE_ENV=production
BASE_URL=https://your-app-url.com

# Admin API Key
ADMIN_API_KEY=your_secure_admin_key

# NocoDB (Optional)
NOCODB_URL=your_nocodb_url
NOCODB_API_KEY=your_nocodb_api_key
NOCODB_PROJECT_ID=your_project_id
```

### 3. Run the Application

```bash
# Development
npm run dev

# Production
npm start
```

## Setup Guide

### 1. Twilio WhatsApp Setup

1. Create a Twilio account at [twilio.com](https://twilio.com)
2. Get a WhatsApp Business API number
3. Configure webhook URL: `https://your-domain.com/webhook`
4. Add your credentials to `.env`

### 2. MongoDB Atlas Setup

1. Create a free account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a new cluster
3. Get your connection string
4. Add to `.env` as `MONGODB_URI`

### 3. Razorpay Setup

1. Create account at [razorpay.com](https://razorpay.com)
2. Get your API keys from dashboard
3. Add to `.env`

### 4. NocoDB Admin Dashboard

1. Create free account at [nocodb.com](https://nocodb.com)
2. Create new project
3. Connect to your MongoDB Atlas database
4. Select the `bookings` collection
5. Get your API credentials and add to `.env`

### 5. Deployment (Render)

1. Connect your GitHub repository to Render
2. Create a new Web Service
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Add environment variables from your `.env` file
6. Deploy!

## API Endpoints

### Webhook Endpoints
- `POST /webhook` - Twilio WhatsApp webhook
- `POST /webhook/payment-confirmation` - Payment confirmation

### Booking Endpoints
- `GET /api/bookings` - Get all bookings (with filters)
- `GET /api/bookings/:id` - Get specific booking
- `GET /api/bookings/contact/:contactNumber` - Get user's bookings
- `PATCH /api/bookings/:id/status` - Update booking status
- `PATCH /api/bookings/:id/cancel` - Cancel booking

### Admin Endpoints
- `GET /api/admin/dashboard` - Dashboard overview
- `GET /api/admin/bookings/recent` - Recent bookings
- `GET /api/admin/bookings/date-range` - Bookings by date range
- `POST /api/admin/broadcast` - Send broadcast messages
- `GET /api/admin/nocodb/stats` - NocoDB statistics

## Bot Conversation Flow

1. **Greeting** → Welcome message and sport selection
2. **Sport Selection** → Pickleball or Padel
3. **Center Selection** → Choose from available centers
4. **Date Selection** → Pick from available dates
5. **Time Selection** → Choose time slot
6. **Player Count** → Number of players (1-10)
7. **Personal Details** → Name collection
8. **Add-ons** → Optional services (Spa, Gym, Sauna)
9. **Payment** → Razorpay payment link
10. **Confirmation** → Booking confirmation message

## Database Schema

### Booking Model
```javascript
{
  name: String,
  contactNumber: String,
  age: Number,
  gender: String,
  sport: String, // 'Pickleball' or 'Padel'
  center: String,
  location: String,
  date: Date,
  timeSlot: String,
  numberOfPlayers: Number,
  transactionId: String,
  paymentStatus: String, // 'pending', 'completed', 'failed', 'refunded'
  amount: Number,
  status: String, // 'pending', 'confirmed', 'cancelled', 'completed'
  addOnServices: [{
    service: String,
    price: Number
  }],
  whatsappMessageId: String,
  createdAt: Date,
  updatedAt: Date
}
```

### UserSession Model
```javascript
{
  contactNumber: String,
  currentStep: String,
  tempData: Object,
  lastActivity: Date,
  messageCount: Number,
  bookingId: ObjectId
}
```

## Pricing Structure

### Base Prices (per hour)
- **Pickleball**: ₹500 base + ₹100 per additional player
- **Padel**: ₹800 base + ₹150 per additional player

### Add-on Services
- **Spa**: ₹2000
- **Gym Access**: ₹500
- **Sauna**: ₹800

## Admin Dashboard Features

- 📊 **Analytics**: Revenue, booking trends, popular sports/centers
- 📅 **Calendar View**: Visual booking calendar
- 📋 **Table View**: Detailed booking management
- 🔍 **Filtering**: By date, center, sport, status
- 📈 **Charts**: Revenue and booking analytics
- 👥 **User Management**: View and manage user sessions
- 📢 **Broadcast**: Send messages to multiple users

## Security Features

- Rate limiting (100 requests per 15 minutes)
- Helmet.js for security headers
- Input validation and sanitization
- API key authentication for admin endpoints
- CORS configuration

## Monitoring & Logging

- Health check endpoint: `GET /health`
- Comprehensive error logging
- Payment verification
- Session management with auto-cleanup

## Support

For support or questions:
- Check the logs for error details
- Verify all environment variables are set
- Ensure webhook URLs are correctly configured
- Test payment integration in sandbox mode first

## License

MIT License - feel free to use and modify for your needs.
