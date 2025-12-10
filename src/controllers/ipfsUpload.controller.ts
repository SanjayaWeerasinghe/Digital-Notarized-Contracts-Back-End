import { Request, Response } from 'express';
import { ipfsClient } from '../config/ipfs.config';
import { IpfsFileTracking } from '../models/IpfsFileTracking.model';
import { v4 as uuidv4 } from 'uuid';

export class IpfsUploadController {
  // Health check endpoint
  static async healthCheck(req: Request, res: Response) {
    try {
      const version = await ipfsClient.version();
      res.json({
        status: 'OK',
        service: 'IPFS Upload API',
        ipfsVersion: version.version,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(503).json({
        status: 'ERROR',
        service: 'IPFS Upload API',
        error: 'IPFS node connection failed',
        timestamp: new Date().toISOString()
      });
    }
  }

  // Single file upload to IPFS
  static async uploadSingle(req: Request, res: Response) {
    let fileTracking;

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file provided',
          error: 'Please upload a file using the "file" field'
        });
      }

      const frontendFileName = req.body.frontendFileName || req.file.originalname;
      const contractId = req.body.contractId;
      const contractHash = req.body.contractHash;
      const contractName = req.body.contractName;
      const signatureHash = req.body.signatureHash;
      const uploadedBy = req.body.uploadedBy;

      // Create initial file tracking record
      fileTracking = new IpfsFileTracking({
        originalFileName: req.file.originalname,
        frontendFileName: frontendFileName,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        ipfsHash: 'pending',
        ipfsUrl: 'pending',
        contractId,
        contractHash,
        contractName,
        signatureHash,
        uploadedBy,
        status: 'uploading',
        ipfsNodeUrl: process.env.IPFS_NODE_URL || 'http://localhost:5001'
      });

      await fileTracking.save();

      // Upload to IPFS
      const result = await ipfsClient.add(
        {
          path: req.file.originalname,
          content: req.file.buffer
        },
        {
          pin: true, // Pin the file to prevent garbage collection
          wrapWithDirectory: false,
          progress: (bytes: number) => {
            console.log(`Upload progress: ${bytes} bytes`);
          }
        }
      );

      const ipfsHash = result.cid.toString();
      const ipfsGatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs';
      const ipfsUrl = `${ipfsGatewayUrl}/${ipfsHash}`;

      // Update file tracking with IPFS hash
      fileTracking.ipfsHash = ipfsHash;
      fileTracking.ipfsUrl = ipfsUrl;
      fileTracking.pinned = true;
      await fileTracking.markAsCompleted();

      res.status(200).json({
        success: true,
        message: 'File uploaded to IPFS successfully',
        data: {
          trackingId: fileTracking._id,
          filename: frontendFileName,
          originalName: req.file.originalname,
          size: req.file.size,
          mimeType: req.file.mimetype,
          ipfsHash: ipfsHash,
          ipfsUrl: ipfsUrl,
          uploadedAt: fileTracking.uploadedAt,
          contractId: contractId,
          pinned: true
        }
      });

    } catch (error) {
      console.error('IPFS upload error:', error);

      // Mark as failed if tracking record exists
      if (fileTracking) {
        await fileTracking.markAsFailed(
          error instanceof Error ? error.message : 'Unknown error occurred'
        );
      }

      res.status(500).json({
        success: false,
        message: 'Failed to upload file to IPFS',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Multiple file upload to IPFS
  static async uploadMultiple(req: Request, res: Response) {
    const fileTrackings: any[] = [];

    try {
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files provided',
          error: 'Please upload files using the "files" field'
        });
      }

      const contractId = req.body.contractId;
      const contractHash = req.body.contractHash;
      const contractName = req.body.contractName;
      const signatureHash = req.body.signatureHash;
      const uploadedBy = req.body.uploadedBy;

      const uploadPromises = files.map(async (file, index) => {
        let fileTracking;

        try {
          const frontendFileName = req.body[`frontendFileName_${index}`] || file.originalname;

          // Create initial file tracking record
          fileTracking = new IpfsFileTracking({
            originalFileName: file.originalname,
            frontendFileName: frontendFileName,
            fileSize: file.size,
            mimeType: file.mimetype,
            ipfsHash: 'pending',
            ipfsUrl: 'pending',
            contractId,
            contractHash,
            contractName,
            signatureHash,
            uploadedBy,
            status: 'uploading',
            ipfsNodeUrl: process.env.IPFS_NODE_URL || 'http://localhost:5001'
          });

          await fileTracking.save();
          fileTrackings.push(fileTracking);

          // Upload to IPFS
          const result = await ipfsClient.add(
            {
              path: file.originalname,
              content: file.buffer
            },
            {
              pin: true,
              wrapWithDirectory: false
            }
          );

          const ipfsHash = result.cid.toString();
          const ipfsGatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs';
          const ipfsUrl = `${ipfsGatewayUrl}/${ipfsHash}`;

          // Update file tracking
          fileTracking.ipfsHash = ipfsHash;
          fileTracking.ipfsUrl = ipfsUrl;
          fileTracking.pinned = true;
          await fileTracking.markAsCompleted();

          return {
            trackingId: fileTracking._id,
            filename: frontendFileName,
            originalName: file.originalname,
            size: file.size,
            mimeType: file.mimetype,
            ipfsHash: ipfsHash,
            ipfsUrl: ipfsUrl,
            uploadedAt: fileTracking.uploadedAt,
            pinned: true
          };

        } catch (error) {
          if (fileTracking) {
            await fileTracking.markAsFailed(
              error instanceof Error ? error.message : 'Unknown error occurred'
            );
          }
          throw error;
        }
      });

      const uploadedFiles = await Promise.all(uploadPromises);

      res.status(200).json({
        success: true,
        message: `${uploadedFiles.length} files uploaded to IPFS successfully`,
        data: uploadedFiles
      });

    } catch (error) {
      console.error('Multiple IPFS upload error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to upload files to IPFS',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Pin existing IPFS file
  static async pinFile(req: Request, res: Response) {
    try {
      const { ipfsHash } = req.params;

      if (!ipfsHash) {
        return res.status(400).json({
          success: false,
          message: 'IPFS hash is required'
        });
      }

      // Pin the file
      await ipfsClient.pin.add(ipfsHash);

      // Update tracking if exists
      const fileTracking = await IpfsFileTracking.findOne({ ipfsHash });
      if (fileTracking) {
        await fileTracking.markAsPinned();
      }

      res.status(200).json({
        success: true,
        message: 'File pinned successfully',
        data: {
          ipfsHash: ipfsHash,
          pinned: true
        }
      });

    } catch (error) {
      console.error('Pin error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to pin file',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Unpin IPFS file
  static async unpinFile(req: Request, res: Response) {
    try {
      const { ipfsHash } = req.params;

      if (!ipfsHash) {
        return res.status(400).json({
          success: false,
          message: 'IPFS hash is required'
        });
      }

      // Unpin the file
      await ipfsClient.pin.rm(ipfsHash);

      // Update tracking if exists
      const fileTracking = await IpfsFileTracking.findOne({ ipfsHash });
      if (fileTracking) {
        await fileTracking.markAsUnpinned();
      }

      res.status(200).json({
        success: true,
        message: 'File unpinned successfully',
        data: {
          ipfsHash: ipfsHash,
          pinned: false
        }
      });

    } catch (error) {
      console.error('Unpin error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to unpin file',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }
}
