#!/usr/bin/env node

/**
 * Seed Data Script
 * This script creates sample data for testing
 */

const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const UserSession = require('../models/UserSession');
require('dotenv').config();

const sampleBookings = [
  {
    name: 'John Doe',
    contactNumber: '+919876543210',
    age: 28,
    gender: 'Male',
    sport: 'Pickleball',
    center: 'JW Marriott Bangalore',
    location: 'Bangalore',
    date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    timeSlot: '10:00 AM - 11:00 AM',
    numberOfPlayers: 2,
    transactionId: 'txn_sample_001',
    paymentStatus: 'completed',
    amount: 600,
    status: 'confirmed',
    addOnServices: [
      { service: 'Gym', price: 500 }
    ],
    whatsappMessageId: 'msg_sample_001',
    followUpSent: false
  },
  {
    name: 'Jane Smith',
    contactNumber: '+919876543211',
    age: 32,
    gender: 'Female',
    sport: 'Padel',
    center: 'Taj West End Bangalore',
    location: 'Bangalore',
    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // Day after tomorrow
    timeSlot: '06:00 PM - 07:00 PM',
    numberOfPlayers: 4,
    transactionId: 'txn_sample_002',
    paymentStatus: 'completed',
    amount: 1620,
    status: 'confirmed',
    addOnServices: [
      { service: 'Spa', price: 2500 },
      { service: 'Sauna', price: 1000 }
    ],
    whatsappMessageId: 'msg_sample_002',
    followUpSent: false
  },
  {
    name: 'Mike Johnson',
    contactNumber: '+919876543212',
    age: 25,
    gender: 'Male',
    sport: 'Pickleball',
    center: 'ITC Gardenia Bangalore',
    location: 'Bangalore',
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    timeSlot: '08:00 AM - 09:00 AM',
    numberOfPlayers: 1,
    paymentStatus: 'pending',
    amount: 550,
    status: 'pending',
    addOnServices: [],
    followUpSent: false
  }
];

const sampleSessions = [
  {
    contactNumber: '+919876543213',
    currentStep: 'sport_selection',
    tempData: {
      sport: 'Padel'
    },
    messageCount: 3,
    lastActivity: new Date()
  },
  {
    contactNumber: '+919876543214',
    currentStep: 'date_selection',
    tempData: {
      sport: 'Pickleball',
      center: 'JW Marriott Bangalore',
      location: 'Bangalore'
    },
    messageCount: 8,
    lastActivity: new Date(Date.now() - 30 * 60 * 1000) // 30 minutes ago
  }
];

async function seedData() {
  try {
    console.log('🌱 Seeding sample data...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');
    
    // Clear existing data (optional - remove this in production)
    console.log('🧹 Clearing existing data...');
    await Booking.deleteMany({});
    await UserSession.deleteMany({});
    console.log('✅ Existing data cleared');
    
    // Insert sample bookings
    console.log('📝 Inserting sample bookings...');
    const bookings = await Booking.insertMany(sampleBookings);
    console.log(`✅ Inserted ${bookings.length} sample bookings`);
    
    // Insert sample sessions
    console.log('📝 Inserting sample user sessions...');
    const sessions = await UserSession.insertMany(sampleSessions);
    console.log(`✅ Inserted ${sessions.length} sample sessions`);
    
    // Display summary
    console.log('\n📊 Sample Data Summary:');
    console.log(`• Total Bookings: ${bookings.length}`);
    console.log(`• Total Sessions: ${sessions.length}`);
    console.log(`• Confirmed Bookings: ${bookings.filter(b => b.status === 'confirmed').length}`);
    console.log(`• Pending Bookings: ${bookings.filter(b => b.status === 'pending').length}`);
    console.log(`• Total Revenue: ₹${bookings.reduce((sum, b) => sum + b.amount, 0)}`);
    
    console.log('\n🎉 Sample data seeded successfully!');
    console.log('\nYou can now:');
    console.log('1. Test the WhatsApp bot with the sample contact numbers');
    console.log('2. View the data in your NocoDB admin dashboard');
    console.log('3. Use the admin API endpoints to manage bookings');
    
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
  }
}

// Run seeding if called directly
if (require.main === module) {
  seedData();
}

module.exports = seedData;
