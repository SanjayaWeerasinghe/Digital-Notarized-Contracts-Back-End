import { Request, Response } from 'express';
import { User } from '../models/User.model';

// Get all verified users with their primary public keys (for contract party selection)
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    console.log('📋 Getting all verified users for contract party selection');
    
    // Get all verified users with at least one public key
    const users = await User.find({
      isVerified: true,
      $expr: { $gt: [{ $size: "$publicKeys" }, 0] } // Has at least one public key
    }).select('email publicKeys createdAt');

    console.log(`📊 Found ${users.length} verified users with public keys`);

    // Format users for frontend dropdown
    const formattedUsers = users.map(user => {
      const primaryAddress = user.publicKeys[0]; // First key is primary
      const userName = user.email.split('@')[0]; // Use email prefix as display name
      
      return {
        id: (user._id as any).toString(),
        email: user.email,
        name: userName.charAt(0).toUpperCase() + userName.slice(1), // Capitalize first letter
        primaryAddress: primaryAddress,
        publicKeys: user.publicKeys,
        isOnline: true, // In a real app, this would be based on user activity
        createdAt: user.createdAt
      };
    });

    // Sort by name for better UX
    formattedUsers.sort((a, b) => a.name.localeCompare(b.name));

    console.log('✅ Formatted user list for dropdown:', formattedUsers.map(u => ({ name: u.name, email: u.email })));

    res.json({
      success: true,
      message: `Found ${formattedUsers.length} verified users`,
      data: {
        users: formattedUsers,
        count: formattedUsers.length
      }
    });

  } catch (error: any) {
    console.error('❌ Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users',
      error: error.message
    });
  }
};

// Get user by public key (for finding user by wallet address)
export const getUserByPublicKey = async (req: Request, res: Response) => {
  try {
    const { publicKey } = req.params;
    
    if (!publicKey) {
      return res.status(400).json({
        success: false,
        message: 'Public key is required'
      });
    }

    console.log('🔍 Finding user by public key:', publicKey);

    const user = await User.findOne({
      publicKeys: publicKey,
      isVerified: true
    }).select('email publicKeys createdAt');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No verified user found with this public key'
      });
    }

    const userName = user.email.split('@')[0];
    const formattedUser = {
      id: (user._id as any).toString(),
      email: user.email,
      name: userName.charAt(0).toUpperCase() + userName.slice(1),
      primaryAddress: user.publicKeys[0],
      publicKeys: user.publicKeys,
      isOnline: true
    };

    console.log('✅ Found user:', formattedUser.name);

    res.json({
      success: true,
      message: 'User found',
      data: {
        user: formattedUser
      }
    });

  } catch (error: any) {
    console.error('❌ Get user by public key error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to find user',
      error: error.message
    });
  }
};

// Get current user's recent contacts (users they've created contracts with)
export const getUserContacts = async (req: Request, res: Response) => {
  try {
    const currentUser = req.user; // From auth middleware
    
    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    console.log('📇 Getting recent contacts for user:', currentUser.email);

    // In a real implementation, this would query a contracts collection
    // to find users the current user has created contracts with
    // For now, return all users as potential contacts
    const users = await User.find({
      isVerified: true,
      $expr: { $gt: [{ $size: "$publicKeys" }, 0] },
      _id: { $ne: currentUser._id } // Exclude current user
    }).select('email publicKeys createdAt')
      .sort({ createdAt: -1 }) // Most recent first
      .limit(10); // Limit to recent contacts

    const formattedContacts = users.map(user => {
      const primaryAddress = user.publicKeys[0];
      const userName = user.email.split('@')[0];
      
      return {
        id: (user._id as any).toString(),
        email: user.email,
        name: userName.charAt(0).toUpperCase() + userName.slice(1),
        primaryAddress: primaryAddress,
        publicKeys: user.publicKeys,
        isOnline: true, // In production, track actual online status
        lastInteraction: user.createdAt // In production, track actual last contract date
      };
    });

    console.log(`✅ Found ${formattedContacts.length} recent contacts`);

    res.json({
      success: true,
      message: `Found ${formattedContacts.length} recent contacts`,
      data: {
        contacts: formattedContacts,
        count: formattedContacts.length
      }
    });

  } catch (error: any) {
    console.error('❌ Get user contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user contacts',
      error: error.message
    });
  }
};