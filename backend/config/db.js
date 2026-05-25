const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  const uri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ip-intelligence';

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    isConnected = true;
    console.log(`MongoDB connected: ${uri.replace(/\/\/.*@/, '//***@')}`);
    return true;
  } catch (error) {
    isConnected = false;
    console.error('MongoDB connection error:', error.message);
    console.error(
      'Auth and saved data require MongoDB. Start mongod or set MONGODB_URI in backend/.env'
    );
    return false;
  }
};

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('MongoDB disconnected');
});

mongoose.connection.on('connected', () => {
  isConnected = true;
});

const isDbReady = () =>
  isConnected && mongoose.connection.readyState === 1;

module.exports = { connectDB, isDbReady };
