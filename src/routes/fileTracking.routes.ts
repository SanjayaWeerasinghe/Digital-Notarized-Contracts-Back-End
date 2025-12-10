import { Router } from 'express';
import { FileTrackingController } from '../controllers/fileTracking.controller';

const router = Router();

// Get all files with optional filtering and pagination
// GET /api/files?page=1&limit=20&status=completed&contractId=123&search=contract
router.get('/', FileTrackingController.getAllFiles);

// Get upload statistics
// GET /api/files/stats
router.get('/stats', FileTrackingController.getUploadStats);

// Search files
// GET /api/files/search?query=contract
router.get('/search', FileTrackingController.searchFiles);

// Get files by contract ID
// GET /api/files/contract/123
router.get('/contract/:contractId', FileTrackingController.getFilesByContract);

// Get single file by ID
// GET /api/files/507f1f77bcf86cd799439011
router.get('/:id', FileTrackingController.getFileById);

// Soft delete file
// DELETE /api/files/507f1f77bcf86cd799439011
router.delete('/:id', FileTrackingController.deleteFile);

export default router;