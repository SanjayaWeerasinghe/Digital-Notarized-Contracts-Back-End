import { Request, Response, NextFunction } from 'express';
import { StorjService } from '../services/storj.service';
import { IpfsService } from '../services/ipfs.service';

// Extend Express Request interface to include storage service and backend type
declare global {
  namespace Express {
    interface Request {
      storageService: typeof StorjService | typeof IpfsService;
      backend: 'storj' | 'ipfs';
    }
  }
}

/**
 * Storage Backend Selection Middleware
 * Reads USE_IPFS environment variable and injects the appropriate storage service
 * into the request object for use by controllers
 */
export const storageBackendMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const useIpfs = process.env.USE_IPFS === 'true';

    if (useIpfs) {
      try {
        // Verify IPFS connection is available
        const healthCheck = await IpfsService.healthCheck();

        if (healthCheck.status === 'OK') {
          req.storageService = IpfsService as any;
          req.backend = 'ipfs';
          console.log('✅ Storage backend selected: IPFS');
        } else {
          // IPFS connection failed, fallback to Storj
          console.warn('⚠️  IPFS connection failed, falling back to Storj');
          req.storageService = StorjService as any;
          req.backend = 'storj';
        }
      } catch (error) {
        // IPFS connection error, fallback to Storj
        console.warn('⚠️  IPFS connection error, falling back to Storj:', error instanceof Error ? error.message : 'Unknown error');
        req.storageService = StorjService as any;
        req.backend = 'storj';
      }
    } else {
      // Use Storj by default
      req.storageService = StorjService as any;
      req.backend = 'storj';
      console.log('✅ Storage backend selected: Storj');
    }

    next();
  } catch (error) {
    console.error('❌ Storage backend middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Storage backend initialization failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

/**
 * Force a specific backend (useful for testing or specific routes)
 * @param backend The backend to force ('storj' or 'ipfs')
 */
export const forceBackend = (backend: 'storj' | 'ipfs') => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (backend === 'ipfs') {
      req.storageService = IpfsService as any;
      req.backend = 'ipfs';
      console.log('🔒 Backend forced to: IPFS');
    } else {
      req.storageService = StorjService as any;
      req.backend = 'storj';
      console.log('🔒 Backend forced to: Storj');
    }
    next();
  };
};

/**
 * Middleware to log the current storage backend being used
 */
export const logStorageBackend = (req: Request, res: Response, next: NextFunction) => {
  console.log(`📦 Using ${req.backend?.toUpperCase() || 'UNKNOWN'} storage backend for ${req.method} ${req.path}`);
  next();
};
