import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Used for Direct Message
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project', // Used for Group Chat in a project workspace
  },
  content: {
    type: String,
    required: true,
  },
  attachments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
  }],
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    readAt: {
      type: Date,
      default: Date.now,
    }
  }]
}, { timestamps: true });

const Message = mongoose.model('Message', messageSchema);
export default Message;
