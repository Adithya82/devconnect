import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';

dotenv.config();

const verifyAllUsers = async () => {
  try {
    await connectDB();
    const result = await User.updateMany({ isVerified: false }, { $set: { isVerified: true } });
    console.log(`Successfully verified ${result.modifiedCount} user account(s) in the database!`);
    process.exit(0);
  } catch (error) {
    console.error(`Verification script error: ${error.message}`);
    process.exit(1);
  }
};

verifyAllUsers();
