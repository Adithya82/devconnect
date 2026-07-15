import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
  },
  url: {
    type: String,
    required: true, // Cloudinary secure URL
  },
  publicId: {
    type: String,
    required: true, // Cloudinary asset ID
  },
  mimetype: {
    type: String,
  },
  size: {
    type: Number, // File size in bytes
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }
}, { timestamps: true });

const File = mongoose.model('File', fileSchema);
export default File;
