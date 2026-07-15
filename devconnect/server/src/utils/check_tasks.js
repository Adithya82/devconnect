import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Task from '../models/Task.js';
import Message from '../models/Message.js';
import Project from '../models/Project.js';
import User from '../models/User.js'; // Ensure User is loaded

dotenv.config();

const checkTasksAndMessages = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/devconnect');
    console.log('Connected to MongoDB.');

    // Force register User model explicitly
    mongoose.model('User');

    const project = await Project.findOne({ title: { $regex: 'devconnect', $options: 'i' } });
    if (!project) {
      console.log('No project named devconnect found.');
      process.exit(0);
    }

    console.log(`\nFound Project: "${project.title}" (ID: ${project._id})`);

    const tasks = await Task.find({ project: project._id })
      .populate('assignee', 'name email');
    console.log(`\n--- TASKS IN "${project.title}" (${tasks.length}) ---`);
    tasks.forEach(t => {
      console.log({
        id: t._id,
        title: t.title,
        status: t.status,
        assignee: t.assignee ? `${t.assignee.name} (${t.assignee.email})` : 'Unassigned',
        position: t.position
      });
    });

    const messages = await Message.find({ project: project._id })
      .populate('sender', 'name email');
    console.log(`\n--- TEAM CHAT MESSAGES IN "${project.title}" (${messages.length}) ---`);
    messages.forEach(m => {
      console.log({
        id: m._id,
        sender: m.sender ? `${m.sender.name} (${m.sender.email})` : 'Unknown Sender',
        content: m.content,
        createdAt: m.createdAt
      });
    });

    const directMessages = await Message.find({ project: null })
      .populate('sender', 'name email')
      .populate('recipient', 'name email');
    console.log(`\n--- DIRECT MESSAGES (${directMessages.length}) ---`);
    directMessages.forEach(m => {
      console.log({
        id: m._id,
        sender: m.sender ? `${m.sender.name} (${m.sender.email})` : 'Unknown Sender',
        recipient: m.recipient ? `${m.recipient.name} (${m.recipient.email})` : 'Unknown Recipient',
        content: m.content,
        createdAt: m.createdAt
      });
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

checkTasksAndMessages();
