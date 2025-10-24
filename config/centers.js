// Sports centers configuration
const centers = {
  'JW Marriott Bangalore': {
    name: 'JW Marriott Bangalore',
    location: 'Bangalore',
    sports: ['Pickleball', 'Padel'],
    timeSlots: [
      '06:00 AM - 07:00 AM',
      '07:00 AM - 08:00 AM',
      '08:00 AM - 09:00 AM',
      '09:00 AM - 10:00 AM',
      '10:00 AM - 11:00 AM',
      '11:00 AM - 12:00 PM',
      '12:00 PM - 01:00 PM',
      '01:00 PM - 02:00 PM',
      '02:00 PM - 03:00 PM',
      '03:00 PM - 04:00 PM',
      '04:00 PM - 05:00 PM',
      '05:00 PM - 06:00 PM',
      '06:00 PM - 07:00 PM',
      '07:00 PM - 08:00 PM',
      '08:00 PM - 09:00 PM',
      '09:00 PM - 10:00 PM'
    ],
    pricing: {
      'Pickleball': {
        basePrice: 500,
        perPlayer: 100
      },
      'Padel': {
        basePrice: 800,
        perPlayer: 150
      }
    },
    addOnServices: {
      'Spa': 2000,
      'Gym': 500,
      'Sauna': 800
    }
  },
  
  'Taj West End Bangalore': {
    name: 'Taj West End Bangalore',
    location: 'Bangalore',
    sports: ['Pickleball', 'Padel'],
    timeSlots: [
      '06:00 AM - 07:00 AM',
      '07:00 AM - 08:00 AM',
      '08:00 AM - 09:00 AM',
      '09:00 AM - 10:00 AM',
      '10:00 AM - 11:00 AM',
      '11:00 AM - 12:00 PM',
      '12:00 PM - 01:00 PM',
      '01:00 PM - 02:00 PM',
      '02:00 PM - 03:00 PM',
      '03:00 PM - 04:00 PM',
      '04:00 PM - 05:00 PM',
      '05:00 PM - 06:00 PM',
      '06:00 PM - 07:00 PM',
      '07:00 PM - 08:00 PM',
      '08:00 PM - 09:00 PM',
      '09:00 PM - 10:00 PM'
    ],
    pricing: {
      'Pickleball': {
        basePrice: 600,
        perPlayer: 120
      },
      'Padel': {
        basePrice: 900,
        perPlayer: 180
      }
    },
    addOnServices: {
      'Spa': 2500,
      'Gym': 600,
      'Sauna': 1000
    }
  },
  
  'ITC Gardenia Bangalore': {
    name: 'ITC Gardenia Bangalore',
    location: 'Bangalore',
    sports: ['Pickleball', 'Padel'],
    timeSlots: [
      '06:00 AM - 07:00 AM',
      '07:00 AM - 08:00 AM',
      '08:00 AM - 09:00 AM',
      '09:00 AM - 10:00 AM',
      '10:00 AM - 11:00 AM',
      '11:00 AM - 12:00 PM',
      '12:00 PM - 01:00 PM',
      '01:00 PM - 02:00 PM',
      '02:00 PM - 03:00 PM',
      '03:00 PM - 04:00 PM',
      '04:00 PM - 05:00 PM',
      '05:00 PM - 06:00 PM',
      '06:00 PM - 07:00 PM',
      '07:00 PM - 08:00 PM',
      '08:00 PM - 09:00 PM',
      '09:00 PM - 10:00 PM'
    ],
    pricing: {
      'Pickleball': {
        basePrice: 550,
        perPlayer: 110
      },
      'Padel': {
        basePrice: 850,
        perPlayer: 170
      }
    },
    addOnServices: {
      'Spa': 2200,
      'Gym': 550,
      'Sauna': 900
    }
  }
};

// Helper functions
const getCentersBySport = (sport) => {
  return Object.values(centers).filter(center => 
    center.sports.includes(sport)
  );
};

const getCenterByName = (name) => {
  return centers[name];
};

const getAvailableTimeSlots = (centerName, date) => {
  const center = getCenterByName(centerName);
  if (!center) return [];
  
  // In a real implementation, you would check against existing bookings
  // For now, return all time slots
  return center.timeSlots;
};

const calculatePrice = (centerName, sport, numberOfPlayers, addOnServices = []) => {
  const center = getCenterByName(centerName);
  if (!center || !center.pricing[sport]) return 0;
  
  const sportPricing = center.pricing[sport];
  const basePrice = sportPricing.basePrice;
  const perPlayerPrice = sportPricing.perPlayer * (numberOfPlayers - 1);
  
  let addOnPrice = 0;
  addOnServices.forEach(service => {
    if (center.addOnServices[service.service]) {
      addOnPrice += center.addOnServices[service.service];
    }
  });
  
  return basePrice + perPlayerPrice + addOnPrice;
};

module.exports = {
  centers,
  getCentersBySport,
  getCenterByName,
  getAvailableTimeSlots,
  calculatePrice
};
