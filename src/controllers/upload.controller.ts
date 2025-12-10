import { Request, Response } from 'express';
import { StorjService } from '../services/storj.service';
import { UploadResponse, MultipleUploadResponse } from '../types/upload.types';

export class UploadController {
  static async uploadSingle(req: Request, res: Response) {
    try {
      console.log('📨 Received upload request');
      console.log('📨 Headers:', req.headers);
      console.log('📨 Body keys:', Object.keys(req.body));
      console.log('📨 File info:', req.file ? {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : 'No file');
      
      const file = req.file!; // We know it exists due to validation
      
      // Extract contract metadata from form data
      const contractMetadata = {
        contractId: req.body.contractId,
        contractHash: req.body.contractHash,
        contractName: req.body.contractName,
        signatureHash: req.body.signatureHash
      };
      
      const uploadResult = await StorjService.uploadFile(file, contractMetadata);

      // Transform to legacy response format
      const response: UploadResponse = {
        success: true,
        message: 'File uploaded successfully',
        data: {
          filename: uploadResult.filename,
          originalName: uploadResult.originalName,
          size: uploadResult.size,
          uploadedAt: uploadResult.uploadedAt.toISOString(),
          storjUrl: 'storjUrl' in uploadResult.storage ? uploadResult.storage.storjUrl : ''
        }
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Upload controller error:', error);
      
      const response: UploadResponse = {
        success: false,
        message: 'Failed to upload file',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };

      res.status(500).json(response);
    }
  }

  static async uploadMultiple(req: Request, res: Response) {
    try {
      const files = req.files as Express.Multer.File[];
      const uploadResults = await StorjService.uploadMultipleFiles(files);

      // Transform to legacy response format
      const response: MultipleUploadResponse = {
        success: true,
        message: `${uploadResults.length} files uploaded successfully`,
        data: uploadResults.map(result => ({
          filename: result.filename,
          originalName: result.originalName,
          size: result.size,
          uploadedAt: result.uploadedAt.toISOString(),
          storjUrl: 'storjUrl' in result.storage ? result.storage.storjUrl : ''
        }))
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Multiple upload controller error:', error);
      
      const response: MultipleUploadResponse = {
        success: false,
        message: 'Failed to upload files',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };

      res.status(500).json(response);
    }
  }

  static healthCheck(req: Request, res: Response) {
    res.json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      service: 'Storj Upload Service'
    });
  }
}