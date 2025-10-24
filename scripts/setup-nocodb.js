#!/usr/bin/env node

/**
 * NocoDB Setup Script
 * This script helps set up the NocoDB admin dashboard
 */

const mongoose = require('mongoose');
const nocodbService = require('../services/nocodbService');
require('dotenv').config();

async function setupNocoDB() {
  try {
    console.log('🚀 Setting up NocoDB integration...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');
    
    // Test NocoDB connection
    if (process.env.NOCODB_URL && process.env.NOCODB_API_KEY) {
      console.log('🔗 Testing NocoDB connection...');
      await nocodbService.setupTables();
      console.log('✅ NocoDB connection verified');
    } else {
      console.log('⚠️  NocoDB not configured - skipping setup');
      console.log('   To enable NocoDB, add the following to your .env file:');
      console.log('   NOCODB_URL=your_nocodb_url');
      console.log('   NOCODB_API_KEY=your_nocodb_api_key');
      console.log('   NOCODB_PROJECT_ID=your_project_id');
    }
    
    console.log('\n📋 Next steps:');
    console.log('1. Go to https://nocodb.com and create a free account');
    console.log('2. Create a new project');
    console.log('3. Connect to your MongoDB Atlas database');
    console.log('4. Select the "bookings" collection');
    console.log('5. Add your NocoDB credentials to .env');
    console.log('6. Run this script again to sync existing data');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
  }
}

// Run setup if called directly
if (require.main === module) {
  setupNocoDB();
}

module.exports = setupNocoDB;
