import { Request, Response } from 'express';
import { IpfsFileTracking } from '../models/IpfsFileTracking.model';

export class IpfsFileTrackingController {
  // Get all files with optional filtering and pagination
  static async getAllFiles(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;

      // Build filter query
      const filter: any = { status: { $ne: 'deleted' } };

      if (req.query.status) {
        filter.status = req.query.status;
      }

      if (req.query.contractId) {
        filter.contractId = req.query.contractId;
      }

      if (req.query.pinned) {
        filter.pinned = req.query.pinned === 'true';
      }

      if (req.query.search) {
        filter.$text = { $search: req.query.search as string };
      }

      // Get total count for pagination
      const totalCount = await IpfsFileTracking.countDocuments(filter);
      const totalPages = Math.ceil(totalCount / limit);

      // Get files with pagination
      const files = await IpfsFileTracking.find(filter)
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limit);

      res.status(200).json({
        success: true,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        },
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
          contractId: file.contractId,
          contractHash: file.contractHash,
          contractName: file.contractName,
          signatureHash: file.signatureHash,
          uploadedAt: file.uploadedAt,
          uploadedBy: file.uploadedBy,
          status: file.status,
          createdAt: file.createdAt,
          updatedAt: file.updatedAt
        }))
      });

    } catch (error) {
      console.error('Get all files error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve files',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Get single file by ID
  static async getFileById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const file = await IpfsFileTracking.findById(id);

      if (!file) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      res.status(200).json({
        success: true,
        data: {
          trackingId: file._id,
          originalFileName: file.originalFileName,
          frontendFileName: file.frontendFileName,
          fileSize: file.fileSize,
          formattedFileSize: file.formattedFileSize,
          mimeType: file.mimeType,
          ipfsHash: file.ipfsHash,
          ipfsUrl: file.ipfsUrl,
          pinned: file.pinned,
          contractId: file.contractId,
          contractHash: file.contractHash,
          contractName: file.contractName,
          signatureHash: file.signatureHash,
          uploadedAt: file.uploadedAt,
          uploadedBy: file.uploadedBy,
          status: file.status,
          metadata: file.metadata,
          createdAt: file.createdAt,
          updatedAt: file.updatedAt
        }
      });

    } catch (error) {
      console.error('Get file by ID error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve file',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Get files by contract ID
  static async getFilesByContract(req: Request, res: Response) {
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
      console.error('Get files by contract error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve files',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Search files
  static async searchFiles(req: Request, res: Response) {
    try {
      const query = req.query.query as string;

      if (!query) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      const files = await IpfsFileTracking.find({
        $text: { $search: query },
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
          contractId: file.contractId,
          contractName: file.contractName,
          uploadedAt: file.uploadedAt,
          uploadedBy: file.uploadedBy,
          status: file.status
        }))
      });

    } catch (error) {
      console.error('Search files error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to search files',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Get upload statistics
  static async getUploadStats(req: Request, res: Response) {
    try {
      const totalFiles = await IpfsFileTracking.countDocuments({
        status: { $ne: 'deleted' }
      });

      const completedFiles = await IpfsFileTracking.countDocuments({
        status: 'completed'
      });

      const failedFiles = await IpfsFileTracking.countDocuments({
        status: 'failed'
      });

      const pinnedFiles = await IpfsFileTracking.countDocuments({
        pinned: true,
        status: { $ne: 'deleted' }
      });

      // Get total storage used
      const storageResult = await IpfsFileTracking.aggregate([
        { $match: { status: { $ne: 'deleted' } } },
        { $group: { _id: null, totalSize: { $sum: '$fileSize' } } }
      ]);

      const totalStorageBytes = storageResult.length > 0 ? storageResult[0].totalSize : 0;

      // Format storage size
      const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
      };

      // Get files by contract (top 10)
      const filesByContract = await IpfsFileTracking.aggregate([
        { $match: { status: { $ne: 'deleted' }, contractId: { $exists: true, $ne: null } } },
        { $group: { _id: '$contractId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);

      res.status(200).json({
        success: true,
        data: {
          totalFiles,
          completedFiles,
          failedFiles,
          pinnedFiles,
          totalStorageBytes,
          totalStorageFormatted: formatBytes(totalStorageBytes),
          filesByContract: filesByContract.map(item => ({
            contractId: item._id,
            fileCount: item.count
          }))
        }
      });

    } catch (error) {
      console.error('Get upload stats error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve statistics',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Soft delete file (mark as deleted, don't remove from DB)
  static async deleteFile(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const file = await IpfsFileTracking.findById(id);

      if (!file) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      file.status = 'deleted';
      await file.save();

      res.status(200).json({
        success: true,
        message: 'File marked as deleted successfully',
        data: {
          trackingId: file._id,
          ipfsHash: file.ipfsHash,
          status: file.status
        }
      });

    } catch (error) {
      console.error('Delete file error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to delete file',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  // Get files by IPFS hash
  static async getFileByIpfsHash(req: Request, res: Response) {
    try {
      const { ipfsHash } = req.params;

      const file = await IpfsFileTracking.findOne({
        ipfsHash,
        status: { $ne: 'deleted' }
      });

      if (!file) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      res.status(200).json({
        success: true,
        data: {
          trackingId: file._id,
          originalFileName: file.originalFileName,
          frontendFileName: file.frontendFileName,
          fileSize: file.fileSize,
          formattedFileSize: file.formattedFileSize,
          mimeType: file.mimeType,
          ipfsHash: file.ipfsHash,
          ipfsUrl: file.ipfsUrl,
          pinned: file.pinned,
          contractId: file.contractId,
          contractHash: file.contractHash,
          contractName: file.contractName,
          uploadedAt: file.uploadedAt,
          uploadedBy: file.uploadedBy,
          status: file.status
        }
      });

    } catch (error) {
      console.error('Get file by IPFS hash error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve file',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }
}
