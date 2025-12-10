import { Router } from 'express';
import { upload } from '../config/multer.config';
import { storageBackendMiddleware } from '../middleware/storageBackend.middleware';
import { UnifiedUploadController } from '../controllers/unifiedUpload.controller';
import { UnifiedDownloadController } from '../controllers/unifiedDownload.controller';

/**
 * Unified Storage Routes
 * Single set of endpoints that work with both Storj and IPFS backends
 * The storageBackendMiddleware automatically selects the backend based on USE_IPFS env var
 */
const router = Router();

// Apply storage backend middleware to all routes
router.use(storageBackendMiddleware);

// ========================================
// UPLOAD ROUTES
// ========================================

/**
 * GET /health
 * Health check endpoint
 */
router.get('/health', UnifiedUploadController.healthCheck);

/**
 * POST /upload
 * Upload a single file
 * Body (multipart/form-data):
 *  - file: The file to upload (required)
 *  - contractId: Contract ID (optional)
 *  - contractHash: Contract hash (optional)
 *  - contractName: Contract name (optional)
 *  - signatureHash: Signature hash (optional)
 *  - uploadedBy: Uploader identifier (optional)
 */
router.post(
  '/upload',
  upload.single('file'),
  UnifiedUploadController.uploadSingle
);

/**
 * POST /upload-multiple
 * Upload multiple files
 * Body (multipart/form-data):
 *  - files: Array of files to upload (required)
 *  - contractId: Contract ID (optional)
 *  - contractHash: Contract hash (optional)
 *  - contractName: Contract name (optional)
 *  - signatureHash: Signature hash (optional)
 *  - uploadedBy: Uploader identifier (optional)
 */
router.post(
  '/upload-multiple',
  upload.array('files', 10),
  UnifiedUploadController.uploadMultiple
);

// ========================================
// DOWNLOAD ROUTES
// ========================================

/**
 * GET /download/:trackingId
 * Download a file by its tracking ID
 */
router.get('/download/:trackingId', UnifiedDownloadController.downloadByTrackingId);

/**
 * GET /download/contract/:contractId
 * Download the most recent file for a given contract ID
 */
router.get('/download/contract/:contractId', UnifiedDownloadController.downloadByContractId);

/**
 * GET /download/info/:trackingId
 * Get file metadata without downloading the file
 */
router.get('/download/info/:trackingId', UnifiedDownloadController.getDownloadInfo);

// ========================================
// FILE TRACKING ROUTES (TODO)
// ========================================

// TODO: Add file tracking routes when UnifiedFileTrackingController is ready
// router.get('/files', UnifiedFileTrackingController.getAllFiles);
// router.get('/files/:id', UnifiedFileTrackingController.getFileById);
// router.get('/files/contract/:contractId', UnifiedFileTrackingController.getFilesByContract);
// router.get('/files/search', UnifiedFileTrackingController.searchFiles);
// router.get('/files/stats', UnifiedFileTrackingController.getUploadStats);
// router.delete('/files/:id', UnifiedFileTrackingController.deleteFile);

export default router;
