import { Request, Response, NextFunction } from 'express';
import { JWTUtils } from '../utils/jwt.utils';
import { User } from '../models/User.model';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
      publicKey?: string;
    }
  }
}

// Authentication middleware - verifies JWT token
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = JWTUtils.extractTokenFromHeader(req.headers.authorization);
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
    }

    // Verify token
    const decoded = JWTUtils.verifyAccessToken(token);
    
    // Get user from database
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error: any) {
    console.error('Authentication error:', error);
    
    let message = 'Authentication failed';
    if (error.message.includes('expired')) {
      message = 'Token expired';
    } else if (error.message.includes('invalid')) {
      message = 'Invalid token';
    }

    return res.status(401).json({
      success: false,
      message
    });
  }
};

// Middleware to check if user is verified
export const requireVerified = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Email verification required'
    });
  }

  next();
};

// Middleware to validate public key ownership
export const validatePublicKeyOwnership = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Get public key from request (body, params, or query)
    const publicKey = req.body.publicKey || req.params.publicKey || req.query.publicKey;
    
    if (!publicKey) {
      return res.status(400).json({
        success: false,
        message: 'Public key is required'
      });
    }

    // Check if user owns this public key
    if (!req.user.hasPublicKey(publicKey)) {
      return res.status(403).json({
        success: false,
        message: 'You do not own this public key'
      });
    }

    // Attach public key to request for further use
    req.publicKey = publicKey;
    next();
  } catch (error) {
    console.error('Public key validation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Public key validation failed'
    });
  }
};

// Optional authentication - doesn't fail if no token
export const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = JWTUtils.extractTokenFromHeader(req.headers.authorization);
    
    if (!token) {
      return next(); // Continue without user
    }

    // Verify token
    const decoded = JWTUtils.verifyAccessToken(token);
    
    // Get user from database
    const user = await User.findById(decoded.userId);
    if (user) {
      req.user = user;
    }

    next();
  } catch (error) {
    // Ignore errors in optional auth
    console.log('Optional auth failed:', error);
    next();
  }
};

// Admin middleware (if needed later)
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  // Add admin check logic here if you have admin roles
  // For now, just continue
  next();
};