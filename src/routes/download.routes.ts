import { Router } from 'express';
import { DownloadController } from '../controllers/download.controller';

const router = Router();

// Get file download information (metadata only)
// GET /api/download/info/:trackingId
router.get('/info/:trackingId', DownloadController.getDownloadInfo);

// Download file by contract ID
// GET /api/download/contract/:contractId
router.get('/contract/:contractId', DownloadController.downloadByContractId);

// Download file by tracking ID
// GET /api/download/:trackingId
router.get('/:trackingId', DownloadController.downloadByTrackingId);

export default router;