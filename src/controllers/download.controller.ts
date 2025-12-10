import { Request, Response } from 'express';
import { StorjService } from '../services/storj.service';

export class DownloadController {
  // Download file by tracking ID
  // GET /api/download/:trackingId
  static async downloadByTrackingId(req: Request, res: Response) {
    try {
      const { trackingId } = req.params;
      
      if (!trackingId) {
        return res.status(400).json({
          success: false,
          message: 'Tracking ID is required'
        });
      }

      console.log('📥 Download request for tracking ID:', trackingId);

      const fileData = await StorjService.downloadFileByTrackingId(trackingId);

      // Set appropriate headers for file download
      res.setHeader('Content-Type', fileData.mimeType);
      res.setHeader('Content-Length', fileData.buffer.length.toString());
      res.setHeader('Content-Disposition', `attachment; filename="${fileData.frontendName}"`);
      
      // Optional: Set additional headers
      res.setHeader('X-Original-Filename', fileData.originalName);
      res.setHeader('X-Frontend-Filename', fileData.frontendName);
      res.setHeader('X-File-Size', fileData.fileSize.toString());

      // Send the file buffer
      res.send(fileData.buffer);

    } catch (error) {
      console.error('Download by tracking ID error:', error);
      
      if (error instanceof Error && error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: 'File not found',
          error: error.message
        });
      }

      if (error instanceof Error && error.message.includes('not available')) {
        return res.status(400).json({
          success: false,
          message: 'File not available for download',
          error: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to download file',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Download file by contract ID
  // GET /api/download/contract/:contractId
  static async downloadByContractId(req: Request, res: Response) {
    try {
      const { contractId } = req.params;
      
      if (!contractId) {
        return res.status(400).json({
          success: false,
          message: 'Contract ID is required'
        });
      }

      console.log('📥 Download request for contract ID:', contractId);

      const fileData = await StorjService.downloadFileByContractId(contractId);

      // Set appropriate headers for file download
      res.setHeader('Content-Type', fileData.mimeType);
      res.setHeader('Content-Length', fileData.buffer.length.toString());
      res.setHeader('Content-Disposition', `attachment; filename="${fileData.frontendName}"`);
      
      // Optional: Set additional headers
      res.setHeader('X-Original-Filename', fileData.originalName);
      res.setHeader('X-Frontend-Filename', fileData.frontendName);
      res.setHeader('X-Contract-Id', contractId);
      res.setHeader('X-File-Size', fileData.fileSize.toString());

      // Send the file buffer
      res.send(fileData.buffer);

    } catch (error) {
      console.error('Download by contract ID error:', error);
      
      if (error instanceof Error && error.message.includes('No files found')) {
        return res.status(404).json({
          success: false,
          message: 'No files found for this contract',
          error: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to download contract file',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get download info (metadata) without downloading the actual file
  // GET /api/download/info/:trackingId
  static async getDownloadInfo(req: Request, res: Response) {
    try {
      const { trackingId } = req.params;
      
      if (!trackingId) {
        return res.status(400).json({
          success: false,
          message: 'Tracking ID is required'
        });
      }

      // This would be similar to download but just return metadata
      const fileData = await StorjService.downloadFileByTrackingId(trackingId);

      res.json({
        success: true,
        data: {
          trackingId,
          originalName: fileData.originalName,
          frontendName: fileData.frontendName,
          mimeType: fileData.mimeType,
          fileSize: fileData.fileSize,
          formattedSize: formatFileSize(fileData.fileSize)
        }
      });

    } catch (error) {
      console.error('Get download info error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Failed to get file information',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}

// Utility function to format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}