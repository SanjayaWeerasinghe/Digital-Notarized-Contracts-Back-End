import { Router, Request, Response } from 'express';
import { IpfsService } from '../services/ipfs.service';

/**
 * IPFS-Specific Routes
 * These routes provide IPFS-only features like pin/unpin and hash-based downloads
 */
const router = Router();

// ========================================
// PIN/UNPIN OPERATIONS
// ========================================

/**
 * POST /pin/:ipfsHash
 * Pin a file on the IPFS node to prevent garbage collection
 */
router.post('/pin/:ipfsHash', async (req: Request, res: Response) => {
  try {
    const { ipfsHash } = req.params;

    if (!ipfsHash) {
      return res.status(400).json({
        success: false,
        message: 'IPFS hash is required'
      });
    }

    await IpfsService.pinFile(ipfsHash);

    res.status(200).json({
      success: true,
      message: 'File pinned successfully',
      data: {
        ipfsHash,
        pinned: true
      }
    });
  } catch (error) {
    console.error('❌ Pin error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to pin file',
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

/**
 * DELETE /pin/:ipfsHash
 * Unpin a file from the IPFS node (allows garbage collection)
 */
router.delete('/pin/:ipfsHash', async (req: Request, res: Response) => {
  try {
    const { ipfsHash } = req.params;

    if (!ipfsHash) {
      return res.status(400).json({
        success: false,
        message: 'IPFS hash is required'
      });
    }

    await IpfsService.unpinFile(ipfsHash);

    res.status(200).json({
      success: true,
      message: 'File unpinned successfully',
      data: {
        ipfsHash,
        pinned: false
      }
    });
  } catch (error) {
    console.error('❌ Unpin error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to unpin file',
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// ========================================
// HASH-BASED DOWNLOAD
// ========================================

/**
 * GET /download/hash/:ipfsHash
 * Download a file directly by its IPFS hash (CID)
 * This works even without a tracking record
 */
router.get('/download/hash/:ipfsHash', async (req: Request, res: Response) => {
  try {
    const { ipfsHash } = req.params;

    if (!ipfsHash) {
      return res.status(400).json({
        success: false,
        message: 'IPFS hash is required'
      });
    }

    const fileData = await IpfsService.downloadByIpfsHash(ipfsHash);

    // Set response headers
    res.setHeader('Content-Type', fileData.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileData.frontendName}"`);
    res.setHeader('Content-Length', fileData.buffer.length.toString());
    res.setHeader('X-IPFS-Hash', ipfsHash);
    res.setHeader('X-Storage-Backend', 'ipfs');

    res.send(fileData.buffer);
  } catch (error) {
    console.error('❌ Download by IPFS hash error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to download file from IPFS',
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

/**
 * GET /health
 * IPFS-specific health check
 */
router.get('/health', async (req: Request, res: Response) => {
  try {
    const healthCheck = await IpfsService.healthCheck();

    if (healthCheck.status === 'OK') {
      res.status(200).json({
        status: 'OK',
        service: 'IPFS Service',
        ipfsVersion: healthCheck.version,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(503).json({
        status: 'ERROR',
        service: 'IPFS Service',
        error: 'IPFS node connection failed',
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    res.status(503).json({
      status: 'ERROR',
      service: 'IPFS Service',
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
});

export default router;
