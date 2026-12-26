const dotenv = require('dotenv');
const { connectDB, disconnectDB } = require('../config/db');
const { runSeed } = require('./seedRunner');

dotenv.config();

const main = async () => {
  try {
    await connectDB();
    await runSeed();
    console.log('Seed process completed. Exiting...');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed with error:', err);
    process.exit(1);
  }
};

main();
