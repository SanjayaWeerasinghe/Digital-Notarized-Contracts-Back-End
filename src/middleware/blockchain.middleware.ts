import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User.model';

// Middleware to validate that the user owns the public key they're trying to use for blockchain operations
export const validateBlockchainOperation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // First check if user is authenticated
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required for blockchain operations'
      });
    }

    // Check if user is verified
    if (!req.user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Email verification required for blockchain operations'
      });
    }

    // Get public key from various possible sources
    const publicKey = req.body.publicKey || 
                     req.body.accountAddress || 
                     req.body.signer ||
                     req.params.publicKey || 
                     req.query.publicKey;

    if (!publicKey) {
      return res.status(400).json({
        success: false,
        message: 'Public key/account address is required for blockchain operations'
      });
    }

    // Validate that the user owns this public key
    const hasPublicKey = req.user.hasPublicKey(publicKey);
    
    if (!hasPublicKey) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to use this public key. Please add it to your account first.',
        details: {
          providedKey: publicKey,
          userKeys: req.user.publicKeys,
          userId: req.user._id
        }
      });
    }

    // Attach validated public key to request for further processing
    req.publicKey = publicKey;
    
    console.log('✅ Blockchain operation validated for user:', req.user.email, 'with key:', publicKey);
    next();
  } catch (error) {
    console.error('❌ Blockchain validation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Blockchain operation validation failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Middleware for contract creation operations
export const validateContractCreation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { firstParty, secondParty, thirdParty } = req.body;

    if (!firstParty || !secondParty || !thirdParty) {
      return res.status(400).json({
        success: false,
        message: 'All contract parties (firstParty, secondParty, thirdParty) are required'
      });
    }

    // Validate that all parties are registered users with verified emails
    const parties = [firstParty, secondParty, thirdParty];
    const validationResults = [];

    for (const party of parties) {
      const user = await User.findOne({ publicKeys: party });
      validationResults.push({
        publicKey: party,
        user: user ? {
          id: (user._id as any).toString(),
          email: user.email,
          isVerified: user.isVerified
        } : null,
        isRegistered: !!user,
        isVerified: user?.isVerified || false
      });
    }

    // Check if any party is not registered
    const unregisteredParties = validationResults.filter(result => !result.isRegistered);
    if (unregisteredParties.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'All contract parties must be registered users',
        unregisteredParties: unregisteredParties.map(p => p.publicKey)
      });
    }

    // Check if any party is not verified
    const unverifiedParties = validationResults.filter(result => !result.isVerified);
    if (unverifiedParties.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'All contract parties must have verified email addresses',
        unverifiedParties: unverifiedParties.map(p => ({
          publicKey: p.publicKey,
          email: p.user?.email
        }))
      });
    }

    // Attach party validation results to request
    req.partyValidation = validationResults;
    
    console.log('✅ Contract creation validated for parties:', parties);
    next();
  } catch (error) {
    console.error('❌ Contract creation validation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Contract creation validation failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Middleware for contract signing operations
export const validateContractSigning = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { contractId, signer } = req.body;

    if (!contractId || !signer) {
      return res.status(400).json({
        success: false,
        message: 'Contract ID and signer public key are required'
      });
    }

    // Validate that the signer is the authenticated user
    if (!req.user.hasPublicKey(signer)) {
      return res.status(403).json({
        success: false,
        message: 'You can only sign contracts with your own public key'
      });
    }

    // Additional validation: Check if the signer is authorized for this contract
    // This would typically involve checking the contract details from blockchain
    // For now, we'll just ensure the user owns the signing key

    req.signerPublicKey = signer;
    
    console.log('✅ Contract signing validated for user:', req.user.email, 'signing with key:', signer);
    next();
  } catch (error) {
    console.error('❌ Contract signing validation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Contract signing validation failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Add these properties to Express Request interface
declare global {
  namespace Express {
    interface Request {
      partyValidation?: Array<{
        publicKey: string;
        user: { id: string; email: string; isVerified: boolean } | null;
        isRegistered: boolean;
        isVerified: boolean;
      }>;
      signerPublicKey?: string;
    }
  }
}