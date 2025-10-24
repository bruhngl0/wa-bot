const axios = require('axios');

/**
 * NocoDB service for admin dashboard integration
 * This service handles synchronization with NocoDB for admin panel access
 */

class NocoDBService {
  constructor() {
    this.baseUrl = process.env.NOCODB_URL;
    this.apiKey = process.env.NOCODB_API_KEY;
    this.projectId = process.env.NOCODB_PROJECT_ID;
    
    this.headers = {
      'xc-token': this.apiKey,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Sync booking data to NocoDB
   * @param {Object} booking - Booking object to sync
   */
  async syncBooking(booking) {
    try {
      if (!this.baseUrl || !this.apiKey) {
        console.log('NocoDB not configured, skipping sync');
        return;
      }

      const bookingData = {
        Name: booking.name,
        ContactNumber: booking.contactNumber,
        Age: booking.age || null,
        Gender: booking.gender || null,
        Sport: booking.sport,
        Center: booking.center,
        Location: booking.location,
        Date: booking.date.toISOString().split('T')[0], // YYYY-MM-DD format
        TimeSlot: booking.timeSlot,
        NumberOfPlayers: booking.numberOfPlayers,
        TransactionId: booking.transactionId || null,
        PaymentStatus: booking.paymentStatus,
        Amount: booking.amount,
        Status: booking.status,
        AddOnServices: booking.addOnServices.map(service => 
          `${service.service} (₹${service.price})`
        ).join(', ') || 'None',
        WhatsAppMessageId: booking.whatsappMessageId || null,
        CreatedAt: booking.createdAt.toISOString(),
        UpdatedAt: booking.updatedAt.toISOString(),
        FollowUpSent: booking.followUpSent,
        FollowUpDate: booking.followUpDate ? booking.followUpDate.toISOString() : null
      };

      // If booking already exists in NocoDB, update it
      if (booking.nocodbId) {
        await this.updateBooking(booking.nocodbId, bookingData);
      } else {
        // Create new record
        const response = await axios.post(
          `${this.baseUrl}/api/v1/db/data/noco/${this.projectId}/Bookings`,
          bookingData,
          { headers: this.headers }
        );
        
        // Update booking with NocoDB ID
        booking.nocodbId = response.data.Id;
        await booking.save();
      }
      
      console.log(`Booking synced to NocoDB: ${booking._id}`);
    } catch (error) {
      console.error('Error syncing booking to NocoDB:', error);
    }
  }

  /**
   * Update existing booking in NocoDB
   * @param {string} nocodbId - NocoDB record ID
   * @param {Object} bookingData - Updated booking data
   */
  async updateBooking(nocodbId, bookingData) {
    try {
      await axios.patch(
        `${this.baseUrl}/api/v1/db/data/noco/${this.projectId}/Bookings/${nocodbId}`,
        bookingData,
        { headers: this.headers }
      );
    } catch (error) {
      console.error('Error updating booking in NocoDB:', error);
      throw error;
    }
  }

  /**
   * Delete booking from NocoDB
   * @param {string} nocodbId - NocoDB record ID
   */
  async deleteBooking(nocodbId) {
    try {
      await axios.delete(
        `${this.baseUrl}/api/v1/db/data/noco/${this.projectId}/Bookings/${nocodbId}`,
        { headers: this.headers }
      );
    } catch (error) {
      console.error('Error deleting booking from NocoDB:', error);
      throw error;
    }
  }

  /**
   * Get bookings from NocoDB
   * @param {Object} filters - Filter options
   * @returns {Array} Array of bookings
   */
  async getBookings(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('where', `(Status,eq,${filters.status})`);
      if (filters.center) params.append('where', `(Center,eq,${filters.center})`);
      if (filters.sport) params.append('where', `(Sport,eq,${filters.sport})`);
      if (filters.date) params.append('where', `(Date,eq,${filters.date})`);
      
      const response = await axios.get(
        `${this.baseUrl}/api/v1/db/data/noco/${this.projectId}/Bookings?${params.toString()}`,
        { headers: this.headers }
      );
      
      return response.data.list;
    } catch (error) {
      console.error('Error fetching bookings from NocoDB:', error);
      throw error;
    }
  }

  /**
   * Get booking statistics from NocoDB
   * @returns {Object} Statistics object
   */
  async getStatistics() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/api/v1/db/data/noco/${this.projectId}/Bookings`,
        { headers: this.headers }
      );
      
      const bookings = response.data.list;
      
      const stats = {
        totalBookings: bookings.length,
        totalRevenue: bookings.reduce((sum, booking) => sum + (booking.Amount || 0), 0),
        confirmedBookings: bookings.filter(b => b.Status === 'confirmed').length,
        pendingBookings: bookings.filter(b => b.Status === 'pending').length,
        cancelledBookings: bookings.filter(b => b.Status === 'cancelled').length,
        sportBreakdown: {},
        centerBreakdown: {},
        monthlyRevenue: {}
      };
      
      // Calculate sport breakdown
      bookings.forEach(booking => {
        if (!stats.sportBreakdown[booking.Sport]) {
          stats.sportBreakdown[booking.Sport] = { count: 0, revenue: 0 };
        }
        stats.sportBreakdown[booking.Sport].count++;
        stats.sportBreakdown[booking.Sport].revenue += booking.Amount || 0;
      });
      
      // Calculate center breakdown
      bookings.forEach(booking => {
        if (!stats.centerBreakdown[booking.Center]) {
          stats.centerBreakdown[booking.Center] = { count: 0, revenue: 0 };
        }
        stats.centerBreakdown[booking.Center].count++;
        stats.centerBreakdown[booking.Center].revenue += booking.Amount || 0;
      });
      
      // Calculate monthly revenue
      bookings.forEach(booking => {
        if (booking.Date) {
          const month = booking.Date.substring(0, 7); // YYYY-MM
          if (!stats.monthlyRevenue[month]) {
            stats.monthlyRevenue[month] = 0;
          }
          stats.monthlyRevenue[month] += booking.Amount || 0;
        }
      });
      
      return stats;
    } catch (error) {
      console.error('Error fetching statistics from NocoDB:', error);
      throw error;
    }
  }

  /**
   * Setup NocoDB tables (run once during initialization)
   */
  async setupTables() {
    try {
      if (!this.baseUrl || !this.apiKey) {
        console.log('NocoDB not configured, skipping table setup');
        return;
      }

      // This would typically be done through the NocoDB UI
      // Here we just verify the connection
      const response = await axios.get(
        `${this.baseUrl}/api/v1/db/meta/projects/${this.projectId}/tables`,
        { headers: this.headers }
      );
      
      console.log('NocoDB connection verified');
      return response.data;
    } catch (error) {
      console.error('Error setting up NocoDB tables:', error);
      throw error;
    }
  }
}

module.exports = new NocoDBService();
