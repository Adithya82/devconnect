import mongoose from 'mongoose';

const projectMemberSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  role: {
    type: String,
    enum: ['Team Lead', 'Developer', 'Viewer'],
    default: 'Developer',
  },
  status: {
    type: String,
    enum: ['Pending Invitation', 'Pending Request', 'Approved', 'Rejected'],
    default: 'Approved',
  },
  joinedAt: {
    type: Date,
  }
}, { timestamps: true });

// Avoid duplicate project-member pairs
projectMemberSchema.index({ project: 1, user: 1 }, { unique: true });

const ProjectMember = mongoose.model('ProjectMember', projectMemberSchema);
export default ProjectMember;
