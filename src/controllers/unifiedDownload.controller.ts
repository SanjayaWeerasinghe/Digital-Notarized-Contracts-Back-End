import { Request, Response } from 'express';

/**
 * Unified Download Controller
 * Handles file downloads for both Storj and IPFS backends
 * Uses the storage service injected by storageBackendMiddleware
 */
export class UnifiedDownloadController {
  /**
   * Download file by tracking ID
   */
  static async downloadByTrackingId(req: Request, res: Response) {
    try {
      const { trackingId } = req.params;

      if (!trackingId) {
        return res.status(400).json({
          success: false,
          message: 'Tracking ID is required'
        });
      }

      // Use the injected storage service from middleware
      const fileData = await req.storageService.downloadFileByTrackingId(trackingId);

      // Set consistent headers across all backends
      res.setHeader('Content-Type', fileData.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileData.frontendName}"`);
      res.setHeader('Content-Length', fileData.buffer.length.toString());
      res.setHeader('X-Storage-Backend', req.backend);
      res.setHeader('X-Original-Filename', fileData.originalName);
      res.setHeader('X-Frontend-Filename', fileData.frontendName);
      res.setHeader('X-File-Size', fileData.fileSize.toString());

      res.send(fileData.buffer);
    } catch (error) {
      console.error('❌ Download by tracking ID error:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      if (errorMessage.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: 'File not found',
          error: errorMessage,
          backend: req.backend
        });
      }

      if (errorMessage.includes('not available') || errorMessage.includes('deleted')) {
        return res.status(410).json({
          success: false,
          message: 'File is not available for download',
          error: errorMessage,
          backend: req.backend
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to download file',
        error: errorMessage,
        backend: req.backend
      });
    }
  }

  /**
   * Download file by contract ID (returns the most recent file)
   */
  static async downloadByContractId(req: Request, res: Response) {
    try {
      const { contractId } = req.params;

      if (!contractId) {
        return res.status(400).json({
          success: false,
          message: 'Contract ID is required'
        });
      }

      // Use the injected storage service from middleware
      const fileData = await req.storageService.downloadFileByContractId(contractId);

      // Set consistent headers across all backends
      res.setHeader('Content-Type', fileData.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileData.frontendName}"`);
      res.setHeader('Content-Length', fileData.buffer.length.toString());
      res.setHeader('X-Storage-Backend', req.backend);
      res.setHeader('X-Contract-ID', contractId);
      res.setHeader('X-Original-Filename', fileData.originalName);
      res.setHeader('X-Frontend-Filename', fileData.frontendName);
      res.setHeader('X-File-Size', fileData.fileSize.toString());

      res.send(fileData.buffer);
    } catch (error) {
      console.error('❌ Download by contract ID error:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      if (errorMessage.includes('not found') || errorMessage.includes('No files')) {
        return res.status(404).json({
          success: false,
          message: 'No files found for this contract',
          error: errorMessage,
          backend: req.backend
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to download contract file',
        error: errorMessage,
        backend: req.backend
      });
    }
  }

  /**
   * Get file download information (metadata only, no file download)
   */
  static async getDownloadInfo(req: Request, res: Response) {
    try {
      const { trackingId } = req.params;

      if (!trackingId) {
        return res.status(400).json({
          success: false,
          message: 'Tracking ID is required'
        });
      }

      // Use the injected storage service from middleware
      const fileMetadata = await req.storageService.getFileMetadata(trackingId);

      res.status(200).json({
        success: true,
        data: {
          trackingId: fileMetadata.trackingId,
          originalFileName: fileMetadata.originalName,
          frontendFileName: fileMetadata.frontendName,
          fileSize: fileMetadata.fileSize,
          mimeType: fileMetadata.mimeType,
          status: fileMetadata.status,
          backend: fileMetadata.backend,
          storage: fileMetadata.storage,
          uploadedAt: fileMetadata.uploadedAt,
          contractId: fileMetadata.contractId,
          contractHash: fileMetadata.contractHash,
          contractName: fileMetadata.contractName
        }
      });
    } catch (error) {
      console.error('❌ Get download info error:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      if (errorMessage.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: 'File not found',
          error: errorMessage,
          backend: req.backend
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to get file information',
        error: errorMessage,
        backend: req.backend
      });
    }
  }
}
