import { Request, Response } from 'express';
import { FileTracking } from '../models/FileTracking.model';

export class FileTrackingController {
  // Get all file tracking records with pagination
  static async getAllFiles(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;
      
      const status = req.query.status as string;
      const contractId = req.query.contractId as string;
      const search = req.query.search as string;

      // Build filter object
      const filter: any = {};
      
      if (status && status !== 'all') {
        filter.status = status;
      }
      
      if (contractId) {
        filter.contractId = contractId;
      }
      
      if (search) {
        filter.$or = [
          { originalFileName: new RegExp(search, 'i') },
          { frontendFileName: new RegExp(search, 'i') },
          { contractName: new RegExp(search, 'i') }
        ];
      }

      const [files, totalCount] = await Promise.all([
        FileTracking.find(filter)
          .sort({ uploadedAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        FileTracking.countDocuments(filter)
      ]);

      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: {
          files,
          pagination: {
            currentPage: page,
            totalPages,
            totalCount,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
          }
        }
      });
    } catch (error) {
      console.error('Get all files error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve files',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get single file by ID
  static async getFileById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const file = await FileTracking.findById(id);
      
      if (!file) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      res.json({
        success: true,
        data: file
      });
    } catch (error) {
      console.error('Get file by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve file',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get files by contract ID
  static async getFilesByContract(req: Request, res: Response) {
    try {
      const { contractId } = req.params;
      
      const files = await FileTracking.find({ 
        contractId,
        status: { $ne: 'deleted' }
      }).sort({ uploadedAt: -1 });

      res.json({
        success: true,
        data: {
          contractId,
          files,
          count: files.length
        }
      });
    } catch (error) {
      console.error('Get files by contract error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve contract files',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Search files by original filename
  static async searchFiles(req: Request, res: Response) {
    try {
      const { query } = req.query;
      
      if (!query) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      const files = await FileTracking.find({
        $or: [
          { originalFileName: new RegExp(query as string, 'i') },
          { frontendFileName: new RegExp(query as string, 'i') },
          { contractName: new RegExp(query as string, 'i') },
          { storjFileName: new RegExp(query as string, 'i') }
        ],
        status: { $ne: 'deleted' }
      }).sort({ uploadedAt: -1 }).limit(50);

      res.json({
        success: true,
        data: {
          query,
          files,
          count: files.length
        }
      });
    } catch (error) {
      console.error('Search files error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search files',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get upload statistics
  static async getUploadStats(req: Request, res: Response) {
    try {
      const [
        totalFiles,
        completedFiles,
        failedFiles,
        totalSize,
        recentUploads
      ] = await Promise.all([
        FileTracking.countDocuments({ status: { $ne: 'deleted' } }),
        FileTracking.countDocuments({ status: 'completed' }),
        FileTracking.countDocuments({ status: 'failed' }),
        FileTracking.aggregate([
          { $match: { status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$fileSize' } } }
        ]),
        FileTracking.find({ status: 'completed' })
          .sort({ uploadedAt: -1 })
          .limit(5)
          .select('originalFileName fileSize uploadedAt contractName')
      ]);

      const totalSizeBytes = totalSize[0]?.total || 0;

      res.json({
        success: true,
        data: {
          totalFiles,
          completedFiles,
          failedFiles,
          uploadingFiles: totalFiles - completedFiles - failedFiles,
          totalSizeBytes,
          totalSizeFormatted: formatFileSize(totalSizeBytes),
          recentUploads
        }
      });
    } catch (error) {
      console.error('Get upload stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve upload statistics',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Mark file as deleted (soft delete)
  static async deleteFile(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const file = await FileTracking.findById(id);
      
      if (!file) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      file.status = 'deleted';
      await file.save();

      res.json({
        success: true,
        message: 'File marked as deleted',
        data: file
      });
    } catch (error) {
      console.error('Delete file error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete file',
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