require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seedData');

const runSeed = async () => {
  try {
    await connectDB();
    const result = await seedDatabase({ reset: true });
    console.log('Seed completed successfully:', result);
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

runSeed();
