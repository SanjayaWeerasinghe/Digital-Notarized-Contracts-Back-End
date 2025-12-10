import { Request, Response } from 'express';
import { ContractMetadata } from '../interfaces/storage.interface';

/**
 * Unified Upload Controller
 * Handles file uploads for both Storj and IPFS backends
 * Uses the storage service injected by storageBackendMiddleware
 */
export class UnifiedUploadController {
  /**
   * Health check endpoint
   */
  static healthCheck(req: Request, res: Response) {
    const backend = process.env.USE_IPFS === 'true' ? 'ipfs' : 'storj';

    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      service: 'Unified Storage API',
      backend: backend,
      message: `Currently using ${backend.toUpperCase()} storage backend`
    });
  }

  /**
   * Upload a single file
   */
  static async uploadSingle(req: Request, res: Response) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file provided',
          error: 'Please upload a file using the "file" field'
        });
      }

      // Extract contract metadata from request body
      const contractMetadata: ContractMetadata = {
        contractId: req.body.contractId,
        contractHash: req.body.contractHash,
        contractName: req.body.contractName,
        signatureHash: req.body.signatureHash,
        uploadedBy: req.body.uploadedBy
      };

      // Use the injected storage service from middleware
      const uploadResult = await req.storageService.uploadFile(req.file, contractMetadata);

      // Return unified response format
      res.status(200).json({
        success: true,
        message: 'File uploaded successfully',
        data: {
          trackingId: uploadResult.trackingId,
          filename: uploadResult.filename,
          originalName: uploadResult.originalName,
          size: uploadResult.size,
          mimeType: uploadResult.mimeType,
          uploadedAt: uploadResult.uploadedAt,
          backend: req.backend,
          storage: uploadResult.storage,
          contractMetadata: uploadResult.contractMetadata
        }
      });
    } catch (error) {
      console.error('❌ Upload error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to upload file',
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        backend: req.backend
      });
    }
  }

  /**
   * Upload multiple files
   */
  static async uploadMultiple(req: Request, res: Response) {
    try {
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files provided',
          error: 'Please upload files using the "files" field'
        });
      }

      // Extract contract metadata from request body
      const contractMetadata: ContractMetadata = {
        contractId: req.body.contractId,
        contractHash: req.body.contractHash,
        contractName: req.body.contractName,
        signatureHash: req.body.signatureHash,
        uploadedBy: req.body.uploadedBy
      };

      // Use the injected storage service from middleware
      const uploadResults = await req.storageService.uploadMultipleFiles(files, contractMetadata);

      // Return unified response format
      res.status(200).json({
        success: true,
        message: `${uploadResults.length} files uploaded successfully`,
        data: uploadResults.map((result) => ({
          trackingId: result.trackingId,
          filename: result.filename,
          originalName: result.originalName,
          size: result.size,
          mimeType: result.mimeType,
          uploadedAt: result.uploadedAt,
          backend: req.backend,
          storage: result.storage,
          contractMetadata: result.contractMetadata
        }))
      });
    } catch (error) {
      console.error('❌ Multiple upload error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to upload files',
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        backend: req.backend
      });
    }
  }
}
