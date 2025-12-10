import { Request, Response } from 'express';
import { User } from '../models/User.model';

// Add public key to user account
export const addPublicKey = async (req: Request, res: Response) => {
  try {
    const { publicKey } = req.body;
    const user = req.user;

    if (!publicKey) {
      return res.status(400).json({
        success: false,
        message: 'Public key is required'
      });
    }

    // Validate Polkadot address format
    if (!/^[1-9A-HJ-NP-Za-km-z]{47,48}$/.test(publicKey)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Polkadot public key format'
      });
    }

    try {
      // Add public key (will check for duplicates)
      const added = await user.addPublicKey(publicKey);
      
      if (!added) {
        return res.status(409).json({
          success: false,
          message: 'Public key already exists in your account'
        });
      }

      // Save user
      await user.save();

      console.log('✅ Public key added for user:', user.email, 'Key:', publicKey);

      res.json({
        success: true,
        message: 'Public key added successfully',
        data: {
          publicKeys: user.publicKeys
        }
      });
    } catch (error: any) {
      if (error.message.includes('already registered')) {
        return res.status(409).json({
          success: false,
          message: error.message
        });
      }
      throw error;
    }
  } catch (error: any) {
    console.error('❌ Add public key error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add public key',
      error: error.message
    });
  }
};

// Remove public key from user account
export const removePublicKey = async (req: Request, res: Response) => {
  try {
    const { publicKey } = req.body;
    const user = req.user;

    if (!publicKey) {
      return res.status(400).json({
        success: false,
        message: 'Public key is required'
      });
    }

    // Remove public key
    const removed = await user.removePublicKey(publicKey);
    
    if (!removed) {
      return res.status(404).json({
        success: false,
        message: 'Public key not found in your account'
      });
    }

    // Save user
    await user.save();

    console.log('✅ Public key removed for user:', user.email, 'Key:', publicKey);

    res.json({
      success: true,
      message: 'Public key removed successfully',
      data: {
        publicKeys: user.publicKeys
      }
    });
  } catch (error: any) {
    console.error('❌ Remove public key error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove public key',
      error: error.message
    });
  }
};

// Get all public keys for user
export const getPublicKeys = async (req: Request, res: Response) => {
  try {
    const user = req.user;

    res.json({
      success: true,
      data: {
        publicKeys: user.publicKeys
      }
    });
  } catch (error: any) {
    console.error('❌ Get public keys error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get public keys',
      error: error.message
    });
  }
};

// Validate if user owns a specific public key
export const validatePublicKey = async (req: Request, res: Response) => {
  try {
    const { publicKey } = req.params;
    const user = req.user;

    if (!publicKey) {
      return res.status(400).json({
        success: false,
        message: 'Public key is required'
      });
    }

    const hasKey = user.hasPublicKey(publicKey);

    res.json({
      success: true,
      data: {
        publicKey,
        isValid: hasKey,
        userId: user._id
      }
    });
  } catch (error: any) {
    console.error('❌ Validate public key error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate public key',
      error: error.message
    });
  }
};

// Find user by public key (internal use)
export const findUserByPublicKey = async (req: Request, res: Response) => {
  try {
    const { publicKey } = req.params;

    if (!publicKey) {
      return res.status(400).json({
        success: false,
        message: 'Public key is required'
      });
    }

    const user = await User.findOne({ publicKeys: publicKey });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found for this public key'
      });
    }

    res.json({
      success: true,
      data: {
        userId: user._id,
        email: user.email,
        isVerified: user.isVerified,
        publicKey
      }
    });
  } catch (error: any) {
    console.error('❌ Find user by public key error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to find user by public key',
      error: error.message
    });
  }
};

// Bulk validate multiple public keys (useful for contract validation)
export const validateMultiplePublicKeys = async (req: Request, res: Response) => {
  try {
    const { publicKeys } = req.body;

    if (!publicKeys || !Array.isArray(publicKeys)) {
      return res.status(400).json({
        success: false,
        message: 'Public keys array is required'
      });
    }

    const validationResults = [];

    for (const publicKey of publicKeys) {
      const user = await User.findOne({ publicKeys: publicKey });
      validationResults.push({
        publicKey,
        isValid: !!user,
        userId: user?._id,
        isVerified: user?.isVerified
      });
    }

    res.json({
      success: true,
      data: {
        validationResults
      }
    });
  } catch (error: any) {
    console.error('❌ Validate multiple public keys error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate public keys',
      error: error.message
    });
  }
};