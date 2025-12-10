import mongoose, { Schema, Document } from 'mongoose';

export interface IUnifiedFileTracking extends Document {
  // Common Frontend Information
  originalFileName: string;
  frontendFileName: string;
  fileSize: number;
  mimeType: string;

  // Backend discriminator
  backend: 'storj' | 'ipfs';

  // Storj-specific fields (optional, required when backend='storj')
  storjFileName?: string;
  storjBucket?: string;
  storjUrl?: string;

  // IPFS-specific fields (optional, required when backend='ipfs')
  ipfsHash?: string;
  ipfsUrl?: string;
  pinned?: boolean;
  ipfsNodeUrl?: string;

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
  markAsFailed(errorMessage: string): Promise<IUnifiedFileTracking>;
  markAsCompleted(): Promise<IUnifiedFileTracking>;
  markAsPinned(): Promise<IUnifiedFileTracking>;  // IPFS only
  markAsUnpinned(): Promise<IUnifiedFileTracking>;  // IPFS only
}

const UnifiedFileTrackingSchema: Schema = new Schema({
  // Common Frontend Information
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

  // Backend discriminator
  backend: {
    type: String,
    enum: ['storj', 'ipfs'],
    required: true,
    index: true
  },

  // Storj-specific fields
  storjFileName: {
    type: String,
    trim: true,
    sparse: true
  },
  storjBucket: {
    type: String,
    trim: true
  },
  storjUrl: {
    type: String,
    trim: true
  },

  // IPFS-specific fields
  ipfsHash: {
    type: String,
    trim: true,
    sparse: true,
    index: true
  },
  ipfsUrl: {
    type: String,
    trim: true
  },
  pinned: {
    type: Boolean,
    default: false
  },
  ipfsNodeUrl: {
    type: String,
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

// Custom validation: Ensure backend-specific fields are present
UnifiedFileTrackingSchema.pre('validate', function(next) {
  const doc = this as any;

  if (doc.backend === 'storj') {
    // Validate Storj-specific fields
    if (!doc.storjFileName || !doc.storjBucket || !doc.storjUrl) {
      return next(new Error('Storj backend requires storjFileName, storjBucket, and storjUrl'));
    }
  } else if (doc.backend === 'ipfs') {
    // Validate IPFS-specific fields
    if (!doc.ipfsHash || !doc.ipfsUrl) {
      return next(new Error('IPFS backend requires ipfsHash and ipfsUrl'));
    }
  }

  next();
});

// Compound indexes for better query performance
UnifiedFileTrackingSchema.index({ backend: 1, uploadedAt: -1 });
UnifiedFileTrackingSchema.index({ backend: 1, status: 1, uploadedAt: -1 });
UnifiedFileTrackingSchema.index({ backend: 1, contractId: 1, uploadedAt: -1 });

// Text search index
UnifiedFileTrackingSchema.index({
  originalFileName: 'text',
  frontendFileName: 'text',
  contractName: 'text'
});

// Virtual for formatted file size
UnifiedFileTrackingSchema.virtual('formattedFileSize').get(function(this: any) {
  const bytes = this.fileSize;
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
});

// Static method to find files by contract
UnifiedFileTrackingSchema.statics.findByContract = function(contractId: string, backend?: 'storj' | 'ipfs') {
  const query: any = { contractId, status: { $ne: 'deleted' } };
  if (backend) {
    query.backend = backend;
  }
  return this.find(query).sort({ uploadedAt: -1 });
};

// Static method to find files by original name
UnifiedFileTrackingSchema.statics.findByOriginalName = function(originalFileName: string, backend?: 'storj' | 'ipfs') {
  const query: any = {
    originalFileName: new RegExp(originalFileName, 'i'),
    status: { $ne: 'deleted' }
  };
  if (backend) {
    query.backend = backend;
  }
  return this.find(query).sort({ uploadedAt: -1 });
};

// Static method to find by IPFS hash (IPFS only)
UnifiedFileTrackingSchema.statics.findByIpfsHash = function(ipfsHash: string) {
  return this.findOne({ backend: 'ipfs', ipfsHash, status: { $ne: 'deleted' } });
};

// Static method to find by Storj filename (Storj only)
UnifiedFileTrackingSchema.statics.findByStorjFileName = function(storjFileName: string) {
  return this.findOne({ backend: 'storj', storjFileName, status: { $ne: 'deleted' } });
};

// Instance method to mark as failed
UnifiedFileTrackingSchema.methods.markAsFailed = function(this: any, errorMessage: string) {
  this.status = 'failed';
  this.errorMessage = errorMessage;
  return this.save();
};

// Instance method to mark as completed
UnifiedFileTrackingSchema.methods.markAsCompleted = function(this: any) {
  this.status = 'completed';
  this.errorMessage = undefined;
  return this.save();
};

// Instance method to mark as pinned (IPFS only)
UnifiedFileTrackingSchema.methods.markAsPinned = function(this: any) {
  if (this.backend !== 'ipfs') {
    throw new Error('markAsPinned is only available for IPFS backend');
  }
  this.status = 'completed';
  this.pinned = true;
  return this.save();
};

// Instance method to mark as unpinned (IPFS only)
UnifiedFileTrackingSchema.methods.markAsUnpinned = function(this: any) {
  if (this.backend !== 'ipfs') {
    throw new Error('markAsUnpinned is only available for IPFS backend');
  }
  this.pinned = false;
  return this.save();
};

export const UnifiedFileTracking = mongoose.model<IUnifiedFileTracking>('UnifiedFileTracking', UnifiedFileTrackingSchema);
