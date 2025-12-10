import { Request, Response } from 'express';
import { ipfsClient } from '../config/ipfs.config';
import { IpfsFileTracking } from '../models/IpfsFileTracking.model';

export class IpfsDownloadController {
  // Get file download information (metadata only)
  static async getDownloadInfo(req: Request, res: Response) {
    try {
      const { trackingId } = req.params;

      const fileTracking = await IpfsFileTracking.findById(trackingId);

      if (!fileTracking) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      if (fileTracking.status === 'deleted') {
        return res.status(410).json({
          success: false,
          message: 'File has been deleted'
        });
      }

      res.status(200).json({
        success: true,
        data: {
          trackingId: fileTracking._id,
          originalFileName: fileTracking.originalFileName,
          frontendFileName: fileTracking.frontendFileName,
          fileSize: fileTracking.fileSize,
          formattedFileSize: fileTracking.formattedFileSize,
          mimeType: fileTracking.mimeType,
          ipfsHash: fileTracking.ipfsHash,
          ipfsUrl: fileTracking.ipfsUrl,
          pinned: fileTracking.pinned,
          contractId: fileTracking.contractId,
          contractHash: fileTracking.contractHash,
          contractName: fileTracking.contractName,
          uploadedAt: fileTracking.uploadedAt,
          uploadedBy: fileTracking.uploadedBy,
          status: fileTracking.status
        }
      });

    } catch (error) {
      console.error('Get download info error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to get file information',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Download file by tracking ID from IPFS
  static async downloadByTrackingId(req: Request, res: Response) {
    try {
      const { trackingId } = req.params;

      const fileTracking = await IpfsFileTracking.findById(trackingId);

      if (!fileTracking) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      if (fileTracking.status === 'deleted') {
        return res.status(410).json({
          success: false,
          message: 'File has been deleted'
        });
      }

      // Get file from IPFS
      const chunks: Uint8Array[] = [];
      for await (const chunk of ipfsClient.cat(fileTracking.ipfsHash)) {
        chunks.push(chunk);
      }

      // Combine chunks into a single buffer
      const fileBuffer = Buffer.concat(chunks);

      // Set headers for file download
      res.setHeader('Content-Type', fileTracking.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileTracking.frontendFileName}"`);
      res.setHeader('Content-Length', fileBuffer.length);
      res.setHeader('X-IPFS-Hash', fileTracking.ipfsHash);

      res.send(fileBuffer);

    } catch (error) {
      console.error('Download by tracking ID error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to download file from IPFS',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Download file by contract ID from IPFS (gets the first file)
  static async downloadByContractId(req: Request, res: Response) {
    try {
      const { contractId } = req.params;

      const fileTracking = await IpfsFileTracking.findOne({
        contractId,
        status: { $ne: 'deleted' }
      }).sort({ uploadedAt: -1 });

      if (!fileTracking) {
        return res.status(404).json({
          success: false,
          message: 'No files found for this contract'
        });
      }

      // Get file from IPFS
      const chunks: Uint8Array[] = [];
      for await (const chunk of ipfsClient.cat(fileTracking.ipfsHash)) {
        chunks.push(chunk);
      }

      // Combine chunks into a single buffer
      const fileBuffer = Buffer.concat(chunks);

      // Set headers for file download
      res.setHeader('Content-Type', fileTracking.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileTracking.frontendFileName}"`);
      res.setHeader('Content-Length', fileBuffer.length);
      res.setHeader('X-IPFS-Hash', fileTracking.ipfsHash);
      res.setHeader('X-Contract-ID', contractId);

      res.send(fileBuffer);

    } catch (error) {
      console.error('Download by contract ID error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to download file from IPFS',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Download file directly by IPFS hash
  static async downloadByIpfsHash(req: Request, res: Response) {
    try {
      const { ipfsHash } = req.params;

      // Check if we have tracking information
      const fileTracking = await IpfsFileTracking.findOne({
        ipfsHash,
        status: { $ne: 'deleted' }
      });

      // Get file from IPFS
      const chunks: Uint8Array[] = [];
      for await (const chunk of ipfsClient.cat(ipfsHash)) {
        chunks.push(chunk);
      }

      // Combine chunks into a single buffer
      const fileBuffer = Buffer.concat(chunks);

      // Set headers
      if (fileTracking) {
        res.setHeader('Content-Type', fileTracking.mimeType);
        res.setHeader('Content-Disposition', `attachment; filename="${fileTracking.frontendFileName}"`);
      } else {
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${ipfsHash}"`);
      }

      res.setHeader('Content-Length', fileBuffer.length);
      res.setHeader('X-IPFS-Hash', ipfsHash);

      res.send(fileBuffer);

    } catch (error) {
      console.error('Download by IPFS hash error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to download file from IPFS',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Get all files by contract ID (metadata only)
  static async getFilesByContractId(req: Request, res: Response) {
    try {
      const { contractId } = req.params;

      const files = await IpfsFileTracking.find({
        contractId,
        status: { $ne: 'deleted' }
      }).sort({ uploadedAt: -1 });

      res.status(200).json({
        success: true,
        count: files.length,
        data: files.map(file => ({
          trackingId: file._id,
          originalFileName: file.originalFileName,
          frontendFileName: file.frontendFileName,
          fileSize: file.fileSize,
          formattedFileSize: file.formattedFileSize,
          mimeType: file.mimeType,
          ipfsHash: file.ipfsHash,
          ipfsUrl: file.ipfsUrl,
          pinned: file.pinned,
          uploadedAt: file.uploadedAt,
          uploadedBy: file.uploadedBy,
          status: file.status
        }))
      });

    } catch (error) {
      console.error('Get files by contract ID error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to get files',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }
}
