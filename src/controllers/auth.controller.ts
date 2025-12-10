import { Request, Response } from 'express';
import { User, IUser } from '../models/User.model';
import { JWTUtils } from '../utils/jwt.utils';
import { EmailService } from '../services/email.service';

// Register new user
export const register = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Create new user
    const user = new User({
      email: email.toLowerCase(),
      password,
      isVerified: false,
      publicKeys: []
    });

    // Generate verification OTP
    const otp = user.generateVerificationOTP();
    
    // Save user
    await user.save();
    console.log('✅ User created:', user.email);

    // Send verification email with improved error handling
    const emailResult = await EmailService.sendVerificationOTP(user.email, otp);
    if (!emailResult.success) {
      console.error('❌ Failed to send verification email:', emailResult.error);
      
      return res.status(500).json({
        success: false,
        message: 'User registered but failed to send verification email. Please try resending the verification code.',
        error: emailResult.error,
        data: {
          userId: user._id,
          email: user.email,
          isVerified: user.isVerified,
          canResendOTP: true
        }
      });
    }
    
    console.log('✅ Verification email sent successfully:', emailResult.messageId);

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please check your email for verification code.',
      data: {
        userId: user._id,
        email: user.email,
        isVerified: user.isVerified
      }
    });
  } catch (error: any) {
    console.error('❌ Registration error:', error);
    
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
};

// Verify email with OTP
export const verifyEmail = async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required'
      });
    }

    // Find user with verification OTP
    const user = await User.findOne({ 
      email: email.toLowerCase(),
      verificationOTP: otp,
      verificationOTPExpires: { $gt: new Date() }
    }).select('+verificationOTP +verificationOTPExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    // Mark user as verified
    user.isVerified = true;
    user.verificationOTP = undefined;
    user.verificationOTPExpires = undefined;
    await user.save();

    console.log('✅ Email verified for user:', user.email);

    // Send welcome email
    const welcomeResult = await EmailService.sendWelcomeEmail(user.email);
    if (!welcomeResult.success) {
      console.error('❌ Failed to send welcome email:', welcomeResult.error);
      // Don't fail the verification process if welcome email fails
    } else {
      console.log('✅ Welcome email sent successfully:', welcomeResult.messageId);
    }

    // Generate tokens
    const tokens = JWTUtils.generateTokens(user);

    res.json({
      success: true,
      message: 'Email verified successfully',
      data: {
        user: {
          userId: user._id,
          email: user.email,
          isVerified: user.isVerified,
          publicKeys: user.publicKeys
        },
        tokens
      }
    });
  } catch (error: any) {
    console.error('❌ Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Email verification failed',
      error: error.message
    });
  }
};

// Resend verification OTP
export const resendVerificationOTP = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const user = await User.findOne({ 
      email: email.toLowerCase(),
      isVerified: false 
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found or already verified'
      });
    }

    // Generate new OTP
    const otp = user.generateVerificationOTP();
    await user.save();

    // Send email with improved error handling
    const emailResult = await EmailService.sendVerificationOTP(user.email, otp);
    if (!emailResult.success) {
      console.error('❌ Failed to resend verification email:', emailResult.error);
      return res.status(500).json({
        success: false,
        message: 'Failed to send verification email',
        error: emailResult.error
      });
    }
    
    console.log('✅ Verification email resent successfully:', emailResult.messageId);

    res.json({
      success: true,
      message: 'Verification code sent to your email'
    });
  } catch (error: any) {
    console.error('❌ Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend verification code',
      error: error.message
    });
  }
};

// Login user
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    console.log('✅ User logged in:', user.email);

    // Generate tokens
    const tokens = JWTUtils.generateTokens(user);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          userId: user._id,
          email: user.email,
          isVerified: user.isVerified,
          publicKeys: user.publicKeys
        },
        tokens
      }
    });
  } catch (error: any) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// Request password reset
export const requestPasswordReset = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      // Don't reveal if email exists or not
      return res.json({
        success: true,
        message: 'If the email exists, a password reset code has been sent'
      });
    }

    // Generate reset OTP
    const otp = user.generateResetPasswordOTP();
    await user.save();

    // Send reset email with improved error handling
    const emailResult = await EmailService.sendPasswordResetOTP(user.email, otp);
    if (!emailResult.success) {
      console.error('❌ Failed to send password reset email:', emailResult.error);
      // Don't reveal email existence, but log the error for debugging
    } else {
      console.log('✅ Password reset email sent successfully:', emailResult.messageId);
    }

    res.json({
      success: true,
      message: 'If the email exists, a password reset code has been sent'
    });
  } catch (error: any) {
    console.error('❌ Password reset request error:', error);
    res.status(500).json({
      success: false,
      message: 'Password reset request failed',
      error: error.message
    });
  }
};

// Reset password with OTP
export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, OTP, and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    // Find user with reset OTP
    const user = await User.findOne({
      email: email.toLowerCase(),
      resetPasswordOTP: otp,
      resetPasswordOTPExpires: { $gt: new Date() }
    }).select('+resetPasswordOTP +resetPasswordOTPExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset code'
      });
    }

    // Update password
    user.password = newPassword;
    user.resetPasswordOTP = undefined;
    user.resetPasswordOTPExpires = undefined;
    await user.save();

    console.log('✅ Password reset successful for user:', user.email);

    res.json({
      success: true,
      message: 'Password reset successful'
    });
  } catch (error: any) {
    console.error('❌ Password reset error:', error);
    res.status(500).json({
      success: false,
      message: 'Password reset failed',
      error: error.message
    });
  }
};

// Refresh access token
export const refreshToken = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token is required'
      });
    }

    // Verify refresh token
    const decoded = JWTUtils.verifyRefreshToken(refreshToken);
    
    // Get user
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate new tokens
    const tokens = JWTUtils.generateTokens(user);

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: { tokens }
    });
  } catch (error: any) {
    console.error('❌ Token refresh error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token',
      error: error.message
    });
  }
};

// Get current user profile
export const getProfile = async (req: Request, res: Response) => {
  try {
    const user = req.user;

    res.json({
      success: true,
      data: {
        user: {
          userId: user._id,
          email: user.email,
          isVerified: user.isVerified,
          publicKeys: user.publicKeys,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });
  } catch (error: any) {
    console.error('❌ Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      error: error.message
    });
  }
};