import mongoose, { Schema, Document } from 'mongoose';

export interface IIpfsFileTracking extends Document {
  // Frontend Information
  originalFileName: string;
  frontendFileName: string;
  fileSize: number;
  mimeType: string;

  // IPFS Information
  ipfsHash: string;  // CID (Content Identifier)
  ipfsUrl: string;   // IPFS gateway URL
  pinned: boolean;   // Whether the file is pinned on IPFS node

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
  status: 'uploading' | 'completed' | 'failed' | 'deleted' | 'pinned' | 'unpinned';
  errorMessage?: string;

  // IPFS specific info
  ipfsNodeUrl?: string;

  // Virtuals and timestamps
  formattedFileSize?: string;
  createdAt?: Date;
  updatedAt?: Date;

  // Instance methods
  markAsFailed(errorMessage: string): Promise<IIpfsFileTracking>;
  markAsCompleted(): Promise<IIpfsFileTracking>;
  markAsPinned(): Promise<IIpfsFileTracking>;
  markAsUnpinned(): Promise<IIpfsFileTracking>;
}

const IpfsFileTrackingSchema: Schema = new Schema({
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

  // IPFS Information
  ipfsHash: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  ipfsUrl: {
    type: String,
    required: true,
    trim: true
  },
  pinned: {
    type: Boolean,
    default: true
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
    enum: ['uploading', 'completed', 'failed', 'deleted', 'pinned', 'unpinned'],
    default: 'uploading',
    index: true
  },
  errorMessage: {
    type: String,
    trim: true
  },

  // IPFS specific info
  ipfsNodeUrl: {
    type: String,
    trim: true
  }
}, {
  timestamps: true, // Adds createdAt and updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
IpfsFileTrackingSchema.index({ uploadedAt: -1 });
IpfsFileTrackingSchema.index({ status: 1, uploadedAt: -1 });
IpfsFileTrackingSchema.index({ contractId: 1, uploadedAt: -1 });
IpfsFileTrackingSchema.index({ ipfsHash: 1 });
IpfsFileTrackingSchema.index({ originalFileName: 'text', frontendFileName: 'text', contractName: 'text' });

// Virtual for formatted file size
IpfsFileTrackingSchema.virtual('formattedFileSize').get(function(this: IIpfsFileTracking) {
  const bytes = this.fileSize;
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
});

// Static method to find files by contract
IpfsFileTrackingSchema.statics.findByContract = function(contractId: string) {
  return this.find({ contractId, status: { $ne: 'deleted' } }).sort({ uploadedAt: -1 });
};

// Static method to find files by original name
IpfsFileTrackingSchema.statics.findByOriginalName = function(originalFileName: string) {
  return this.find({
    originalFileName: new RegExp(originalFileName, 'i'),
    status: { $ne: 'deleted' }
  }).sort({ uploadedAt: -1 });
};

// Static method to find by IPFS hash
IpfsFileTrackingSchema.statics.findByIpfsHash = function(ipfsHash: string) {
  return this.findOne({ ipfsHash, status: { $ne: 'deleted' } });
};

// Instance method to mark as failed
IpfsFileTrackingSchema.methods.markAsFailed = function(this: IIpfsFileTracking, errorMessage: string) {
  this.status = 'failed';
  this.errorMessage = errorMessage;
  return this.save();
};

// Instance method to mark as completed
IpfsFileTrackingSchema.methods.markAsCompleted = function(this: IIpfsFileTracking) {
  this.status = 'completed';
  this.errorMessage = undefined;
  return this.save();
};

// Instance method to mark as pinned
IpfsFileTrackingSchema.methods.markAsPinned = function(this: IIpfsFileTracking) {
  this.status = 'pinned';
  this.pinned = true;
  return this.save();
};

// Instance method to mark as unpinned
IpfsFileTrackingSchema.methods.markAsUnpinned = function(this: IIpfsFileTracking) {
  this.status = 'unpinned';
  this.pinned = false;
  return this.save();
};

export const IpfsFileTracking = mongoose.model<IIpfsFileTracking>('IpfsFileTracking', IpfsFileTrackingSchema);
