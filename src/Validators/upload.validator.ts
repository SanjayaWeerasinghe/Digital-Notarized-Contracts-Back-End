import { Request, Response, NextFunction } from 'express';

export class UploadValidator {
  static validateSingleFile(req: Request, res: Response, next: NextFunction) {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided',
        error: 'Please upload a file using the "file" field'
      });
    }

    // Additional validations can be added here
    const allowedMimeTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'text/plain', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file type',
        error: 'Only images, PDFs, and documents are allowed'
      });
    }

    next();
  }

  static validateMultipleFiles(req: Request, res: Response, next: NextFunction) {
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files provided',
        error: 'Please upload files using the "files" field'
      });
    }

    if (files.length > 10) {
      return res.status(400).json({
        success: false,
        message: 'Too many files',
        error: 'Maximum 10 files allowed per upload'
      });
    }

    next();
  }
}