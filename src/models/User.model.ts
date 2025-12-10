import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  email: string;
  password: string;
  isVerified: boolean;
  verificationOTP?: string;
  verificationOTPExpires?: Date;
  resetPasswordOTP?: string;
  resetPasswordOTPExpires?: Date;
  publicKeys: string[];
  createdAt: Date;
  updatedAt: Date;
  
  // Methods
  comparePassword(candidatePassword: string): Promise<boolean>;
  generateVerificationOTP(): string;
  generateResetPasswordOTP(): string;
  addPublicKey(publicKey: string): Promise<boolean>;
  removePublicKey(publicKey: string): Promise<boolean>;
  hasPublicKey(publicKey: string): boolean;
}

const userSchema: Schema = new Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long'],
    select: false // Don't include password in queries by default
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationOTP: {
    type: String,
    select: false
  },
  verificationOTPExpires: {
    type: Date,
    select: false
  },
  resetPasswordOTP: {
    type: String,
    select: false
  },
  resetPasswordOTPExpires: {
    type: Date,
    select: false
  },
  publicKeys: [{
    type: String,
    validate: {
      validator: function(key: string) {
        // Validate Polkadot/Substrate address format (SS58)
        return /^[1-9A-HJ-NP-Za-km-z]{47,48}$/.test(key);
      },
      message: 'Invalid Polkadot public key format'
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ 'publicKeys': 1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password as string, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to generate verification OTP
userSchema.methods.generateVerificationOTP = function(): string {
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
  this.verificationOTP = otp;
  this.verificationOTPExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  return otp;
};

// Method to generate reset password OTP
userSchema.methods.generateResetPasswordOTP = function(): string {
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
  this.resetPasswordOTP = otp;
  this.resetPasswordOTPExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  return otp;
};

// Method to add public key
userSchema.methods.addPublicKey = async function(publicKey: string): Promise<boolean> {
  // Check if public key already exists in any user
  const existingUser = await mongoose.model('User').findOne({ publicKeys: publicKey });
  if (existingUser && !existingUser._id.equals(this._id)) {
    throw new Error('Public key is already registered to another user');
  }
  
  // Check if this user already has this public key
  if (this.publicKeys.includes(publicKey)) {
    return false; // Already exists
  }
  
  this.publicKeys.push(publicKey);
  return true;
};

// Method to remove public key
userSchema.methods.removePublicKey = async function(publicKey: string): Promise<boolean> {
  const index = this.publicKeys.indexOf(publicKey);
  if (index === -1) {
    return false; // Key not found
  }
  
  this.publicKeys.splice(index, 1);
  return true;
};

// Method to check if user has public key
userSchema.methods.hasPublicKey = function(publicKey: string): boolean {
  return this.publicKeys.includes(publicKey);
};

// Static method to find user by public key
userSchema.statics.findByPublicKey = function(publicKey: string) {
  return this.findOne({ publicKeys: publicKey });
};

// Ensure no duplicate public keys across all users
userSchema.pre('save', async function(next) {
  if (!this.isModified('publicKeys')) return next();
  
  try {
    for (const publicKey of (this.publicKeys as string[])) {
      const existingUser = await (this.constructor as any).findOne({ 
        publicKeys: publicKey,
        _id: { $ne: this._id }
      });
      
      if (existingUser) {
        throw new Error(`Public key ${publicKey} is already registered to another user`);
      }
    }
    next();
  } catch (error) {
    next(error as Error);
  }
});

export const User = mongoose.model<IUser>('User', userSchema);