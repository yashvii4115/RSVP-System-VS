const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./src/models/User');
const Event = require('./src/models/Event');
const Group = require('./src/models/Group');

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

// Sample data
const sampleUsers = [
  {
    name: 'Rajesh Patel',
    email: 'rajesh.patel@example.com',
    password: 'password123',
    bio: 'Tech enthusiast from Ahmedabad'
  },
  {
    name: 'Priya Shah',
    email: 'priya.shah@example.com',
    password: 'password123',
    bio: 'Event organizer and community builder'
  },
  {
    name: 'Amit Sharma',
    email: 'amit.sharma@example.com',
    password: 'password123',
    bio: 'Startup founder and networking expert'
  },
  {
    name: 'Kavya Joshi',
    email: 'kavya.joshi@example.com',
    password: 'password123',
    bio: 'Health and wellness coach'
  },
  {
    name: 'Vikram Desai',
    email: 'vikram.desai@example.com',
    password: 'password123',
    bio: 'Sports enthusiast and fitness trainer'
  }
];

const sampleGroups = [
  {
    name: 'Gujarat Tech Meetup',
    description: 'A community for tech professionals and enthusiasts in Gujarat',
    category: 'Technology',
    location: {
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    }
  },
  {
    name: 'Surat Business Network',
    description: 'Connecting business professionals in Surat',
    category: 'Business',
    location: {
      city: 'Surat',
      state: 'Gujarat',
      country: 'India'
    }
  },
  {
    name: 'Mumbai Startup Hub',
    description: 'Community for startup founders and entrepreneurs in Mumbai',
    category: 'Business',
    location: {
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India'
    }
  }
];

const sampleEvents = [
  {
    title: 'React.js Workshop - Building Modern Web Apps',
    description: 'Learn React.js from scratch and build a complete web application. This hands-on workshop will cover components, state management, hooks, and deployment.',
    category: 'Technology',
    date: new Date('2025-10-15'),
    time: {
      start: '10:00',
      end: '17:00'
    },
    location: {
      address: 'IIM Ahmedabad Campus, Vastrapur',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 50,
    price: 1500,
    currency: 'INR'
  },
  {
    title: 'Startup Pitch Night - Gujarat Edition',
    description: 'An evening where aspiring entrepreneurs can pitch their ideas to investors and get feedback from industry experts.',
    category: 'Business',
    date: new Date('2025-10-20'),
    time: {
      start: '18:00',
      end: '21:00'
    },
    location: {
      address: 'Hotel Taj Vivanta, Ring Road',
      city: 'Surat',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 100,
    price: 500,
    currency: 'INR'
  },
  {
    title: 'Navratri Cultural Festival 2025',
    description: 'Celebrate the festival of Navratri with traditional Garba and Dandiya performances. Entry includes dinner and cultural performances.',
    category: 'Arts & Culture',
    date: new Date('2025-10-12'),
    time: {
      start: '19:00',
      end: '23:30'
    },
    location: {
      address: 'GMDC Ground, Sarkhej-Gandhinagar Highway',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 500,
    price: 300,
    currency: 'INR'
  },
  {
    title: 'Yoga and Meditation Retreat',
    description: 'A peaceful retreat focusing on yoga, meditation, and mindfulness practices. Includes healthy meals and accommodation.',
    category: 'Health & Wellness',
    date: new Date('2025-11-05'),
    time: {
      start: '06:00',
      end: '18:00'
    },
    location: {
      address: 'Shantivan Resort, Mount Abu Road',
      city: 'Mount Abu',
      state: 'Rajasthan',
      country: 'India'
    },
    capacity: 30,
    price: 2500,
    currency: 'INR'
  },
  {
    title: 'Cricket Tournament - Corporate Cup',
    description: 'Inter-corporate cricket tournament with teams from various companies across Gujarat. Prizes for winners and runners-up.',
    category: 'Sports & Fitness',
    date: new Date('2025-11-12'),
    time: {
      start: '09:00',
      end: '18:00'
    },
    location: {
      address: 'Sardar Patel Stadium Complex',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 200,
    price: 1000,
    currency: 'INR'
  },
  {
    title: 'Food Festival - Taste of Gujarat',
    description: 'Experience the authentic flavors of Gujarat with food stalls from different regions. Live cooking demonstrations and cultural performances.',
    category: 'Food & Drink',
    date: new Date('2025-10-25'),
    time: {
      start: '11:00',
      end: '22:00'
    },
    location: {
      address: 'Law Garden, Ellisbridge',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 1000,
    price: 200,
    currency: 'INR'
  },
  {
    title: 'AI and Machine Learning Conference',
    description: 'A comprehensive conference on latest trends in AI and ML. Industry experts will share insights on future of technology.',
    category: 'Technology',
    date: new Date('2025-11-18'),
    time: {
      start: '09:00',
      end: '17:00'
    },
    location: {
      address: 'Science City Auditorium, Sola',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 300,
    price: 2000,
    currency: 'INR'
  },
  {
    title: 'Photography Workshop - Street Photography',
    description: 'Learn the art of street photography with professional photographers. Includes hands-on practice in historic Old City.',
    category: 'Arts & Culture',
    date: new Date('2025-11-08'),
    time: {
      start: '07:00',
      end: '12:00'
    },
    location: {
      address: 'Heritage Walk Starting Point, Old City',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 25,
    price: 800,
    currency: 'INR'
  },
  {
    title: 'Digital Marketing Masterclass',
    description: 'Comprehensive training on digital marketing strategies, social media marketing, SEO, and analytics for businesses.',
    category: 'Business',
    date: new Date('2025-12-02'),
    time: {
      start: '10:00',
      end: '16:00'
    },
    location: {
      address: 'Gujarat University Convention Hall',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 80,
    price: 1200,
    currency: 'INR'
  },
  {
    title: 'Classical Music Concert - Raag Sangam',
    description: 'An evening of classical Indian music featuring renowned artists performing traditional ragas and compositions.',
    category: 'Music',
    date: new Date('2025-12-15'),
    time: {
      start: '19:00',
      end: '22:00'
    },
    location: {
      address: 'Tagore Hall, Paldi',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India'
    },
    capacity: 200,
    price: 600,
    currency: 'INR'
  }
];

const populateDatabase = async () => {
  try {
    await connectDB();

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Event.deleteMany({});
    await Group.deleteMany({});

    // Create users
    console.log('Creating users...');
    const users = [];
    for (const userData of sampleUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 12);
      const user = await User.create({
        ...userData,
        passwordHash: hashedPassword
      });
      delete userData.password; // Remove password from userData
      users.push(user);
    }

    // Create groups
    console.log('Creating groups...');
    const groups = [];
    for (let i = 0; i < sampleGroups.length; i++) {
      const group = await Group.create({
        ...sampleGroups[i],
        organizer: users[i % users.length]._id
      });
      groups.push(group);
    }

    // Create events
    console.log('Creating events...');
    for (let i = 0; i < sampleEvents.length; i++) {
      await Event.create({
        ...sampleEvents[i],
        createdBy: users[i % users.length]._id,
        group: i < 3 ? groups[i % groups.length]._id : undefined
      });
    }

    console.log('Database populated successfully!');
    console.log(`Created ${users.length} users, ${groups.length} groups, and ${sampleEvents.length} events`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error populating database:', error);
    process.exit(1);
  }
};

populateDatabase();