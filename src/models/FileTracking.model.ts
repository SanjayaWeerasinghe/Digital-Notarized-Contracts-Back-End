import mongoose, { Schema, Document } from 'mongoose';

export interface IFileTracking extends Document {
  // Frontend Information
  originalFileName: string;
  frontendFileName: string;
  fileSize: number;
  mimeType: string;
  
  // Storj Information
  storjFileName: string;
  storjBucket: string;
  storjUrl: string;
  
  // Contract Information (optional)
  contractId?: string;
  contractHash?: string;
  contractName?: string;
  signatureHash?: string;
  
  // Upload Information
  uploadedAt: Date;
  uploadedBy?: string;
  
  // Additional Metadata
  metadata?: Record<string, any>;
  
  // Status tracking
  status: 'uploading' | 'completed' | 'failed' | 'deleted';
  errorMessage?: string;
  
  // Instance methods
  markAsFailed(errorMessage: string): Promise<IFileTracking>;
  markAsCompleted(): Promise<IFileTracking>;
}

const FileTrackingSchema: Schema = new Schema({
  // Frontend Information
  originalFileName: {
    type: String,
    required: true,
    trim: true
  },
  frontendFileName: {
    type: String,
    required: true,
    trim: true
  },
  fileSize: {
    type: Number,
    required: true,
    min: 0
  },
  mimeType: {
    type: String,
    required: true,
    trim: true
  },
  
  // Storj Information
  storjFileName: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  storjBucket: {
    type: String,
    required: true,
    trim: true
  },
  storjUrl: {
    type: String,
    required: true,
    trim: true
  },
  
  // Contract Information (optional)
  contractId: {
    type: String,
    trim: true,
    sparse: true,
    index: true
  },
  contractHash: {
    type: String,
    trim: true,
    sparse: true,
    index: true
  },
  contractName: {
    type: String,
    trim: true
  },
  signatureHash: {
    type: String,
    trim: true
  },
  
  // Upload Information
  uploadedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  uploadedBy: {
    type: String,
    trim: true
  },
  
  // Additional Metadata
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  },
  
  // Status tracking
  status: {
    type: String,
    enum: ['uploading', 'completed', 'failed', 'deleted'],
    default: 'uploading',
    index: true
  },
  errorMessage: {
    type: String,
    trim: true
  }
}, {
  timestamps: true, // Adds createdAt and updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
FileTrackingSchema.index({ uploadedAt: -1 });
FileTrackingSchema.index({ status: 1, uploadedAt: -1 });
FileTrackingSchema.index({ contractId: 1, uploadedAt: -1 });
FileTrackingSchema.index({ originalFileName: 'text', frontendFileName: 'text', contractName: 'text' });

// Virtual for formatted file size
FileTrackingSchema.virtual('formattedFileSize').get(function(this: IFileTracking) {
  const bytes = this.fileSize;
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
});

// Static method to find files by contract
FileTrackingSchema.statics.findByContract = function(contractId: string) {
  return this.find({ contractId, status: { $ne: 'deleted' } }).sort({ uploadedAt: -1 });
};

// Static method to find files by original name
FileTrackingSchema.statics.findByOriginalName = function(originalFileName: string) {
  return this.find({ 
    originalFileName: new RegExp(originalFileName, 'i'), 
    status: { $ne: 'deleted' } 
  }).sort({ uploadedAt: -1 });
};

// Instance method to mark as failed
FileTrackingSchema.methods.markAsFailed = function(this: IFileTracking, errorMessage: string) {
  this.status = 'failed';
  this.errorMessage = errorMessage;
  return this.save();
};

// Instance method to mark as completed
FileTrackingSchema.methods.markAsCompleted = function(this: IFileTracking) {
  this.status = 'completed';
  this.errorMessage = undefined;
  return this.save();
};

export const FileTracking = mongoose.model<IFileTracking>('FileTracking', FileTrackingSchema);