import mongoose from 'mongoose';

const aiHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  actionType: {
    type: String,
    enum: ['Project Description', 'README Generation', 'Code Explanation', 'Task Summary'],
    required: true,
  },
  inputPrompt: {
    type: String,
    required: true,
  },
  outputResponse: {
    type: String,
    required: true,
  }
}, { timestamps: true });

const AIHistory = mongoose.model('AIHistory', aiHistorySchema);
export default AIHistory;
