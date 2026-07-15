import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const resetAllPasswords = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/devconnect');
    console.log('Connected to MongoDB.');

    const users = await User.find({});
    
    for (const user of users) {
      // Direct assignment triggers the pre-save bcrypt hashing hook in User.js schema
      user.password = 'password123'; 
      await user.save();
      console.log(`Reset password for: ${user.name} (${user.email}) -> password123`);
    }

    console.log('\nSuccessfully reset all developer passwords to: password123');
    process.exit(0);
  } catch (error) {
    console.error('Password reset error:', error.message);
    process.exit(1);
  }
};

resetAllPasswords();
