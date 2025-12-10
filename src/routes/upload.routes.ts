import { Router } from 'express';
import { upload } from '../config/multer.config';
import { UploadValidator } from '../Validators/upload.validator';
import { UploadController } from '../controllers/upload.controller';

const router = Router();

// Health check route
router.get('/health', UploadController.healthCheck);

// Single file upload route
router.post('/upload', 
  upload.single('file'),
  UploadValidator.validateSingleFile,
  UploadController.uploadSingle
);

// Multiple file upload route
router.post('/upload-multiple',
  upload.array('files', 10),
  UploadValidator.validateMultipleFiles,
  UploadController.uploadMultiple
);

export default router;