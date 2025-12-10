import { Router } from 'express';
import { IpfsFileTrackingController } from '../controllers/ipfsFileTracking.controller';

const router = Router();

// Get all files with optional filtering and pagination
// GET /api/ipfs/files?page=1&limit=20&status=completed&contractId=123&search=contract&pinned=true
router.get('/', IpfsFileTrackingController.getAllFiles);

// Get upload statistics
// GET /api/ipfs/files/stats
router.get('/stats', IpfsFileTrackingController.getUploadStats);

// Search files
// GET /api/ipfs/files/search?query=contract
router.get('/search', IpfsFileTrackingController.searchFiles);

// Get files by contract ID
// GET /api/ipfs/files/contract/:contractId
router.get('/contract/:contractId', IpfsFileTrackingController.getFilesByContract);

// Get file by IPFS hash
// GET /api/ipfs/files/hash/:ipfsHash
router.get('/hash/:ipfsHash', IpfsFileTrackingController.getFileByIpfsHash);

// Get single file by ID
// GET /api/ipfs/files/:id
router.get('/:id', IpfsFileTrackingController.getFileById);

// Soft delete file
// DELETE /api/ipfs/files/:id
router.delete('/:id', IpfsFileTrackingController.deleteFile);

export default router;
