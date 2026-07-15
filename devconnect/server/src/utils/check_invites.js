import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ProjectMember from '../models/ProjectMember.js';
import User from '../models/User.js';
import Project from '../models/Project.js';

dotenv.config();

const checkInvites = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/devconnect');
    
    console.log('Connected to MongoDB.');
    
    const users = await User.find({}, 'name email');
    console.log('\n--- REGISTERED USERS ---');
    console.log(users);
    
    const members = await ProjectMember.find({})
      .populate('project', 'title')
      .populate('user', 'name email');
      
    console.log('\n--- PROJECT MEMBERSHIPS ---');
    members.forEach(m => {
      console.log({
        id: m._id,
        project: m.project?.title || 'Unknown Project',
        user: m.user?.name || 'Unknown User',
        email: m.user?.email || 'No Email',
        role: m.role,
        status: m.status
      });
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

checkInvites();
